import { logError } from '../utils/logger.js';

/**
 * Custom Error Classes
 */

export class AppError extends Error {
    constructor(message, statusCode = 500, isOperational = true) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        this.timestamp = new Date().toISOString();
        Error.captureStackTrace(this, this.constructor);
    }
}

export class ValidationError extends AppError {
    constructor(message, details = null) {
        super(message, 400, true);
        this.name = 'ValidationError';
        this.details = details;
    }
}

export class AuthenticationError extends AppError {
    constructor(message = 'Kimlik doğrulama başarısız') {
        super(message, 401, true);
        this.name = 'AuthenticationError';
    }
}

export class AuthorizationError extends AppError {
    constructor(message = 'Bu işlem için yetkiniz yok') {
        super(message, 403, true);
        this.name = 'AuthorizationError';
    }
}

export class NotFoundError extends AppError {
    constructor(resource = 'Kaynak') {
        super(`${resource} bulunamadı`, 404, true);
        this.name = 'NotFoundError';
    }
}

export class ConflictError extends AppError {
    constructor(message = 'Çakışma hatası') {
        super(message, 409, true);
        this.name = 'ConflictError';
    }
}

export class RateLimitError extends AppError {
    constructor(message = 'Çok fazla istek gönderdiniz', retryAfter = null) {
        super(message, 429, true);
        this.name = 'RateLimitError';
        this.retryAfter = retryAfter;
    }
}

export class DatabaseError extends AppError {
    constructor(message = 'Veritabanı hatası', originalError = null) {
        super(message, 500, false);
        this.name = 'DatabaseError';
        this.originalError = originalError;
    }
}

export class ExternalServiceError extends AppError {
    constructor(service, message = 'Harici servis hatası') {
        super(message, 503, false);
        this.name = 'ExternalServiceError';
        this.service = service;
    }
}

/**
 * Error Response Builder
 */
function buildErrorResponse(err, isDevelopment) {
    const response = {
        success: false,
        error: err.name || 'Error',
        message: err.message || 'Bir hata oluştu',
        timestamp: err.timestamp || new Date().toISOString()
    };

    // Validation errors - include details
    if (err instanceof ValidationError && err.details) {
        response.details = err.details;
    }

    // Rate limit errors - include retry info
    if (err instanceof RateLimitError && err.retryAfter) {
        response.retryAfter = err.retryAfter;
    }

    // Development mode - include stack trace
    if (isDevelopment) {
        response.stack = err.stack;

        if (err.originalError) {
            response.originalError = {
                message: err.originalError.message,
                stack: err.originalError.stack
            };
        }
    }

    // Production mode - generic messages for non-operational errors
    if (!isDevelopment && !err.isOperational) {
        response.message = 'Sunucu hatası oluştu. Lütfen daha sonra tekrar deneyin.';
        delete response.error; // Generic error type
    }

    return response;
}

/**
 * Main Error Handler Middleware
 */
export const errorHandler = (err, req, res, next) => {
    const isDevelopment = process.env.NODE_ENV !== 'production';

    // Default status code
    let statusCode = err.statusCode || 500;

    // Log the error
    if (err.isOperational) {
        // Operational errors - expected errors
        logError(`Operational Error: ${err.message}`, err, {
            url: req.url,
            method: req.method,
            ip: req.ip,
            user: req.user?.username
        });
    } else {
        // Programming or unknown errors - critical
        logError(`CRITICAL Error: ${err.message}`, err, {
            url: req.url,
            method: req.method,
            ip: req.ip,
            user: req.user?.username,
            body: req.body,
            params: req.params,
            query: req.query
        });
    }

    // Build error response
    const errorResponse = buildErrorResponse(err, isDevelopment);

    // Send response
    res.status(statusCode).json(errorResponse);
};

/**
 * 404 Not Found Handler
 */
export const notFoundHandler = (req, res, next) => {
    const error = new NotFoundError(`Route ${req.originalUrl}`);
    next(error);
};

/**
 * Async Error Wrapper
 * Wrap async route handlers to catch errors
 */
export const asyncHandler = (fn) => {
    return (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};

/**
 * Database Error Parser
 * Convert database-specific errors to AppErrors
 */
export const parseDatabaseError = (error) => {
    // SQLite errors
    if (error.code === 'SQLITE_CONSTRAINT') {
        if (error.message.includes('UNIQUE')) {
            return new ConflictError('Bu kayıt zaten mevcut');
        }
        return new ValidationError('Veritabanı kısıtlaması ihlal edildi');
    }

    // PostgreSQL errors
    if (error.code === '23505') { // Unique violation
        return new ConflictError('Bu kayıt zaten mevcut');
    }

    if (error.code === '23503') { // Foreign key violation
        return new ValidationError('İlişkili kayıt bulunamadı');
    }

    if (error.code === '23502') { // Not null violation
        return new ValidationError('Gerekli alan boş bırakılamaz');
    }

    // Generic database error
    return new DatabaseError('Veritabanı işlemi başarısız', error);
};

/**
 * Validation Error Parser (express-validator)
 */
export const parseValidationErrors = (errors) => {
    const details = errors.array().map(err => ({
        field: err.path || err.param,
        message: err.msg,
        value: err.value
    }));

    return new ValidationError('Doğrulama hatası', details);
};

/**
 * Handle Unhandled Promise Rejections
 */
export const handleUnhandledRejection = () => {
    process.on('unhandledRejection', (reason, promise) => {
        logError('Unhandled Promise Rejection', new Error(reason), {
            promise: promise
        });

        // Graceful shutdown in production
        if (process.env.NODE_ENV === 'production') {
            console.error('⚠️ Unhandled rejection. Shutting down gracefully...');
            process.exit(1);
        }
    });
};

/**
 * Handle Uncaught Exceptions
 */
export const handleUncaughtException = () => {
    process.on('uncaughtException', (error) => {
        logError('Uncaught Exception', error);

        console.error('💥 UNCAUGHT EXCEPTION! Shutting down...');
        console.error(error);

        // Exit process
        process.exit(1);
    });
};

/**
 * Graceful Shutdown Handler
 */
export const gracefulShutdown = (server) => {
    const shutdown = (signal) => {
        console.log(`\n${signal} received. Starting graceful shutdown...`);

        server.close(() => {
            console.log('✅ HTTP server closed');

            // Close database connections
            // db.close() if needed

            console.log('✅ Graceful shutdown completed');
            process.exit(0);
        });

        // Force shutdown after 10 seconds
        setTimeout(() => {
            console.error('⚠️ Forced shutdown after timeout');
            process.exit(1);
        }, 10000);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
};

// Initialize global handlers
handleUnhandledRejection();
handleUncaughtException();

export default {
    errorHandler,
    notFoundHandler,
    asyncHandler,
    parseDatabaseError,
    parseValidationErrors,
    gracefulShutdown,
    // Error classes
    AppError,
    ValidationError,
    AuthenticationError,
    AuthorizationError,
    NotFoundError,
    ConflictError,
    RateLimitError,
    DatabaseError,
    ExternalServiceError
};
