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
    // Users tablosu
    db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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

            // Varsayılan kullanıcıları ekle
            db.get('SELECT COUNT(*) as count FROM users', [], (err, row) => {
                if (!err && row.count === 0) {
                    // Admin kullanıcı
                    db.run(`INSERT INTO users (username, password, role, fullName, createdAt) VALUES (?, ?, ?, ?, ?)`,
                        ['admin', 'admin123', 'ADMIN', 'Yönetici', Date.now()]);

                    // Personel kullanıcıları
                    db.run(`INSERT INTO users (username, password, role, fullName, createdAt) VALUES (?, ?, ?, ?, ?)`,
                        ['personel1', 'personel123', 'PERSONEL', 'Ahmet Yılmaz', Date.now()]);

                    db.run(`INSERT INTO users (username, password, role, fullName, createdAt) VALUES (?, ?, ?, ?, ?)`,
                        ['personel2', 'personel123', 'PERSONEL', 'Ayşe Demir', Date.now()]);

                    console.log('✅ Varsayılan kullanıcılar oluşturuldu');
                    console.log('   👨‍💼 Admin: admin / admin123');
                    console.log('   👤 Personel: personel1 / personel123');
                    console.log('   👤 Personel: personel2 / personel123');
                }
            });
        }
    });

    // Products tablosu
    db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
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
      createdByName TEXT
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

    // Brands (Markalar) tablosu
    db.run(`
    CREATE TABLE IF NOT EXISTS brands (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL
    )
  `, (err) => {
        if (err) {
            console.error('❌ Brands tablosu oluşturulamadı:', err);
        } else {
            console.log('✅ Brands tablosu hazır');
        }
    });

    // Categories (Kategoriler) tablosu
    db.run(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL
    )
  `, (err) => {
        if (err) {
            console.error('❌ Categories tablosu oluşturulamadı:', err);
        } else {
            console.log('✅ Categories tablosu hazır');
        }
    });

    // Units (Birimler) Tablosu
    db.run(`
    CREATE TABLE IF NOT EXISTS units (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL
    )
  `, () => console.log('✅ Units tablosu hazır (yeni)'));

    // Suppliers (Tedarikçiler) Tablosu
    db.run(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      contact TEXT,  -- Telefon, İlgili Kişi vb.
      address TEXT,
      createdAt INTEGER NOT NULL,
      createdBy TEXT NOT NULL
    )
  `, () => console.log('✅ Suppliers tablosu hazır (yeni)'));
});

export default db;
