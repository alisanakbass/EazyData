import Joi from 'joi';
import dotenv from 'dotenv';

dotenv.config();

/**
 * Environment Configuration Schema
 * Joi ile environment variables validation
 */
const envSchema = Joi.object({
    // Node Environment
    NODE_ENV: Joi.string()
        .valid('development', 'production', 'test')
        .default('development'),

    // Server Configuration
    PORT: Joi.number()
        .default(3000)
        .description('Server port'),

    // Database Configuration
    DB_TYPE: Joi.string()
        .valid('sqlite', 'postgres')
        .default('sqlite')
        .description('Database type'),

    // PostgreSQL Configuration
    POSTGRES_HOST: Joi.string()
        .when('DB_TYPE', {
            is: 'postgres',
            then: Joi.required(),
            otherwise: Joi.optional()
        })
        .default('localhost'),

    POSTGRES_PORT: Joi.number()
        .when('DB_TYPE', {
            is: 'postgres',
            then: Joi.required(),
            otherwise: Joi.optional()
        })
        .default(5432),

    POSTGRES_USER: Joi.string()
        .when('DB_TYPE', {
            is: 'postgres',
            then: Joi.required(),
            otherwise: Joi.optional()
        })
        .default('eazydata'),

    POSTGRES_PASSWORD: Joi.string()
        .when('DB_TYPE', {
            is: 'postgres',
            then: Joi.required(),
            otherwise: Joi.optional()
        })
        .min(8)
        .description('PostgreSQL password (min 8 characters in production)'),

    POSTGRES_DB: Joi.string()
        .when('DB_TYPE', {
            is: 'postgres',
            then: Joi.required(),
            otherwise: Joi.optional()
        })
        .default('eazydata'),

    // Database Pool Configuration
    DB_POOL_MIN: Joi.number()
        .min(1)
        .max(10)
        .default(2),

    DB_POOL_MAX: Joi.number()
        .min(5)
        .max(50)
        .default(10),

    // JWT Configuration
    JWT_SECRET: Joi.string()
        .min(32)
        .required()
        .description('JWT secret key (minimum 32 characters)'),

    // CORS Configuration
    ALLOWED_ORIGINS: Joi.string()
        .optional()
        .description('Comma-separated list of allowed origins'),

    // pgAdmin Configuration (Optional)
    PGADMIN_EMAIL: Joi.string()
        .email()
        .optional()
        .default('admin@eazydata.local'),

    PGADMIN_PASSWORD: Joi.string()
        .optional()
        .default('admin'),

    PGADMIN_PORT: Joi.number()
        .optional()
        .default(5050),

}).unknown(true); // Allow other environment variables

/**
 * Validate environment variables
 */
export function validateEnv() {
    const { error, value } = envSchema.validate(process.env, {
        abortEarly: false, // Show all errors
        stripUnknown: false
    });

    if (error) {
        console.error('❌ Environment variable validation failed:');
        error.details.forEach(detail => {
            console.error(`   - ${detail.message}`);
        });
        throw new Error('Invalid environment configuration');
    }

    return value;
}

/**
 * Load and validate configuration
 */
export function loadConfig() {
    try {
        const config = validateEnv();

        console.log('✅ Environment variables validated successfully');
        console.log(`   NODE_ENV: ${config.NODE_ENV}`);
        console.log(`   DB_TYPE: ${config.DB_TYPE}`);
        console.log(`   PORT: ${config.PORT}`);

        if (config.NODE_ENV === 'production') {
            // Additional production checks
            if (!config.JWT_SECRET || config.JWT_SECRET.length < 32) {
                throw new Error('Production requires a strong JWT_SECRET (min 32 characters)');
            }

            if (config.DB_TYPE === 'postgres' && !config.POSTGRES_PASSWORD) {
                throw new Error('Production requires POSTGRES_PASSWORD');
            }

            if (config.DB_TYPE === 'postgres' && config.POSTGRES_PASSWORD.length < 12) {
                console.warn('⚠️ POSTGRES_PASSWORD should be at least 12 characters in production');
            }
        }

        return config;
    } catch (error) {
        console.error('❌ Configuration error:', error.message);
        process.exit(1);
    }
}

/**
 * Get specific config value
 */
export function getConfig(key, defaultValue = null) {
    return process.env[key] || defaultValue;
}

/**
 * Check if in production
 */
export function isProduction() {
    return process.env.NODE_ENV === 'production';
}

/**
 * Check if in development
 */
export function isDevelopment() {
    return process.env.NODE_ENV === 'development' || !process.env.NODE_ENV;
}

/**
 * Check if in test
 */
export function isTest() {
    return process.env.NODE_ENV === 'test';
}

/**
 * Get database configuration
 */
export function getDatabaseConfig() {
    return {
        type: process.env.DB_TYPE || 'sqlite',
        postgres: {
            host: process.env.POSTGRES_HOST || 'localhost',
            port: parseInt(process.env.POSTGRES_PORT || '5432'),
            user: process.env.POSTGRES_USER || 'eazydata',
            password: process.env.POSTGRES_PASSWORD,
            database: process.env.POSTGRES_DB || 'eazydata',
            pool: {
                min: parseInt(process.env.DB_POOL_MIN || '2'),
                max: parseInt(process.env.DB_POOL_MAX || '10')
            }
        }
    };
}

/**
 * Get CORS configuration
 */
export function getCorsConfig() {
    const allowedOrigins = process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS.split(',').map(origin => origin.trim())
        : [];

    // Development defaults
    if (isDevelopment()) {
        allowedOrigins.push(
            'http://localhost:5173',
            'http://localhost:5174',
            'http://127.0.0.1:5173',
            'http://127.0.0.1:5174'
        );
    }

    return allowedOrigins;
}

// Auto-validate on import
const config = loadConfig();

export default config;
