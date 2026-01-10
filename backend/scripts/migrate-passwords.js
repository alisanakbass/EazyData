import sqlite3 from 'sqlite3';
import bcrypt from 'bcrypt';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, '..', 'inventory.db');
const db = new sqlite3.Database(dbPath);

console.log('🔄 Şifre migration işlemi başlıyor...\n');

// Tüm kullanıcıları al
db.all('SELECT id, username, password FROM users', [], async (err, users) => {
    if (err) {
        console.error('❌ Kullanıcılar alınamadı:', err);
        db.close();
        return;
    }

    console.log(`📊 Toplam ${users.length} kullanıcı bulundu\n`);

    let migratedCount = 0;
    let alreadyHashedCount = 0;

    for (const user of users) {
        try {
            // Şifre zaten hash'lenmiş mi kontrol et (bcrypt hash'leri "$2b$" ile başlar)
            if (user.password.startsWith('$2b$') || user.password.startsWith('$2a$')) {
                console.log(`⏭️  ${user.username}: Şifre zaten hash'lenmiş`);
                alreadyHashedCount++;
                continue;
            }

            // Düz metin şifreyi hash'le
            const hashedPassword = await bcrypt.hash(user.password, 10);

            // Veritabanını güncelle
            await new Promise((resolve, reject) => {
                db.run(
                    'UPDATE users SET password = ? WHERE id = ?',
                    [hashedPassword, user.id],
                    (updateErr) => {
                        if (updateErr) {
                            reject(updateErr);
                        } else {
                            resolve();
                        }
                    }
                );
            });

            console.log(`✅ ${user.username}: Şifre başarıyla hash'lendi`);
            migratedCount++;

        } catch (error) {
            console.error(`❌ ${user.username}: Hata oluştu:`, error);
        }
    }

    console.log(`\n📊 İşlem Özeti:`);
    console.log(`   ✅ Hash'lenen şifreler: ${migratedCount}`);
    console.log(`   ⏭️  Zaten hash'li olanlar: ${alreadyHashedCount}`);
    console.log(`   📈 Toplam: ${users.length}`);
    console.log(`\n🎉 Migration tamamlandı!\n`);

    db.close();
});
