import dotenv from 'dotenv';
import sqlite3 from 'sqlite3';
import pg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_TYPE = process.env.DB_TYPE || 'sqlite';

/**
 * Database Configuration
 * Hem SQLite hem PostgreSQL desteği
 */
class DatabaseConfig {
    constructor() {
        this.dbType = DB_TYPE;
        this.connection = null;

        if (this.dbType === 'postgres') {
            this.initPostgres();
        } else {
            this.initSQLite();
        }
    }

    /**
     * SQLite Initialization (Development)
     */
    initSQLite() {
        const dbPath = path.join(__dirname, 'inventory.db');
        this.connection = new sqlite3.Database(dbPath, (err) => {
            if (err) {
                console.error('❌ SQLite bağlantı hatası:', err);
            } else {
                console.log('✅ SQLite veritabanına bağlanıldı:', dbPath);
            }
        });
    }

    /**
     * PostgreSQL Initialization (Production)
     */
    initPostgres() {
        const { Pool } = pg;

        this.pool = new Pool({
            host: process.env.POSTGRES_HOST || 'localhost',
            port: parseInt(process.env.POSTGRES_PORT || '5432'),
            user: process.env.POSTGRES_USER || 'eazydata',
            password: process.env.POSTGRES_PASSWORD || 'eazydata_dev_password',
            database: process.env.POSTGRES_DB || 'eazydata',
            min: parseInt(process.env.DB_POOL_MIN || '2'),
            max: parseInt(process.env.DB_POOL_MAX || '10'),
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        });

        this.pool.on('connect', () => {
            console.log('✅ PostgreSQL pool bağlantısı oluşturuldu');
        });

        this.pool.on('error', (err) => {
            console.error('❌ PostgreSQL pool hatası:', err);
        });

        console.log('✅ PostgreSQL pool yapılandırıldı');
    }

    /**
     * Generic Query Interface
     * Hem SQLite hem PostgreSQL için çalışır
     */
    async query(sql, params = []) {
        if (this.dbType === 'postgres') {
            return this.postgresQuery(sql, params);
        } else {
            return this.sqliteQuery(sql, params);
        }
    }

    /**
     * PostgreSQL Query
     */
    async postgresQuery(sql, params = []) {
        // PostgreSQL $1, $2 placeholder kullanır, ? yerine dönüştür
        let pgSql = sql;
        params.forEach((_, index) => {
            pgSql = pgSql.replace('?', `$${index + 1}`);
        });

        try {
            const result = await this.pool.query(pgSql, params);
            return result.rows;
        } catch (error) {
            console.error('❌ PostgreSQL query hatası:', error);
            throw error;
        }
    }

    /**
     * SQLite Query (Promise wrapper)
     */
    sqliteQuery(sql, params = []) {
        return new Promise((resolve, reject) => {
            // SELECT queries
            if (sql.trim().toUpperCase().startsWith('SELECT')) {
                this.connection.all(sql, params, (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows);
                });
            }
            // INSERT/UPDATE/DELETE queries
            else {
                this.connection.run(sql, params, function (err) {
                    if (err) reject(err);
                    else resolve({ lastID: this.lastID, changes: this.changes });
                });
            }
        });
    }

    /**
     * Get Single Row
     */
    async get(sql, params = []) {
        const rows = await this.query(sql, params);
        return rows && rows.length > 0 ? rows[0] : null;
    }

    /**
     * Get All Rows
     */
    async all(sql, params = []) {
        return await this.query(sql, params);
    }

    /**
     * Run Query (INSERT/UPDATE/DELETE)
     */
    async run(sql, params = []) {
        return await this.query(sql, params);
    }

    /**
     * Transaction Support
     */
    async beginTransaction() {
        if (this.dbType === 'postgres') {
            const client = await this.pool.connect();
            await client.query('BEGIN');
            return client;
        } else {
            return new Promise((resolve, reject) => {
                this.connection.run('BEGIN TRANSACTION', (err) => {
                    if (err) reject(err);
                    else resolve(this.connection);
                });
            });
        }
    }

    async commit(client) {
        if (this.dbType === 'postgres') {
            await client.query('COMMIT');
            client.release();
        } else {
            return new Promise((resolve, reject) => {
                this.connection.run('COMMIT', (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }
    }

    async rollback(client) {
        if (this.dbType === 'postgres') {
            await client.query('ROLLBACK');
            client.release();
        } else {
            return new Promise((resolve, reject) => {
                this.connection.run('ROLLBACK', (err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }
    }

    /**
     * Close Connection
     */
    close() {
        if (this.dbType === 'postgres') {
            return this.pool.end();
        } else {
            return new Promise((resolve, reject) => {
                this.connection.close((err) => {
                    if (err) reject(err);
                    else resolve();
                });
            });
        }
    }

    /**
     * Health Check
     */
    async healthCheck() {
        try {
            if (this.dbType === 'postgres') {
                await this.pool.query('SELECT 1');
            } else {
                await this.sqliteQuery('SELECT 1', []);
            }
            return { healthy: true, type: this.dbType };
        } catch (error) {
            return { healthy: false, type: this.dbType, error: error.message };
        }
    }
}

// Singleton instance
const dbConfig = new DatabaseConfig();

// SQLite compatibility için eski API'yi koru
const db = dbConfig.connection || dbConfig;

// Yeni API'yi export et
export { dbConfig, DatabaseConfig };

// Eski kod uyumluluğu için default export
export default db;
