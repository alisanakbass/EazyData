/**
 * ====================================
 * License Key Generator
 * ====================================
 * UUID tabanlı lisans anahtarı üretimi
 * Plan types: FREE, BASIC, PRO, ENTERPRISE
 */

import crypto from 'crypto';

// Plan seviyeleri
export const PLAN_TYPES = {
    FREE: 'FREE',
    BASIC: 'BASIC',
    PRO: 'PRO',
    ENTERPRISE: 'ENTERPRISE'
};

// Plan limitleri
export const PLAN_LIMITS = {
    FREE: {
        products: 50,
        users: 2,
        exports: 5, // Aylık
        apiCalls: 1000, // Aylık
        storage: 100, // MB
        features: ['basic_inventory', 'barcode_scan']
    },
    BASIC: {
        products: 500,
        users: 5,
        exports: 50,
        apiCalls: 10000,
        storage: 1000, // 1GB
        features: ['basic_inventory', 'barcode_scan', 'excel_export', 'reports', 'ai_recognition']
    },
    PRO: {
        products: -1, // Unlimited
        users: 20,
        exports: -1, // Unlimited
        apiCalls: -1, // Unlimited
        storage: 10000, // 10GB
        features: ['basic_inventory', 'barcode_scan', 'excel_export', 'reports', 'ai_recognition', 'advanced_analytics', 'api_access', 'multi_location']
    },
    ENTERPRISE: {
        products: -1, // Unlimited
        users: -1, // Unlimited
        exports: -1,
        apiCalls: -1,
        storage: -1, // Unlimited
        features: ['basic_inventory', 'barcode_scan', 'excel_export', 'reports', 'ai_recognition', 'advanced_analytics', 'api_access', 'multi_location', 'custom_integration', 'priority_support', 'sso', 'white_label']
    }
};

// Trial period (gün)
export const TRIAL_PERIOD_DAYS = 14;

/**
 * UUID v4 formatında benzersiz lisans anahtarı üret
 * Format: XXXX-XXXX-XXXX-XXXX
 */
export function generateLicenseKey() {
    const uuid = crypto.randomUUID();
    // UUID'yi daha okunabilir formata çevir (4 grup, her grup 4 karakter)
    const parts = uuid.replace(/-/g, '').toUpperCase();
    return `${parts.slice(0, 4)}-${parts.slice(4, 8)}-${parts.slice(8, 12)}-${parts.slice(12, 16)}`;
}

/**
 * Lisans verisi oluştur
 * @param {Object} options - Lisans seçenekleri
 * @param {string} options.plan - Plan tipi (FREE, BASIC, PRO, ENTERPRISE)
 * @param {string} options.customerEmail - Müşteri email
 * @param {string} options.customerName - Müşteri adı
 * @param {number} options.durationDays - Lisans süresi (gün), varsayılan: 365
 * @param {boolean} options.isTrial - Trial lisansı mı?
 * @returns {Object} Lisans verisi
 */
export function createLicense(options = {}) {
    const {
        plan = PLAN_TYPES.FREE,
        customerEmail = '',
        customerName = '',
        durationDays = 365,
        isTrial = false
    } = options;

    // Geçerli plan kontrolü
    if (!Object.values(PLAN_TYPES).includes(plan)) {
        throw new Error(`Geçersiz plan tipi: ${plan}`);
    }

    const now = Date.now();
    const expiresAt = isTrial
        ? now + (TRIAL_PERIOD_DAYS * 24 * 60 * 60 * 1000)
        : now + (durationDays * 24 * 60 * 60 * 1000);

    return {
        key: generateLicenseKey(),
        plan,
        isTrial,
        customerEmail,
        customerName,
        features: PLAN_LIMITS[plan].features,
        limits: {
            products: PLAN_LIMITS[plan].products,
            users: PLAN_LIMITS[plan].users,
            exports: PLAN_LIMITS[plan].exports,
            apiCalls: PLAN_LIMITS[plan].apiCalls,
            storage: PLAN_LIMITS[plan].storage
        },
        issuedAt: now,
        expiresAt,
        isActive: true,
        createdAt: now
    };
}

/**
 * Lisansın geçerli olup olmadığını kontrol et
 * @param {Object} license - Lisans verisi
 * @returns {Object} { valid: boolean, reason?: string }
 */
