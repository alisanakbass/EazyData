/**
 * ====================================
 * License Check Middleware
 * ====================================
 * Her API isteğinde lisans validasyonu
 * Feature flags kontrolü
 * Usage limits kontrolü
 */

import db from '../database.js';
import { validateLicense, hasFeature, checkLimit, getRemainingDays } from '../utils/licenseGenerator.js';
import logger from '../utils/logger.js';

/**
 * Aktif lisansı getir (cache ile)
 * Production'da Redis cache kullanılabilir
 */
const licenseCache = {
    data: null,
    lastFetch: 0,
    TTL: 60000 // 1 dakika cache
};

async function getActiveLicense() {
    const now = Date.now();

    // Cache check
    if (licenseCache.data && (now - licenseCache.lastFetch) < licenseCache.TTL) {
        return licenseCache.data;
    }

    return new Promise((resolve, reject) => {
        db.get(
            `SELECT * FROM licenses 
             WHERE is_active = 1 
             AND deleted_at IS NULL 
             AND (expires_at IS NULL OR expires_at > ?)
             ORDER BY created_at DESC 
             LIMIT 1`,
            [now],
            (err, row) => {
                if (err) {
                    logger.error('License fetch error:', err);
                    return reject(err);
                }

                if (row) {
                    // Parse JSON fields
                    row.features = JSON.parse(row.features || '[]');
                    row.limits = JSON.parse(row.limits || '{}');
                }

                // Update cache
                licenseCache.data = row;
                licenseCache.lastFetch = now;

                resolve(row);
            }
        );
    });
}

/**
 * License validation middleware
 * Tüm protected route'larda kullanılır
 */
export async function checkLicense(req, res, next) {
    try {
        const license = await getActiveLicense();

        if (!license) {
            logger.warn('No active license found');
            return res.status(402).json({
                error: 'Lisans bulunamadı',
                message: 'Lütfen geçerli bir lisans anahtarı girin.',
                code: 'LICENSE_NOT_FOUND'
            });
        }

        // Validate license
        const validation = validateLicense(license);

        if (!validation.valid) {
            logger.warn('Invalid license:', validation.reason);
            return res.status(402).json({
                error: 'Geçersiz lisans',
                message: validation.reason,
                code: 'LICENSE_INVALID'
            });
        }

        // Kalan gün kontrolü (warning için)
        const remainingDays = getRemainingDays(license);
        if (remainingDays > 0 && remainingDays <= 7) {
            logger.warn(`License expiring soon: ${remainingDays} days remaining`);
            res.setHeader('X-License-Expiring', remainingDays);
        }

        // License bilgisini request'e ekle
        req.license = {
            ...license,
            validation,
            remainingDays
        };

        next();
    } catch (error) {
        logger.error('License check error:', error);
        return res.status(500).json({
            error: 'Lisans kontrolü başarısız',
            message: 'Lütfen daha sonra tekrar deneyin.'
        });
    }
}

/**
 * Feature kontrolü middleware factory
 * Belirli bir feature gerektiren route'lar için
 * 
 * @example
 * app.get('/api/advanced-reports', requireFeature('advanced_analytics'), handler);
 */
export function requireFeature(featureName) {
    return async (req, res, next) => {
        try {
            const license = req.license || await getActiveLicense();

            if (!license) {
                return res.status(402).json({
                    error: 'Lisans gerekli',
                    feature: featureName,
                    code: 'LICENSE_REQUIRED'
                });
            }

            if (!hasFeature(license, featureName)) {
                logger.warn(`Feature not allowed: ${featureName} for plan ${license.plan}`);
                return res.status(403).json({
                    error: 'Özellik kullanılamıyor',
                    message: `${featureName} özelliği için lisansınızı yükseltmeniz gerekiyor.`,
                    currentPlan: license.plan,
                    feature: featureName,
                    code: 'FEATURE_NOT_ALLOWED'
                });
            }

            req.license = license;
            next();
        } catch (error) {
            logger.error('Feature check error:', error);
            return res.status(500).json({
                error: 'Özellik kontrolü başarısız'
            });
        }
    };
}

/**
 * Usage limit kontrolü middleware factory
 * 
 * @param {string} limitType - products, users, exports, apiCalls, storage
 * @example
 * app.post('/api/products', checkUsageLimit('products'), handler);
 */
