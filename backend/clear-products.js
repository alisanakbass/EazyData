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

console.log('⚠️  TÜM ÜRÜNLER SİLİNİYOR...');

db.run('DELETE FROM products', function (err) {
    if (err) {
        console.error('❌ Silme hatası:', err);
        process.exit(1);
    }

    console.log(`✅ ${this.changes} ürün silindi!`);
    console.log('✅ Veritabanı temizlendi. Artık yeni ürünleri yükleyebilirsiniz.');

    db.close();
    process.exit(0);
});
