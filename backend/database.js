import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// SQLite veritabanı oluştur
const db = new sqlite3.Database(join(__dirname, 'inventory.db'), (err) => {
  if (err) {
    console.error('❌ Veritabanı hatası:', err);
  } else {
    console.log('✅ Veritabanı bağlantısı kuruldu: inventory.db');
  }
});

// Tabloları oluştur
db.serialize(() => {
  // Tenants (Mağazalar/Müşteriler) tablosu - Phase 2.2
  db.run(`
    CREATE TABLE IF NOT EXISTS tenants (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL, -- Mağaza URL uzantısı (örn: aygunler-yapi)
      status TEXT DEFAULT 'ACTIVE', -- ACTIVE, SUSPENDED, TRIAL
      createdAt INTEGER NOT NULL
    )
  `, (err) => {
    if (!err) {
      // Varsayılan ana tenant'ı oluştur
      db.get('SELECT COUNT(*) as count FROM tenants', [], (err, row) => {
        if (!err && row.count === 0) {
          db.run(`INSERT INTO tenants (name, slug, createdAt) VALUES (?, ?, ?)`,
            ['Ana Mağaza', 'default-tenant', Date.now()]);
          console.log('✅ Varsayılan Tenant (Ana Mağaza) oluşturuldu');
        }
      });
    }
  });

  // Users tablosu
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER DEFAULT 1, -- Phase 2.2
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL,
      fullName TEXT NOT NULL,
      createdAt INTEGER NOT NULL
    )
  `, (err) => {
    if (err) {
      console.error('❌ Users tablosu oluşturulamadı:', err);
    } else {
      console.log('✅ Users tablosu hazır');

      // Varsayılan kullanıcıları ekle (Phase 2.2: Hashed passwords)
      db.get('SELECT COUNT(*) as count FROM users', [], async (err, row) => {
        if (!err && row.count === 0) {
          const bcrypt = await import('bcrypt');
          const saltRounds = 10;

          const adminPassword = await bcrypt.default.hash('admin123', saltRounds);
          const personelPassword = await bcrypt.default.hash('personel123', saltRounds);

          // Admin kullanıcı
          db.run(`INSERT INTO users (username, password, role, fullName, createdAt, tenant_id) VALUES (?, ?, ?, ?, ?, ?)`,
            ['admin', adminPassword, 'ADMIN', 'Yönetici', Date.now(), 1]);

          // Personel kullanıcıları
          db.run(`INSERT INTO users (username, password, role, fullName, createdAt, tenant_id) VALUES (?, ?, ?, ?, ?, ?)`,
            ['personel1', personelPassword, 'PERSONEL', 'Ahmet Yılmaz', Date.now(), 1]);

          db.run(`INSERT INTO users (username, password, role, fullName, createdAt, tenant_id) VALUES (?, ?, ?, ?, ?, ?)`,
            ['personel2', personelPassword, 'PERSONEL', 'Ayşe Demir', Date.now(), 1]);

          console.log('✅ Varsayılan kullanıcılar (Hashli) oluşturuldu');
        }
      });
    }
  });

  // Products tablosu
  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER DEFAULT 1, -- Phase 2.2
      name TEXT NOT NULL,
      brand TEXT,
      barcode TEXT,
      generated_barcode TEXT,
      quantity TEXT NOT NULL,
      unit TEXT NOT NULL,
      category TEXT,
      is_duplicate INTEGER DEFAULT 0,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL,
      createdByName TEXT,
      specifications TEXT,
      sub_category TEXT,
      product_type TEXT,
      purchasePrice REAL DEFAULT 0,
      salePrice REAL DEFAULT 0,
      minStock INTEGER DEFAULT 0,
      location TEXT
    )
  `, (err) => {
    if (err) {
      console.error('❌ Products tablosu oluşturulamadı:', err);
    } else {
      console.log('✅ Products tablosu hazır');
    }
  });

  // Mevcut tabloya yeni kolonlar ekle (varsa hata vermez)
  db.run(`ALTER TABLE products ADD COLUMN brand TEXT`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN generated_barcode TEXT`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN is_duplicate INTEGER DEFAULT 0`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN createdByName TEXT`, () => { });

  // Yeni Nalbur Özellikleri
  db.run(`ALTER TABLE products ADD COLUMN specifications TEXT`, () => { }); // JSON: {weight, length, material, color, etc}
  db.run(`ALTER TABLE products ADD COLUMN sub_category TEXT`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN product_type TEXT`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN purchasePrice REAL DEFAULT 0`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN salePrice REAL DEFAULT 0`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN minStock INTEGER DEFAULT 0`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN location TEXT`, () => { }); // Depo konumu

  // Mevcut tabloya tenant_id ekle (varsa hata vermez)
  db.run(`ALTER TABLE users ADD COLUMN tenant_id INTEGER DEFAULT 1`, () => { });
  db.run(`ALTER TABLE products ADD COLUMN tenant_id INTEGER DEFAULT 1`, () => { });

  // Brands (Markalar) tablosu
  db.run(`
    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER DEFAULT 1, -- Phase 2.2
      name TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL,
      UNIQUE(tenant_id, name) -- Mağaza bazında markalar benzersiz olmalı
    )
  `, (err) => {
    if (err) {
      console.error('❌ Brands tablosu oluşturulamadı:', err);
    } else {
      console.log('✅ Brands tablosu hazır');
    }
  });
  db.run(`ALTER TABLE brands ADD COLUMN tenant_id INTEGER DEFAULT 1`, () => { });

  // Categories (Kategoriler) tablosu
  db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER DEFAULT 1, -- Phase 2.2
      name TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL,
      UNIQUE(tenant_id, name)
    )
  `, (err) => {
    if (err) {
      console.error('❌ Categories tablosu oluşturulamadı:', err);
    } else {
      console.log('✅ Categories tablosu hazır');
    }
  });
  db.run(`ALTER TABLE categories ADD COLUMN tenant_id INTEGER DEFAULT 1`, () => { });
  db.run(`ALTER TABLE units ADD COLUMN name TEXT`, () => { });
  db.run(`ALTER TABLE units ADD COLUMN tenant_id INTEGER DEFAULT 1`, () => { });
  db.run(`ALTER TABLE suppliers ADD COLUMN tenant_id INTEGER DEFAULT 1`, () => { });

  // Units (Birimler) Tablosu
  db.run(`
    CREATE TABLE IF NOT EXISTS units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER DEFAULT 1,
      name TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL,
      UNIQUE(tenant_id, name)
    )
  `, () => console.log('✅ Units tablosu hazır (yeni)'));

  // Suppliers (Tedarikçiler) Tablosu
  db.run(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tenant_id INTEGER DEFAULT 1,
      name TEXT NOT NULL,
      contact TEXT,  -- Telefon, İlgili Kişi vb.
      address TEXT,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL,
      UNIQUE(tenant_id, name)
    )
  `, () => console.log('✅ Suppliers tablosu hazır (yeni)'));

  // ========================================
  // Licenses (Lisanslar) Tablosu - Phase 2.1
  // ========================================
  db.run(`
    CREATE TABLE IF NOT EXISTS licenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      key TEXT UNIQUE NOT NULL,
      plan TEXT NOT NULL CHECK(plan IN ('FREE', 'BASIC', 'PRO', 'ENTERPRISE')),
      is_trial INTEGER DEFAULT 0,
      customer_email TEXT,
      customer_name TEXT,
      company_name TEXT,
      features TEXT, -- JSON array
      limits TEXT, -- JSON object
      is_active INTEGER DEFAULT 1,
      issued_at INTEGER NOT NULL,
      expires_at INTEGER,
      activated_at INTEGER,
      deactivated_at INTEGER,
      notes TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      created_by TEXT,
      deleted_at INTEGER
    )
  `, (err) => {
    if (err) {
      console.error('❌ Licenses tablosu oluşturulamadı:', err);
    } else {
      console.log('✅ Licenses tablosu hazır (Phase 2.1)');

      // Varsayılan FREE lisans ekle (development)
      db.get('SELECT COUNT(*) as count FROM licenses', [], (err, row) => {
        if (!err && row.count === 0) {
          const now = Date.now();
          const oneYear = 365 * 24 * 60 * 60 * 1000;
          db.run(`
                        INSERT INTO licenses (key, plan, is_trial, customer_email, customer_name, features, limits, is_active, issued_at, expires_at, created_at, updated_at, created_by)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    `, [
            'DEV0-FREE-0000-0001',
            'FREE',
            0,
            'dev@eazydata.local',
            'Development User',
            JSON.stringify(['basic_inventory', 'barcode_scan']),
            JSON.stringify({ products: 50, users: 2, exports: 5, apiCalls: 1000, storage: 100 }),
            1,
            now,
            now + oneYear,
            now,
            now,
            'system'
          ]);
          console.log('   🔑 Varsayılan FREE lisans oluşturuldu');
        }
      });
    }
  });

  // License Usage Tracking
  db.run(`
    CREATE TABLE IF NOT EXISTS license_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_id INTEGER NOT NULL,
      usage_type TEXT NOT NULL,
      current_value INTEGER DEFAULT 0,
      period_start INTEGER NOT NULL,
      period_end INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE CASCADE,
      UNIQUE(license_id, usage_type, period_start)
    )
  `, () => console.log('✅ License Usage tablosu hazır'));

  // License History (Audit Log)
  db.run(`
    CREATE TABLE IF NOT EXISTS license_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      license_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      previous_value TEXT, -- JSON
      new_value TEXT, -- JSON
      performed_by TEXT,
      notes TEXT,
      ip_address TEXT,
      user_agent TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE CASCADE
    )
  `, () => console.log('✅ License History tablosu hazır'));

  // Indexes for performance
  db.run(`CREATE INDEX IF NOT EXISTS idx_licenses_key ON licenses(key)`, () => { });
  db.run(`CREATE INDEX IF NOT EXISTS idx_licenses_plan ON licenses(plan)`, () => { });
  db.run(`CREATE INDEX IF NOT EXISTS idx_licenses_active ON licenses(is_active)`, () => { });
  db.run(`CREATE INDEX IF NOT EXISTS idx_license_usage_license_id ON license_usage(license_id)`, () => { });
  db.run(`CREATE INDEX IF NOT EXISTS idx_license_history_license_id ON license_history(license_id)`, () => { });

});

export default db;
