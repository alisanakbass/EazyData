import jwt from 'jsonwebtoken';

// JWT Secret - Production'da .env'den alınmalı
const JWT_SECRET = process.env.JWT_SECRET || 'eazydata-super-secret-key-change-this-in-production';
const JWT_EXPIRES_IN = '7d'; // 7 gün
const REFRESH_TOKEN_EXPIRES_IN = '30d'; // 30 gün

/**
 * JWT Token üretir
 * @param {Object} payload - Token'a eklenecek veri
 * @param {string} expiresIn - Token süresi (varsayılan: 7d)
 * @returns {string} JWT token
 */
export function generateToken(payload, expiresIn = JWT_EXPIRES_IN) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

/**
 * Refresh token üretir
 * @param {Object} payload - Token'a eklenecek veri
 * @returns {string} Refresh token
 */
export function generateRefreshToken(payload) {
    return jwt.sign(payload, JWT_SECRET, { expiresIn: REFRESH_TOKEN_EXPIRES_IN });
}

/**
 * Token doğrulama
 * @param {string} token - Doğrulanacak token
 * @returns {Object|null} Decoded payload veya null
 */
export function verifyToken(token) {
    try {
        return jwt.verify(token, JWT_SECRET);
    } catch (error) {
        return null;
    }
}

/**
 * Authentication Middleware
 * Her korumalı route'da kullanılır
 */
export function authenticateToken(req, res, next) {
    // Token'ı header'dan al
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // "Bearer TOKEN"

    if (!token) {
        return res.status(401).json({
            error: 'Unauthorized',
            message: 'Token bulunamadı. Lütfen giriş yapın.'
        });
    }

    const decoded = verifyToken(token);

    if (!decoded) {
        return res.status(403).json({
            error: 'Forbidden',
            message: 'Geçersiz veya süresi dolmuş token'
        });
    }

    // Decoded bilgileri request'e ekle
    req.user = decoded;
    next();
}

/**
 * Role-based authorization middleware
 * Belirli roller için endpoint koruma
 */
export function authorizeRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Unauthorized',
                message: 'Kullanıcı doğrulanamadı'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                error: 'Forbidden',
                message: 'Bu işlem için yetkiniz yok'
            });
        }

        next();
    };
}

/**
 * Optional auth - Token varsa doğrula ama yoksa da devam et
 */
export function optionalAuth(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
        const decoded = verifyToken(token);
        if (decoded) {
            req.user = decoded;
        }
    }

    next();
}

export default {
    generateToken,
    generateRefreshToken,
    verifyToken,
    authenticateToken,
    authorizeRoles,
    optionalAuth,
    JWT_SECRET
};
