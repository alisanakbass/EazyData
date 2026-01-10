import rateLimit from 'express-rate-limit';

/**
 * Login endpoint için rate limiter
 * Brute force saldırılarına karşı koruma
 * 15 dakikada maksimum 5 deneme
 */
export const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'development' ? 1000 : 5,
    message: {
        error: 'Too Many Requests',
        message: 'Çok fazla giriş denemesi yaptınız. Lütfen 15 dakika sonra tekrar deneyin.'
    }
});

export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: process.env.NODE_ENV === 'development' ? 10000 : 100,
    message: {
        error: 'Too Many Requests',
        message: 'Çok fazla istek gönderdiniz. Lütfen biraz bekleyip tekrar deneyin.'
    }
});

export const aiLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: process.env.NODE_ENV === 'development' ? 500 : 20,
    message: {
        error: 'Too Many Requests',
        message: 'AI işlemleri için çok fazla istek gönderdiniz.'
    }
});

export const adminLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 1000,
    skip: () => process.env.NODE_ENV === 'development'
});

export const createUserLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: process.env.NODE_ENV === 'development' ? 100 : 3
});

export const exportLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: process.env.NODE_ENV === 'development' ? 100 : 5
});

export default {
    loginLimiter,
    apiLimiter,
    aiLimiter,
    adminLimiter,
    createUserLimiter,
    exportLimiter
};
