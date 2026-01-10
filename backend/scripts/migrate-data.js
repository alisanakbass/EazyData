import sqlite3 from 'sqlite3';
import pg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

// ==================== CONFIGURATION ====================

const SQLITE_DB_PATH = path.join(__dirname, '..', 'inventory.db');
const BACKUP_DIR = path.join(__dirname, '..', 'migrations', 'backups');

const pgPool = new Pool({
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    user: process.env.POSTGRES_USER || 'eazydata',
    password: process.env.POSTGRES_PASSWORD || 'eazydata_dev_password',
    database: process.env.POSTGRES_DB || 'eazydata',
});

// ==================== HELPER FUNCTIONS ====================

/**
 * Create backup directory if not exists
 */
function ensureBackupDir() {
    if (!fs.existsSync(BACKUP_DIR)) {
        fs.mkdirSync(BACKUP_DIR, { recursive: true });
        console.log('✅ Backup klasörü oluşturuldu:', BACKUP_DIR);
    }
}

/**
 * Backup SQLite database
 */
function backupSQLite() {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupPath = path.join(BACKUP_DIR, `inventory_backup_${timestamp}.db`);

    if (fs.existsSync(SQLITE_DB_PATH)) {
        fs.copyFileSync(SQLITE_DB_PATH, backupPath);
        console.log('✅ SQLite yedeği alındı:', backupPath);
        return backupPath;
    } else {
        console.warn('⚠️ SQLite database bulunamadı:', SQLITE_DB_PATH);
        return null;
    }
}

/**
 * Get all data from SQLite table
 */
function getSQLiteData(tableName) {
    return new Promise((resolve, reject) => {
        const db = new sqlite3.Database(SQLITE_DB_PATH, (err) => {
            if (err) {
                reject(err);
                return;
            }
        });

        db.all(`SELECT * FROM ${tableName}`, [], (err, rows) => {
            db.close();
            if (err) {
                reject(err);
            } else {
                resolve(rows || []);
            }
        });
    });
}

/**
 * Insert data to PostgreSQL
 */
async function insertToPostgres(tableName, data, columnMapping) {
    if (!data || data.length === 0) {
        console.log(`ℹ️ ${tableName}: Veri yok, atlanıyor`);
        return { success: 0, failed: 0 };
    }

    let successCount = 0;
    let failedCount = 0;

    for (const row of data) {
        try {
            const columns = Object.keys(columnMapping);
            const values = columns.map(col => row[columnMapping[col]] !== undefined ? row[columnMapping[col]] : null);
            const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');

            const query = `
                INSERT INTO ${tableName} (${columns.join(', ')})
                VALUES (${placeholders})
                ON CONFLICT DO NOTHING
            `;

            await pgPool.query(query, values);
            successCount++;
        } catch (error) {
            console.error(`❌ ${tableName} veri ekleme hatası:`, error.message);
            failedCount++;
        }
    }

    return { success: successCount, failed: failedCount };
}

// ==================== MIGRATION FUNCTIONS ====================

/**
 * Migrate Users
 */
async function migrateUsers() {
    console.log('\n📊 Users tablosu migrasyonu başlıyor...');

    const sqliteData = await getSQLiteData('users');
    console.log(`   SQLite'da ${sqliteData.length} kullanıcı bulundu`);

    const columnMapping = {
        id: 'id',
        username: 'username',
        password: 'password',
        role: 'role',
        full_name: 'fullName',
        created_at: 'createdAt',
        is_active: 'is_active'
    };

    const result = await insertToPostgres('users', sqliteData, columnMapping);
    console.log(`   ✅ Başarılı: ${result.success}, ❌ Hatalı: ${result.failed}`);

    return result;
}

/**
 * Migrate Products
 */
async function migrateProducts() {
    console.log('\n📊 Products tablosu migrasyonu başlıyor...');

    const sqliteData = await getSQLiteData('products');
    console.log(`   SQLite'da ${sqliteData.length} ürün bulundu`);

    const columnMapping = {
        id: 'id',
        name: 'name',
        brand: 'brand',
        barcode: 'barcode',
        generated_barcode: 'generated_barcode',
        quantity: 'quantity',
        unit: 'unit',
        category: 'category',
        sub_category: 'sub_category',
        product_type: 'product_type',
        specifications: 'specifications',
        purchase_price: 'purchasePrice',
        sale_price: 'salePrice',
        min_stock: 'minStock',
        location: 'location',
        is_duplicate: 'is_duplicate',
        created_at: 'createdAt',
        created_by: 'createdBy',
        created_by_name: 'createdByName'
    };

    const result = await insertToPostgres('products', sqliteData, columnMapping);
    console.log(`   ✅ Başarılı: ${result.success}, ❌ Hatalı: ${result.failed}`);

    return result;
}

/**
 * Migrate Brands
 */
async function migrateBrands() {
    console.log('\n📊 Brands tablosu migrasyonu başlıyor...');

    const sqliteData = await getSQLiteData('brands');
    console.log(`   SQLite'da ${sqliteData.length} marka bulundu`);

    const columnMapping = {
        id: 'id',
        name: 'name',
        created_at: 'createdAt',
        created_by: 'createdBy'
    };

    const result = await insertToPostgres('brands', sqliteData, columnMapping);
    console.log(`   ✅ Başarılı: ${result.success}, ❌ Hatalı: ${result.failed}`);

    return result;
}

/**
 * Migrate Categories
 */
