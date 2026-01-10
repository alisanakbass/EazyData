/**
 * ====================================
 * License API Routes
 * ====================================
 * License yönetimi için API endpoint'leri
 */

import express from 'express';
import db from '../database.js';
import { authenticateToken, authorizeRoles } from '../middleware/auth.js';
import {
    createLicense,
    createTrialLicense,
    validateLicense,
    formatLicenseInfo,
    PLAN_TYPES
} from '../utils/licenseGenerator.js';
import { clearLicenseCache } from '../middleware/licenseCheck.js';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * GET /api/licenses/current
 * Aktif lisans bilgisini getir
 */
router.get('/current', async (req, res) => {
    try {
        const now = Date.now();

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
                    return res.status(500).json({ error: 'Lisans bilgisi getirilemedi' });
                }

                if (!row) {
                    return res.status(404).json({
                        error: 'Lisans bulunamadı',
                        message: 'Sistemde aktif bir lisans bulunmamaktadır.'
                    });
                }

                // Parse JSON fields
                row.features = JSON.parse(row.features || '[]');
                row.limits = JSON.parse(row.limits || '{}');

                const licenseInfo = formatLicenseInfo(row);
                res.json(licenseInfo);
            }
        );
    } catch (error) {
        logger.error('Get current license error:', error);
        res.status(500).json({ error: 'Lisans bilgisi alınamadı' });
    }
});

/**
 * GET /api/licenses
 * Tüm lisansları listele (Admin only)
 */
router.get('/', authenticateToken, authorizeRoles('ADMIN'), (req, res) => {
    db.all(
        `SELECT * FROM licenses 
         WHERE deleted_at IS NULL 
         ORDER BY created_at DESC`,
        [],
        (err, rows) => {
            if (err) {
                logger.error('Licenses fetch error:', err);
                return res.status(500).json({ error: 'Lisanslar getirilemedi' });
            }

            const licenses = rows.map(row => {
                row.features = JSON.parse(row.features || '[]');
                row.limits = JSON.parse(row.limits || '{}');
                return formatLicenseInfo(row);
            });

            res.json(licenses);
        }
    );
});

/**
 * POST /api/licenses
 * Yeni lisans oluştur (Admin only)
 */
router.post('/', authenticateToken, authorizeRoles('ADMIN'), async (req, res) => {
    try {
        const {
            plan,
            customerEmail,
            customerName,
            companyName,
            durationDays,
            isTrial
        } = req.body;

        // Validation
        if (!plan || !Object.values(PLAN_TYPES).includes(plan)) {
            return res.status(400).json({
                error: 'Geçersiz plan tipi',
                validPlans: Object.values(PLAN_TYPES)
            });
        }

        // Create license
        const licenseData = createLicense({
            plan,
            customerEmail: customerEmail || '',
            customerName: customerName || '',
            durationDays: durationDays || 365,
            isTrial: isTrial || false
        });

        // Insert to database
        db.run(
            `INSERT INTO licenses (
                key, plan, is_trial, customer_email, customer_name, company_name,
                features, limits, is_active, issued_at, expires_at, 
                created_at, updated_at, created_by
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                licenseData.key,
                licenseData.plan,
                licenseData.isTrial ? 1 : 0,
                customerEmail || '',
                customerName || '',
                companyName || '',
                JSON.stringify(licenseData.features),
                JSON.stringify(licenseData.limits),
                1,
                licenseData.issuedAt,
                licenseData.expiresAt,
                Date.now(),
                Date.now(),
                req.user.username
            ],
            function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) {
                        return res.status(409).json({ error: 'Bu lisans anahtarı zaten mevcut' });
                    }
                    logger.error('License creation error:', err);
                    return res.status(500).json({ error: 'Lisans oluşturulamadı' });
                }

                // Log history
                db.run(
                    `INSERT INTO license_history (license_id, action, new_value, performed_by, created_at)
                     VALUES (?, ?, ?, ?, ?)`,
                    [this.lastID, 'created', JSON.stringify(licenseData), req.user.username, Date.now()]
                );

                // Clear cache
                clearLicenseCache();

                logger.info(`License created: ${licenseData.key} by ${req.user.username}`);
                res.status(201).json({
                    id: this.lastID,
                    ...licenseData
                });
            }
        );
    } catch (error) {
        logger.error('License creation error:', error);
        res.status(500).json({ error: 'Lisans oluşturulamadı' });
    }
});

/**
 * POST /api/licenses/trial
 * Trial lisansı oluştur (Public - email ile)
 */
router.post('/trial', async (req, res) => {
    try {
        const { email, name, companyName } = req.body;

        // Validation
        if (!email || !email.includes('@')) {
            return res.status(400).json({ error: 'Geçerli bir email adresi gerekli' });
        }

        // Check if email already has a trial
        db.get(
            'SELECT * FROM licenses WHERE customer_email = ? AND is_trial = 1',
            [email],
            (err, row) => {
                if (err) {
                    logger.error('Trial check error:', err);
                    return res.status(500).json({ error: 'Kontrol edilemedi' });
                }

                if (row) {
                    return res.status(409).json({
                        error: 'Bu email adresi için zaten bir trial lisans mevcut'
                    });
                }

                // Create trial license
                const trialLicense = createTrialLicense(email, name || '');

                // Insert to database
                db.run(
                    `INSERT INTO licenses (
                        key, plan, is_trial, customer_email, customer_name, company_name,
                        features, limits, is_active, issued_at, expires_at, 
                        created_at, updated_at, created_by
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        trialLicense.key,
                        trialLicense.plan,
                        1,
                        email,
                        name || '',
                        companyName || '',
                        JSON.stringify(trialLicense.features),
                        JSON.stringify(trialLicense.limits),
                        1,
                        trialLicense.issuedAt,
                        trialLicense.expiresAt,
                        Date.now(),
                        Date.now(),
                        'trial_system'
                    ],
                    function (err) {
                        if (err) {
                            logger.error('Trial license creation error:', err);
                            return res.status(500).json({ error: 'Trial lisans oluşturulamadı' });
                        }

                        // Log history
                        db.run(
                            `INSERT INTO license_history (license_id, action, new_value, performed_by, created_at)
                             VALUES (?, ?, ?, ?, ?)`,
                            [this.lastID, 'trial_created', JSON.stringify(trialLicense), 'system', Date.now()]
                        );

                        clearLicenseCache();

                        logger.info(`Trial license created: ${email}`);
                        res.status(201).json({
                            success: true,
                            message: '14 günlük PRO trial lisansınız oluşturuldu!',
                            license: formatLicenseInfo(trialLicense)
                        });
                    }
                );
            }
        );
    } catch (error) {
        logger.error('Trial creation error:', error);
        res.status(500).json({ error: 'Trial lisans oluşturulamadı' });
    }
});