export function checkUsageLimit(limitType) {
    return async (req, res, next) => {
        try {
            const license = req.license || await getActiveLicense();

            if (!license) {
                return res.status(402).json({
                    error: 'Lisans gerekli',
                    code: 'LICENSE_REQUIRED'
                });
            }

            // Mevcut kullanımı al
            const currentUsage = await getCurrentUsage(license.id, limitType, req.tenantId);

            // Limit kontrolü
            const limitCheck = checkLimit(license, limitType, currentUsage);

            if (!limitCheck.allowed) {
                logger.warn(`Usage limit exceeded: ${limitType} for license ${license.key}`);
                return res.status(403).json({
                    error: 'Kullanım limiti aşıldı',
                    message: `${limitType} için maksimum kullanım limitine ulaştınız.`,
                    limitType,
                    limit: limitCheck.limit,
                    current: limitCheck.usage,
                    remaining: limitCheck.remaining,
                    plan: license.plan,
                    code: 'USAGE_LIMIT_EXCEEDED'
                });
            }

            // Limit bilgisini request'e ekle
            req.usageLimit = limitCheck;
            req.license = license;

            next();
        } catch (error) {
            logger.error('Usage limit check error:', error);
            return res.status(500).json({
                error: 'Kullanım limiti kontrolü başarısız'
            });
        }
    };
}

/**
 * Mevcut kullanımı getir
 * @param {number} licenseId - License ID
 * @param {string} usageType - Usage type (products, users, etc.)
 * @param {number} tenantId - Tenant ID
 * @returns {Promise<number>} Current usage count
 */
async function getCurrentUsage(licenseId, usageType, tenantId) {
    return new Promise((resolve, reject) => {
        // Farklı usage type'lar için farklı sorgular
        switch (usageType) {
            case 'products':
                db.get('SELECT COUNT(*) as count FROM products WHERE tenant_id = ?', [tenantId || 1], (err, row) => {
                    if (err) return reject(err);
                    resolve(row.count);
                });
                break;

            case 'users':
                db.get('SELECT COUNT(*) as count FROM users WHERE tenant_id = ?', [tenantId || 1], (err, row) => {
                    if (err) return reject(err);
                    resolve(row.count);
                });
                break;

            case 'exports':
            case 'apiCalls':
                // Period-based usage tracking
                const now = Date.now();
                const periodStart = getMonthStart(now);
                const periodEnd = getMonthEnd(now);

                db.get(
                    `SELECT current_value FROM license_usage 
                     WHERE license_id = ? 
                     AND usage_type = ?
                     AND period_start = ?`,
                    [licenseId, usageType, periodStart],
                    (err, row) => {
                        if (err) return reject(err);
                        resolve(row ? row.current_value : 0);
                    }
                );
                break;

            default:
                resolve(0);
        }
    });
}

/**
 * Usage'ı artır (örn: bir ürün eklendi, bir export yapıldı)
 * @param {number} licenseId - License ID
 * @param {string} usageType - Usage type
 * @param {number} increment - Artırılacak miktar (varsayılan: 1)
 */
export async function incrementUsage(licenseId, usageType, increment = 1) {
    const now = Date.now();
    const periodStart = getMonthStart(now);
    const periodEnd = getMonthEnd(now);

    return new Promise((resolve, reject) => {
        db.run(
            `INSERT INTO license_usage (license_id, usage_type, current_value, period_start, period_end, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(license_id, usage_type, period_start)
             DO UPDATE SET 
                current_value = current_value + ?,
                updated_at = ?`,
            [licenseId, usageType, increment, periodStart, periodEnd, now, now, increment, now],
            (err) => {
                if (err) {
                    logger.error('Usage increment error:', err);
                    return reject(err);
                }
                resolve();
            }
        );
    });
}

/**
 * Ay başlangıcını hesapla (timestamp)
 */
function getMonthStart(timestamp) {
    const date = new Date(timestamp);
    return new Date(date.getFullYear(), date.getMonth(), 1).getTime();
}

/**
 * Ay sonunu hesapla (timestamp)
 */
function getMonthEnd(timestamp) {
    const date = new Date(timestamp);
    return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
}

/**
 * License cache'i temizle (yeni lisans eklendiğinde çağrılır)
 */
export function clearLicenseCache() {
    licenseCache.data = null;
    licenseCache.lastFetch = 0;
    logger.info('License cache cleared');
}

export default {
    checkLicense,
    requireFeature,
    checkUsageLimit,
    incrementUsage,
    clearLicenseCache
};
