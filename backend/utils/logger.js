import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Morgan stream for Winston
 * HTTP request logs will be sent to Winston
 */
export const morganStream = {
    write: (message) => {
        logger.info(message.trim());
    }
};

// Logs klasörü oluştur
const logsDir = path.join(__dirname, '..', 'logs');
if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
}

// Custom log format
const logFormat = winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
);

// Console format (human-readable)
const consoleFormat = winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message, ...metadata }) => {
        let msg = `${timestamp} [${level}]: ${message}`;

        // Add metadata if exists
        if (Object.keys(metadata).length > 0) {
            msg += ` ${JSON.stringify(metadata)}`;
        }

        return msg;
    })
);

// Daily rotate file transport - Combined logs
const dailyRotateFileTransport = new DailyRotateFile({
    filename: path.join(logsDir, 'eazydata-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m', // 20MB
    maxFiles: '14d', // 14 gün sakla
    format: logFormat,
    level: 'info'
});

// Daily rotate file transport - Error logs
const errorRotateFileTransport = new DailyRotateFile({
    filename: path.join(logsDir, 'error-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '30d', // Error logları 30 gün sakla
    format: logFormat,
    level: 'error'
});

// Daily rotate file transport - Security logs
const securityRotateFileTransport = new DailyRotateFile({
    filename: path.join(logsDir, 'security-%DATE%.log'),
    datePattern: 'YYYY-MM-DD',
    maxSize: '20m',
    maxFiles: '90d', // Security logları 90 gün sakla
    format: logFormat,
    level: 'warn'
});

// Create logger
const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
    format: logFormat,
    defaultMeta: { service: 'eazydata-backend' },
    transports: [
        // Console transport (development)
        new winston.transports.Console({
            format: consoleFormat,
            level: process.env.NODE_ENV === 'production' ? 'info' : 'debug'
        }),

        // File transports
        dailyRotateFileTransport,
        errorRotateFileTransport,
        securityRotateFileTransport
    ],

    // Handle exceptions and rejections
    exceptionHandlers: [
        new DailyRotateFile({
            filename: path.join(logsDir, 'exceptions-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            maxSize: '20m',
            maxFiles: '30d'
        })
    ],

    rejectionHandlers: [
        new DailyRotateFile({
            filename: path.join(logsDir, 'rejections-%DATE%.log'),
            datePattern: 'YYYY-MM-DD',
            maxSize: '20m',
            maxFiles: '30d'
        })
    ]
});

// Production'da console logging'i kapat
if (process.env.NODE_ENV === 'production' && process.env.DISABLE_CONSOLE_LOGS === 'true') {
    logger.remove(logger.transports[0]); // Remove console transport
}

/**
 * Helper functions for common logging scenarios
 */

export const logInfo = (message, meta = {}) => {
    logger.info(message, meta);
};

export const logError = (message, error = null, meta = {}) => {
    if (error instanceof Error) {
        logger.error(message, {
            error: error.message,
            stack: error.stack,
            ...meta
        });
    } else {
        logger.error(message, meta);
    }
};

export const logWarn = (message, meta = {}) => {
    logger.warn(message, meta);
};

export const logDebug = (message, meta = {}) => {
    logger.debug(message, meta);
};

/**
 * Security event logging
 */
export const logSecurity = (event, details = {}) => {
    logger.warn(`SECURITY: ${event}`, {
        timestamp: new Date().toISOString(),
        ...details
    });
};

/**
 * HTTP Request logging
 */
export const logRequest = (req, res, duration) => {
    const logData = {
        method: req.method,
        url: req.url,
        status: res.statusCode,
        duration: `${duration}ms`,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.get('user-agent')
    };

    if (res.statusCode >= 500) {
        logger.error('HTTP Request Error', logData);
    } else if (res.statusCode >= 400) {
        logger.warn('HTTP Request Warning', logData);
    } else {
        logger.info('HTTP Request', logData);
    }
};

/**
 * Database operation logging
 */
export const logDatabase = (operation, table, details = {}) => {
    logger.info(`DB: ${operation} on ${table}`, details);
};

/**
 * Authentication logging
 */
export const logAuth = (action, username, success, details = {}) => {
    const level = success ? 'info' : 'warn';
    logger.log(level, `AUTH: ${action} - ${username}`, {
        success,
        timestamp: new Date().toISOString(),
        ...details
    });
};

/**
 * API usage logging
 */
export const logApiUsage = (endpoint, user, details = {}) => {
    logger.info(`API: ${endpoint}`, {
        user,
        timestamp: new Date().toISOString(),
        ...details
    });
};

/**
 * Performance logging
 */
export const logPerformance = (operation, duration, details = {}) => {
    if (duration > 1000) {
        logger.warn(`PERFORMANCE: ${operation} took ${duration}ms`, details);
    } else {
        logger.debug(`PERFORMANCE: ${operation} took ${duration}ms`, details);
    }
};

/**
 * Cleanup old logs
 */
export const cleanupOldLogs = () => {
    // Winston daily-rotate-file handles this automatically
    logger.info('Log cleanup initiated by daily-rotate-file');
};

/**
 * Express middleware for request logging
 */
export const requestLogger = (req, res, next) => {
    const startTime = Date.now();

    // Log response
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        logRequest(req, res, duration);
    });

    next();
};

/**
 * Express middleware for error logging
 */
export const errorLogger = (err, req, res, next) => {
    logError('Express Error', err, {
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('user-agent')
    });

    next(err);
};

// Log startup
logger.info('Logger initialized', {
    environment: process.env.NODE_ENV,
    logLevel: logger.level,
    logsDirectory: logsDir
});

// Export logger both as default and named
export { logger };
export default logger;
