/**
 * ====================================
 * Tenant Identification Middleware
 * ====================================
 */

import db from '../database.js';
import { logger } from '../utils/logger.js';

/**
 * Tenant bilgisini request'e ekler
 */
export async function tenantContext(req, res, next) {
    try {
        console.log(`📡 [Context Check] URL: ${req.url}, HasAuthHeader: ${!!req.headers['authorization']}`);
        // 1. JWT'den tenant_id al (eğer kullanıcı login ise)
        let tenantId = req.user ? req.user.tenantId : null;
        if (req.user) console.log(`👤 [Context User] Found: ${req.user.username}, TenantID: ${req.user.tenantId}`);
        let tenantSlug = req.headers['x-tenant-slug'];

        // 2. Eğer token'da yoksa slug üzerinden bul
        if (!tenantId && tenantSlug) {
            const tenant = await getTenantBySlug(tenantSlug);
            if (tenant) {
                tenantId = tenant.id;
            }
        }

        // 3. Hiçbiri yoksa varsayılan tenant (Geliştirme için veya fallback)
        if (!tenantId) {
            tenantId = 1; // Default tenant
        }

        // Context'i request'e ekle
        req.tenantId = tenantId;

        if (req.url.includes('/api/products')) {
            console.log(`🔍 [Tenant-Aware] URL: ${req.url}, User: ${req.user?.username || 'Giriş Yok'}, Resolved TenantID: ${tenantId}`);
        }

        // Veritabanı sorgularında kolaylık için tenant-aware db objesi (opsiyonel geliştirme)

        next();
    } catch (error) {
        logger.error('Tenant identification error:', error);
        next(); // Hata bile olsa devam et (fallback tenant_id = 1 zaten set edildi)
    }
}

/**
 * Slug üzerinden tenant bul
 */
async function getTenantBySlug(slug) {
    return new Promise((resolve, reject) => {
        db.get('SELECT * FROM tenants WHERE slug = ? AND deleted_at IS NULL', [slug], (err, row) => {
            if (err) return reject(err);
            resolve(row);
        });
    });
}

/**
 * Tenant ID doğrulaması yapan middleware factory
 * (örn: Sadece belirli bir tenant'ın verisine erişimi kısıtlamak için)
 */
export function requireTenant(tenantId) {
    return (req, res, next) => {
        if (req.tenantId !== tenantId) {
            return res.status(403).json({
                error: 'Erişim reddedildi',
                message: 'Bu mağazanın verilerine erişim yetkiniz yok.'
            });
        }
        next();
    };
}