/**
 * PUT /api/licenses/:id/activate
 * Lisansı aktifleştir (Admin only)
 */
router.put('/:id/activate', authenticateToken, authorizeRoles('ADMIN'), (req, res) => {
    const { id } = req.params;
    const now = Date.now();

    db.run(
        'UPDATE licenses SET is_active = 1, activated_at = ?, updated_at = ? WHERE id = ?',
        [now, now, id],
        function (err) {
            if (err) {
                logger.error('License activation error:', err);
                return res.status(500).json({ error: 'Lisans aktifleştirilemedi' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Lisans bulunamadı' });
            }

            // Log history
            db.run(
                `INSERT INTO license_history (license_id, action, performed_by, created_at)
                 VALUES (?, ?, ?, ?)`,
                [id, 'activated', req.user.username, now]
            );

            clearLicenseCache();
            logger.info(`License activated: ID ${id} by ${req.user.username}`);
            res.json({ success: true, message: 'Lisans aktifleştirildi' });
        }
    );
});

/**
 * PUT /api/licenses/:id/deactivate
 * Lisansı devre dışı bırak (Admin only)
 */
router.put('/:id/deactivate', authenticateToken, authorizeRoles('ADMIN'), (req, res) => {
    const { id } = req.params;
    const now = Date.now();

    db.run(
        'UPDATE licenses SET is_active = 0, deactivated_at = ?, updated_at = ? WHERE id = ?',
        [now, now, id],
        function (err) {
            if (err) {
                logger.error('License deactivation error:', err);
                return res.status(500).json({ error: 'Lisans devre dışı bırakılamadı' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Lisans bulunamadı' });
            }

            // Log history
            db.run(
                `INSERT INTO license_history (license_id, action, performed_by, created_at)
                 VALUES (?, ?, ?, ?)`,
                [id, 'deactivated', req.user.username, now]
            );

            clearLicenseCache();
            logger.info(`License deactivated: ID ${id} by ${req.user.username}`);
            res.json({ success: true, message: 'Lisans devre dışı bırakıldı' });
        }
    );
});

/**
 * GET /api/licenses/:id/usage
 * Lisans kullanım istatistiklerini getir
 */
router.get('/:id/usage', authenticateToken, (req, res) => {
    const { id } = req.params;

    db.all(
        `SELECT * FROM license_usage 
         WHERE license_id = ? 
         ORDER BY period_start DESC 
         LIMIT 12`,
        [id],
        (err, rows) => {
            if (err) {
                logger.error('License usage fetch error:', err);
                return res.status(500).json({ error: 'Kullanım bilgisi getirilemedi' });
            }

            res.json(rows);
        }
    );
});

/**
 * DELETE /api/licenses/:id
 * Lisansı sil (soft delete, Admin only)
 */
router.delete('/:id', authenticateToken, authorizeRoles('ADMIN'), (req, res) => {
    const { id } = req.params;
    const now = Date.now();

    db.run(
        'UPDATE licenses SET deleted_at = ?, updated_at = ? WHERE id = ?',
        [now, now, id],
        function (err) {
            if (err) {
                logger.error('License deletion error:', err);
                return res.status(500).json({ error: 'Lisans silinemedi' });
            }

            if (this.changes === 0) {
                return res.status(404).json({ error: 'Lisans bulunamadı' });
            }

            // Log history
            db.run(
                `INSERT INTO license_history (license_id, action, performed_by, created_at)
                 VALUES (?, ?, ?, ?)`,
                [id, 'deleted', req.user.username, now]
            );

            clearLicenseCache();
            logger.info(`License deleted: ID ${id} by ${req.user.username}`);
            res.json({ success: true, message: 'Lisans silindi' });
        }
    );
});

export default router;
