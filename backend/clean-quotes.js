import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const db = new sqlite3.Database(join(__dirname, 'inventory.db'), (err) => {
    if (err) {
        console.error('❌ Veritabanı hatası:', err);
        process.exit(1);
    }
});

console.log('🧹 Ürün isimlerinden tırnak işaretleri temizleniyor...');

// Tırnak işaretlerini temizle
const cleanQuotes = (text) => {
    if (!text) return text;
    return text.trim().replace(/^["']+|["']+$/g, '');
};

db.all('SELECT id, name, brand, category, barcode FROM products', [], (err, rows) => {
    if (err) {
        console.error('❌ Okuma hatası:', err);
        process.exit(1);
    }

    console.log(`📊 ${rows.length} ürün bulundu. Temizleniyor...`);

    let cleanedCount = 0;
    let processed = 0;

    rows.forEach((row) => {
        const cleanedName = cleanQuotes(row.name);
        const cleanedBrand = cleanQuotes(row.brand);
        const cleanedCategory = cleanQuotes(row.category);
        const cleanedBarcode = cleanQuotes(row.barcode);

        // Değişiklik var mı kontrol et
        if (
            cleanedName !== row.name ||
            cleanedBrand !== row.brand ||
            cleanedCategory !== row.category ||
            cleanedBarcode !== row.barcode
        ) {
            db.run(
                'UPDATE products SET name = ?, brand = ?, category = ?, barcode = ? WHERE id = ?',
                [cleanedName, cleanedBrand, cleanedCategory, cleanedBarcode, row.id],
                (err) => {
                    if (err) {
                        console.error(`❌ Güncelleme hatası (ID: ${row.id}):`, err);
                    } else {
                        cleanedCount++;
                    }

                    processed++;
                    if (processed === rows.length) {
                        console.log(`✅ ${cleanedCount} ürün temizlendi!`);
                        console.log('✅ İşlem tamamlandı.');
                        db.close();
                        process.exit(0);
                    }
                }
            );
        } else {
            processed++;
            if (processed === rows.length) {
                console.log(`✅ ${cleanedCount} ürün temizlendi!`);
                console.log('✅ İşlem tamamlandı.');
                db.close();
                process.exit(0);
            }
        }
    });
});