async function migrateCategories() {
    console.log('\n📊 Categories tablosu migrasyonu başlıyor...');

    const sqliteData = await getSQLiteData('categories');
    console.log(`   SQLite'da ${sqliteData.length} kategori bulundu`);

    const columnMapping = {
        id: 'id',
        name: 'name',
        created_at: 'createdAt',
        created_by: 'createdBy'
    };

    const result = await insertToPostgres('categories', sqliteData, columnMapping);
    console.log(`   ✅ Başarılı: ${result.success}, ❌ Hatalı: ${result.failed}`);

    return result;
}

/**
 * Migrate Units
 */
async function migrateUnits() {
    console.log('\n📊 Units tablosu migrasyonu başlıyor...');

    try {
        const sqliteData = await getSQLiteData('units');
        console.log(`   SQLite'da ${sqliteData.length} birim bulundu`);

        const columnMapping = {
            id: 'id',
            name: 'name',
            created_at: 'createdAt',
            created_by: 'createdBy'
        };

        const result = await insertToPostgres('units', sqliteData, columnMapping);
        console.log(`   ✅ Başarılı: ${result.success}, ❌ Hatalı: ${result.failed}`);

        return result;
    } catch (error) {
        console.log('   ℹ️ Units tablosu SQLite\'da yok, atlanıyor');
        return { success: 0, failed: 0 };
    }
}

/**
 * Migrate Suppliers
 */
async function migrateSuppliers() {
    console.log('\n📊 Suppliers tablosu migrasyonu başlıyor...');

    try {
        const sqliteData = await getSQLiteData('suppliers');
        console.log(`   SQLite'da ${sqliteData.length} tedarikçi bulundu`);

        const columnMapping = {
            id: 'id',
            name: 'name',
            contact: 'contact',
            address: 'address',
            created_at: 'createdAt',
            created_by: 'createdBy'
        };

        const result = await insertToPostgres('suppliers', sqliteData, columnMapping);
        console.log(`   ✅ Başarılı: ${result.success}, ❌ Hatalı: ${result.failed}`);

        return result;
    } catch (error) {
        console.log('   ℹ️ Suppliers tablosu SQLite\'da yok, atlanıyor');
        return { success: 0, failed: 0 };
    }
}

/**
 * Validate migration
 */
async function validateMigration() {
    console.log('\n🔍 Migrasyon doğrulaması yapılıyor...\n');

    const tables = ['users', 'products', 'brands', 'categories', 'units', 'suppliers'];

    for (const table of tables) {
        try {
            const sqliteData = await getSQLiteData(table);
            const pgResult = await pgPool.query(`SELECT COUNT(*) FROM ${table}`);
            const pgCount = parseInt(pgResult.rows[0].count);

            console.log(`   ${table}:`);
            console.log(`      SQLite: ${sqliteData.length} kayıt`);
            console.log(`      PostgreSQL: ${pgCount} kayıt`);

            if (sqliteData.length === pgCount) {
                console.log(`      ✅ Eşleşiyor`);
            } else {
                console.log(`      ⚠️ Farklı! (${Math.abs(sqliteData.length - pgCount)} kayıt fark var)`);
            }
        } catch (error) {
            console.log(`   ${table}: ℹ️ Atlandı (tablo yok)`);
        }
    }
}

// ==================== MAIN MIGRATION ====================

async function runMigration() {
    console.log('╔═══════════════════════════════════════════════════╗');
    console.log('║   EazyData SQLite → PostgreSQL Migration         ║');
    console.log('╚═══════════════════════════════════════════════════╝\n');

    try {
        // 1. Backup
        ensureBackupDir();
        backupSQLite();

        // 2. Test PostgreSQL connection
        console.log('\n🔌 PostgreSQL bağlantısı test ediliyor...');
        await pgPool.query('SELECT 1');
        console.log('✅ PostgreSQL bağlantısı başarılı\n');

        // 3. Migrate tables
        const results = {
            users: await migrateUsers(),
            products: await migrateProducts(),
            brands: await migrateBrands(),
            categories: await migrateCategories(),
            units: await migrateUnits(),
            suppliers: await migrateSuppliers()
        };

        // 4. Validate
        await validateMigration();

        // 5. Summary
        console.log('\n╔═══════════════════════════════════════════════════╗');
        console.log('║              Migration Özeti                      ║');
        console.log('╚═══════════════════════════════════════════════════╝\n');

        let totalSuccess = 0;
        let totalFailed = 0;

        for (const [table, result] of Object.entries(results)) {
            console.log(`   ${table}: ${result.success} başarılı, ${result.failed} hatalı`);
            totalSuccess += result.success;
            totalFailed += result.failed;
        }

        console.log('\n   ═══════════════════════════════════════════════');
        console.log(`   TOPLAM: ${totalSuccess} başarılı, ${totalFailed} hatalı`);
        console.log('   ═══════════════════════════════════════════════\n');

        if (totalFailed === 0) {
            console.log('🎉 Migrasyon başarıyla tamamlandı!\n');
        } else {
            console.log(`⚠️ Migrasyon tamamlandı ama ${totalFailed} hata oluştu.\n`);
        }

    } catch (error) {
        console.error('\n❌ Migrasyon hatası:', error);
        process.exit(1);
    } finally {
        await pgPool.end();
    }
}

// Run migration if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
    runMigration().then(() => {
        console.log('✅ Migration script tamamlandı');
        process.exit(0);
    }).catch((error) => {
        console.error('❌ Fatal error:', error);
        process.exit(1);
    });
}

export { runMigration, validateMigration };