export function validateLicense(license) {
    if (!license) {
        return { valid: false, reason: 'Lisans bulunamadı' };
    }

    // Hem isActive (JS) hem is_active (DB) kontrolü yap, 1/true vs 0/false
    const isActive = license.isActive !== undefined ? license.isActive : license.is_active;

    if (isActive !== true && isActive !== 1) {
        return { valid: false, reason: 'Lisans aktif değil' };
    }

    const now = Date.now();
    const expiresAt = license.expiresAt !== undefined ? license.expiresAt : license.expires_at;

    if (expiresAt && expiresAt < now) {
        return { valid: false, reason: 'Lisans süresi dolmuş' };
    }

    return { valid: true };
}

/**
 * Lisansın kalan gün sayısını hesapla
 * @param {Object} license - Lisans verisi
 * @returns {number} Kalan gün sayısı
 */
export function getRemainingDays(license) {
    const expiresAt = license.expiresAt !== undefined ? license.expiresAt : license.expires_at;

    if (!expiresAt) {
        return 0;
    }

    const now = Date.now();
    const remaining = expiresAt - now;

    if (remaining <= 0) {
        return 0;
    }

    return Math.ceil(remaining / (24 * 60 * 60 * 1000));
}

/**
 * Feature flag kontrolü
 * @param {Object} license - Lisans verisi
 * @param {string} feature - Kontrol edilecek feature
 * @returns {boolean} Feature aktif mi?
 */
export function hasFeature(license, feature) {
    const features = license.features;
    if (!features) return false;

    // JSON string ise parse et
    const featuresList = typeof features === 'string' ? JSON.parse(features) : features;
    return Array.isArray(featuresList) && featuresList.includes(feature);
}

/**
 * Kullanım limitini kontrol et
 * @param {Object} license - Lisans verisi
 * @param {string} limitType - Limit tipi
 * @param {number} currentUsage - Mevcut kullanım
 * @returns {Object} { allowed: boolean, limit: number, usage: number, remaining: number }
 */
export function checkLimit(license, limitType, currentUsage) {
    const limits = license.limits;
    if (!limits) return { allowed: false, limit: 0, usage: currentUsage, remaining: 0 };

    const limitsObj = typeof limits === 'string' ? JSON.parse(limits) : limits;
    const limit = limitsObj[limitType];

    if (limit === -1) {
        return { allowed: true, limit: -1, usage: currentUsage, remaining: -1 };
    }

    const allowed = currentUsage < limit;
    const remaining = Math.max(0, limit - currentUsage);

    return { allowed, limit, usage: currentUsage, remaining };
}

/**
 * Trial lisansı oluştur
 * @param {string} customerEmail - Müşteri email
 * @param {string} customerName - Müşteri adı
 * @returns {Object} Trial lisans verisi
 */
export function createTrialLicense(customerEmail, customerName) {
    return createLicense({
        plan: PLAN_TYPES.PRO,
        customerEmail,
        customerName,
        isTrial: true
    });
}

/**
 * Lisans bilgisini formatla (özet)
 * @param {Object} license - Lisans verisi
 * @returns {Object} Formatlanmış lisans bilgisi
 */
export function formatLicenseInfo(license) {
    if (!license) {
        return null;
    }

    const validation = validateLicense(license);
    const remainingDays = getRemainingDays(license);
    const expiresAt = license.expiresAt !== undefined ? license.expiresAt : license.expires_at;
    const isTrial = license.isTrial !== undefined ? license.isTrial : license.is_trial;
    const features = typeof license.features === 'string' ? JSON.parse(license.features) : license.features;
    const limits = typeof license.limits === 'string' ? JSON.parse(license.limits) : license.limits;

    return {
        key: license.key,
        plan: license.plan,
        isTrial: isTrial === true || isTrial === 1,
        isValid: validation.valid,
        status: validation.valid ? 'active' : 'expired',
        reason: validation.reason,
        remainingDays,
        expiresAt: expiresAt ? new Date(expiresAt).toLocaleDateString('tr-TR') : 'Süresiz',
        features: features || [],
        limits: limits || {}
    };
}

export default {
    PLAN_TYPES,
    PLAN_LIMITS,
    TRIAL_PERIOD_DAYS,
    generateLicenseKey,
    createLicense,
    validateLicense,
    getRemainingDays,
    hasFeature,
    checkLimit,
    createTrialLicense,
    formatLicenseInfo
};
