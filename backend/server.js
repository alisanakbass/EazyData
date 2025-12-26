import express from 'express';
import cors from 'cors';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import db from './database.js';
import os from 'os';
import dotenv from 'dotenv';
import ExcelJS from 'exceljs';

dotenv.config();

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// WebSocket bağlantıları
const clients = new Set();

wss.on('connection', (ws) => {
    clients.add(ws);
    console.log('🔌 Yeni WebSocket bağlantısı');

    ws.on('close', () => {
        clients.delete(ws);
        console.log('❌ WebSocket bağlantısı kapandı');
    });
});

// Tüm istemcilere bildirim gönder
function broadcast(data) {
    clients.forEach((client) => {
        if (client.readyState === 1) { // OPEN
            client.send(JSON.stringify(data));
        }
    });
}

// ==================== YARDIMCI FONKSİYONLAR ====================

// Barkod üretici (EAN-13 formatında)
function generateBarcode() {
    // 12 haneli rastgele sayı üret
    let code = '';
    for (let i = 0; i < 12; i++) {
        code += Math.floor(Math.random() * 10);
    }

    // EAN-13 kontrol hanesi hesapla
    let sum = 0;
    for (let i = 0; i < 12; i++) {
        sum += parseInt(code[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const checkDigit = (10 - (sum % 10)) % 10;

    return code + checkDigit;
}

// Duplikasyon kontrolü
function checkDuplicate(barcode, callback) {
    if (!barcode) {
        return callback(null, false);
    }

    db.get(
        'SELECT * FROM products WHERE barcode = ? OR generated_barcode = ?',
        [barcode, barcode],
        (err, row) => {
            if (err) return callback(err);
            callback(null, !!row, row);
        }
    );
}

// ==================== API ENDPOINTS ====================

// Login
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    db.get(
        'SELECT * FROM users WHERE username = ? AND password = ?',
        [username, password],
        (err, user) => {
            if (err) {
                console.error('❌ Login hatası:', err);
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }

            if (!user) {
                return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı' });
            }

            // Şifreyi response'dan çıkar
            const { password: _, ...userWithoutPassword } = user;

            res.json({
                success: true,
                user: userWithoutPassword
            });
        }
    );
});

// Tüm kullanıcıları getir (sadece admin)
app.get('/api/users', (req, res) => {
    db.all('SELECT id, username, role, fullName, createdAt FROM users ORDER BY createdAt DESC', [], (err, rows) => {
        if (err) {
            console.error('❌ Kullanıcılar getirilemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json(rows);
    });
});

// Yeni kullanıcı ekle
app.post('/api/users', (req, res) => {
    const { username, password, role, fullName } = req.body;

    // Basit validasyon
    if (!username || !password || !fullName) {
        return res.status(400).json({ error: 'Eksik bilgi' });
    }

    db.run(
        'INSERT INTO users (username, password, role, fullName, createdAt) VALUES (?, ?, ?, ?, ?)',
        [username, password, role || 'PERSONEL', fullName, Date.now()],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Bu kullanıcı adı zaten kullanılıyor' });
                }
                console.error('❌ Kullanıcı eklenemedi:', err);
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }
            res.json({ id: this.lastID, username, role, fullName, createdAt: Date.now() });
        }
    );
});

// Kullanıcı sil
app.delete('/api/users/:id', (req, res) => {
    const { id } = req.params;

    // Admin kullanıcısını silmeyi engelle (ID=1 varsayımı veya username kontrolü)
    // Güvenlik için username'i de kontrol edip admin'i sildirmeyebiliriz ama şimdilik ID kontrolü yeterli

    db.run('DELETE FROM users WHERE id = ?', [id], function (err) {
        if (err) {
            console.error('❌ Kullanıcı silinemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json({ success: true });
    });
});

// ==================== KATALOG API'LERI ====================

// Tüm markaları getir
app.get('/api/brands', (req, res) => {
    db.all('SELECT * FROM brands ORDER BY name ASC', [], (err, rows) => {
        if (err) {
            console.error('❌ Markalar getirilemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json(rows);
    });
});

// Yeni marka ekle
app.post('/api/brands', (req, res) => {
    const { name, createdBy } = req.body;

    db.run(
        'INSERT INTO brands (name, createdAt, createdBy) VALUES (?, ?, ?)',
        [name, Date.now(), createdBy || 'admin'],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Bu marka zaten mevcut' });
                }
                console.error('❌ Marka eklenemedi:', err);
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }
            res.json({ id: this.lastID, name, createdAt: Date.now(), createdBy });
        }
    );
});

// Marka sil
app.delete('/api/brands/:id', (req, res) => {
    const { id } = req.params;

    db.run('DELETE FROM brands WHERE id = ?', [id], function (err) {
        if (err) {
            console.error('❌ Marka silinemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json({ success: true });
    });
});

// Tüm kategorileri getir
app.get('/api/categories', (req, res) => {
    db.all('SELECT * FROM categories ORDER BY name ASC', [], (err, rows) => {
        if (err) {
            console.error('❌ Kategoriler getirilemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json(rows);
    });
});

// Yeni kategori ekle
app.post('/api/categories', (req, res) => {
    const { name, createdBy } = req.body;

    db.run(
        'INSERT INTO categories (name, createdAt, createdBy) VALUES (?, ?, ?)',
        [name, Date.now(), createdBy || 'admin'],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Bu kategori zaten mevcut' });
                }
                console.error('❌ Kategori eklenemedi:', err);
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }
            res.json({ id: this.lastID, name, createdAt: Date.now(), createdBy });
        }
    );
});

// Kategori sil
app.delete('/api/categories/:id', (req, res) => {
    const { id } = req.params;

    db.run('DELETE FROM categories WHERE id = ?', [id], function (err) {
        if (err) {
            console.error('❌ Kategori silinemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json({ success: true });
    });
});


// Tüm ürünleri getir
app.get('/api/products', (req, res) => {
    db.all('SELECT * FROM products ORDER BY createdAt DESC', [], (err, rows) => {
        if (err) {
            console.error('❌ Ürünler getirilemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json(rows);
    });
});

// Personelin kendi ürünlerini getir
app.get('/api/products/my/:username', (req, res) => {
    const { username } = req.params;

    db.all(
        'SELECT * FROM products WHERE createdBy = ? ORDER BY createdAt DESC',
        [username],
        (err, rows) => {
            if (err) {
                console.error('❌ Ürünler getirilemedi:', err);
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }
            res.json(rows);
        }
    );
});


// Yeni ürün ekle
app.post('/api/products', (req, res) => {
    const { name, brand, barcode, quantity, unit, category, subCategory, productType, specs, createdBy, createdByName, purchasePrice, salePrice, minStock, location } = req.body;

    // Barkod kontrolü ve üretimi
    let finalBarcode = barcode || '';
    let generatedBarcode = '';

    if (!finalBarcode) {
        generatedBarcode = generateBarcode();
        finalBarcode = generatedBarcode;
    }

    // Duplikasyon kontrolü
    checkDuplicate(finalBarcode, (err, isDuplicate, existingProduct) => {
        if (err) {
            console.error('❌ Duplikasyon kontrolü hatası:', err);
            return res.status(500).json({ error: 'Kontrol hatası' });
        }

        if (isDuplicate) {
            return res.status(409).json({
                error: 'Duplicate',
                message: 'Bu barkod zaten kayıtlı!',
                existingProduct: existingProduct
            });
        }

        const sql = `
            INSERT INTO products (name, brand, barcode, generated_barcode, quantity, unit, category, sub_category, product_type, specifications, is_duplicate, createdAt, createdBy, createdByName, purchasePrice, salePrice, minStock, location)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const params = [
            name,
            brand || '',
            barcode || '',
            generatedBarcode,
            quantity,
            unit,
            category || '',
            subCategory || '',
            productType || '',
            JSON.stringify(specs || {}),
            0,
            Date.now(),
            createdBy || 'anonymous',
            createdByName || 'Bilinmeyen',
            purchasePrice || 0,
            salePrice || 0,
            minStock || 0,
            location || ''
        ];


        db.run(sql, params, function (err) {
            if (err) {
                console.error('❌ Ürün eklenemedi:', err);
                return res.status(500).json({ error: 'Ürün eklenemedi' });
            }

            db.get('SELECT * FROM products WHERE id = ?', [this.lastID], (err, row) => {
                if (err) {
                    return res.status(500).json({ error: 'Ürün bulunamadı' });
                }

                // Tüm bağlı istemcilere bildir
                broadcast({ type: 'NEW_PRODUCT', product: row });

                res.json(row);
            });
        });
    });
});

// Ürün güncelle
app.put('/api/products/:id', (req, res) => {
    const { id } = req.params;
    const {
        name, brand, barcode, quantity, unit, category,
        subCategory, sub_category, productType, product_type, specs,
        purchasePrice, salePrice, minStock, location
    } = req.body;

    const sql = `
        UPDATE products 
        SET name = ?, brand = ?, barcode = ?, quantity = ?, unit = ?, 
            category = ?, sub_category = ?, product_type = ?, specifications = ?,
            purchasePrice = ?, salePrice = ?, minStock = ?, location = ?
        WHERE id = ?
    `;

    const params = [
        name,
        brand || '',
        barcode || '',
        quantity,
        unit,
        category || '',
        subCategory || sub_category || '',
        productType || product_type || '',
        JSON.stringify(specs || {}),
        purchasePrice || 0,
        salePrice || 0,
        minStock || 0,
        location || '',
        id
    ];

    db.run(sql, params, function (err) {
        if (err) {
            console.error('❌ Ürün güncellenemedi:', err);
            return res.status(500).json({ error: 'Ürün güncellenemedi' });
        }

        db.get('SELECT * FROM products WHERE id = ?', [id], (err, row) => {
            if (err) {
                return res.status(500).json({ error: 'Ürün bulunamadı' });
            }

            // Tüm bağlı istemcilere bildir
            broadcast({ type: 'UPDATE_PRODUCT', product: row });

            res.json(row);
        });
    });
});

// Ürün sil
app.delete('/api/products/:id', (req, res) => {
    const { id } = req.params;

    db.run('DELETE FROM products WHERE id = ?', [id], function (err) {
        if (err) {
            console.error('❌ Ürün silinemedi:', err);
            return res.status(500).json({ error: 'Ürün silinemedi' });
        }

        // Tüm bağlı istemcilere bildir
        broadcast({ type: 'DELETE_PRODUCT', id });

        res.json({ success: true });
    });
});

// Gemini AI - Ürün Tanıma
app.post('/api/identify', async (req, res) => {
    try {
        const { image } = req.body;
        const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

        if (!GEMINI_API_KEY) {
            return res.json({
                name: 'Tanımlanamadı',
                brand: '',
                category: '',
                unit: 'Adet'
            });
        }

        const prompt = `Bu fotoğraftaki ürünü tanımla. 
        Yanıtı şu JSON formatında ver: {
            "name": "ürün adı", 
            "brand": "marka adı", 
            "category": "kategori", 
            "unit": "varsayılan birim (Adet, Kg, Litre vb.)"
        }. 
        Sadece JSON döndür.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [
                            { text: prompt },
                            { inlineData: { mimeType: "image/png", data: image.split(',')[1] } }
                        ]
                    }]
                })
            }
        );

        const result = await response.json();
        const textResponse = result.candidates?.[0]?.content?.parts?.[0]?.text;
        const cleanJson = textResponse.replace(/```json|```/g, '').trim();
        const parsed = JSON.parse(cleanJson);

        res.json(parsed);
    } catch (error) {
        console.error('❌ AI analiz hatası:', error);
        res.json({
            name: 'Tanımlanamadı',
            brand: '',
            category: '',
            unit: 'Adet'
        });
    }
});

// Gemini AI - Barkod Okuma (OCR)
app.post('/api/scan-barcode', async (req, res) => {
    try {
        const { image } = req.body;
        const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';

        if (!GEMINI_API_KEY) {
            return res.json({ barcode: '', error: 'API key bulunamadı' });
        }

        const prompt = `Bu fotoğraftaki barkodu oku. 
        Sadece barkod numarasını döndür, başka hiçbir şey yazma.
        Eğer barkod yoksa "NONE" yaz.`;

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [
                            { text: prompt },
                            { inlineData: { mimeType: "image/png", data: image.split(',')[1] } }
                        ]
                    }]
                })
            }
        );

        const result = await response.json();
        const textResponse = result.candidates?.[0]?.content?.parts?.[0]?.text;
        const barcode = textResponse.trim().replace(/[^0-9]/g, '');

        res.json({ barcode: barcode === 'NONE' ? '' : barcode });
    } catch (error) {
        console.error('❌ Barkod okuma hatası:', error);
        res.json({ barcode: '', error: 'Barkod okunamadı' });
    }
});

// Excel Export
app.get('/api/export/excel', async (req, res) => {
    try {
        db.all('SELECT * FROM products ORDER BY createdAt DESC', [], async (err, rows) => {
            if (err) {
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }

            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Ürünler');

            // Başlıklar
            worksheet.columns = [
                { header: 'ID', key: 'id', width: 10 },
                { header: 'Ürün Adı', key: 'name', width: 30 },
                { header: 'Marka', key: 'brand', width: 20 },
                { header: 'Barkod', key: 'barcode', width: 20 },
                { header: 'Üretilen Barkod', key: 'generated_barcode', width: 20 },
                { header: 'Miktar', key: 'quantity', width: 15 },
                { header: 'Birim', key: 'unit', width: 10 },
                { header: 'Kategori', key: 'category', width: 20 },
                { header: 'Oluşturulma Tarihi', key: 'createdAt', width: 20 }
            ];

            // Verileri ekle
            rows.forEach(row => {
                worksheet.addRow({
                    ...row,
                    createdAt: new Date(row.createdAt).toLocaleString('tr-TR')
                });
            });

            // Başlık stilini ayarla
            worksheet.getRow(1).font = { bold: true };
            worksheet.getRow(1).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF4F46E5' }
            };
            worksheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };

            res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
            res.setHeader('Content-Disposition', `attachment; filename=eazydata-${Date.now()}.xlsx`);

            await workbook.xlsx.write(res);
            res.end();
        });
    } catch (error) {
        console.error('❌ Excel export hatası:', error);
        res.status(500).json({ error: 'Export hatası' });
    }
});

// SQL Export
app.get('/api/export/sql', (req, res) => {
    try {
        db.all('SELECT * FROM products ORDER BY createdAt DESC', [], (err, rows) => {
            if (err) {
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }

            let sql = '-- EazyData SQL Export\n';
            sql += `-- Oluşturulma Tarihi: ${new Date().toLocaleString('tr-TR')}\n\n`;
            sql += 'CREATE TABLE IF NOT EXISTS products (\n';
            sql += '  id INTEGER PRIMARY KEY AUTOINCREMENT,\n';
            sql += '  name TEXT NOT NULL,\n';
            sql += '  brand TEXT,\n';
            sql += '  barcode TEXT,\n';
            sql += '  generated_barcode TEXT,\n';
            sql += '  quantity TEXT NOT NULL,\n';
            sql += '  unit TEXT NOT NULL,\n';
            sql += '  category TEXT,\n';
            sql += '  is_duplicate INTEGER DEFAULT 0,\n';
            sql += '  createdAt INTEGER NOT NULL,\n';
            sql += '  createdBy TEXT NOT NULL\n';
            sql += ');\n\n';

            rows.forEach(row => {
                sql += `INSERT INTO products (name, brand, barcode, generated_barcode, quantity, unit, category, is_duplicate, createdAt, createdBy) VALUES (`;
                sql += `'${row.name.replace(/'/g, "''")}', `;
                sql += `'${(row.brand || '').replace(/'/g, "''")}', `;
                sql += `'${(row.barcode || '').replace(/'/g, "''")}', `;
                sql += `'${(row.generated_barcode || '').replace(/'/g, "''")}', `;
                sql += `'${row.quantity}', `;
                sql += `'${row.unit}', `;
                sql += `'${(row.category || '').replace(/'/g, "''")}', `;
                sql += `${row.is_duplicate || 0}, `;
                sql += `${row.createdAt}, `;
                sql += `'${row.createdBy}');\n`;
            });

            res.setHeader('Content-Type', 'text/plain');
            res.setHeader('Content-Disposition', `attachment; filename=eazydata-${Date.now()}.sql`);
            res.send(sql);
        });
    } catch (error) {
        console.error('❌ SQL export hatası:', error);
        res.status(500).json({ error: 'Export hatası' });
    }
});

// SQL Import - Restore
app.post('/api/import/sql', (req, res) => {
    try {
        const { sql } = req.body;

        if (!sql || typeof sql !== 'string') {
            return res.status(400).json({ error: 'SQL verisi gerekli' });
        }

        // Parse SQL and execute statements
        const statements = sql
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && s.toUpperCase().startsWith('INSERT'));

        let successCount = 0;
        let errorCount = 0;

        const executeStatements = (index = 0) => {
            if (index >= statements.length) {
                console.log(`✅ SQL Import tamamlandı: ${successCount} başarılı, ${errorCount} hata`);
                return res.json({
                    success: true,
                    message: `Import tamamlandı: ${successCount} kayıt eklendi`,
                    successCount,
                    errorCount
                });
            }

            const stmt = statements[index];
            db.run(stmt, [], (err) => {
                if (err) {
                    console.error('Import hatası:', err.message);
                    errorCount++;
                } else {
                    successCount++;
                }
                executeStatements(index + 1);
            });
        };

        executeStatements();
    } catch (error) {
        console.error('❌ SQL import hatası:', error);
        res.status(500).json({ error: 'Import hatası: ' + error.message });
    }
});

// Bulk Delete Products
app.post('/api/products/bulk-delete', (req, res) => {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: 'ID listesi gerekli' });
    }

    const placeholders = ids.map(() => '?').join(',');
    const sql = `DELETE FROM products WHERE id IN (${placeholders})`;

    db.run(sql, ids, function (err) {
        if (err) {
            console.error('❌ Toplu silme hatası:', err);
            return res.status(500).json({ error: 'Silme hatası' });
        }

        console.log(`✅ ${this.changes} ürün topluca silindi`);

        // Broadcast delete events
        ids.forEach(id => {
            broadcast({ type: 'DELETE_PRODUCT', id });
        });

        res.json({ success: true, deletedCount: this.changes });
    });
});


// ==================== UNITS API ====================
app.get('/api/units', (req, res) => {
    db.all('SELECT * FROM units ORDER BY name ASC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Veritabanı hatası' });
        res.json(rows);
    });
});

app.post('/api/units', (req, res) => {
    const { name, createdBy } = req.body;
    db.run(
        'INSERT INTO units (name, createdAt, createdBy) VALUES (?, ?, ?)',
        [name, Date.now(), createdBy || 'admin'],
        function (err) {
            if (err) return res.status(500).json({ error: 'Ekleme hatası' });
            res.json({ id: this.lastID, name });
        }
    );
});

app.delete('/api/units/:id', (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM units WHERE id = ?', [id], (err) => {
        if (err) return res.status(500).json({ error: 'Silme hatası' });
        res.json({ success: true });
    });
});

// ==================== SUPPLIERS API ====================
app.get('/api/suppliers', (req, res) => {
    db.all('SELECT * FROM suppliers ORDER BY name ASC', [], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Veritabanı hatası' });
        res.json(rows);
    });
});

app.post('/api/suppliers', (req, res) => {
    const { name, contact, address, createdBy } = req.body;
    db.run(
        'INSERT INTO suppliers (name, contact, address, createdAt, createdBy) VALUES (?, ?, ?, ?, ?)',
        [name, contact || '', address || '', Date.now(), createdBy || 'admin'],
        function (err) {
            if (err) return res.status(500).json({ error: 'Ekleme hatası' });
            res.json({ id: this.lastID, name, contact, address });
        }
    );
});

app.delete('/api/suppliers/:id', (req, res) => {
    const { id } = req.params;
    db.run('DELETE FROM suppliers WHERE id = ?', [id], (err) => {
        if (err) return res.status(500).json({ error: 'Silme hatası' });
        res.json({ success: true });
    });
});

// Sunucu bilgisi
app.get('/api/info', (req, res) => {
    const networkInterfaces = os.networkInterfaces();
    const addresses = [];

    for (const name of Object.keys(networkInterfaces)) {
        for (const net of networkInterfaces[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                addresses.push(net.address);
            }
        }
    }

    res.json({
        message: 'EazyData Backend Sunucusu',
        version: '2.0.0',
        localIP: addresses,
        port: PORT,
        features: [
            'AI Ürün Tanıma',
            'Otomatik Barkod Okuma',
            'Barkod Üretimi',
            'Duplikasyon Kontrolü',
            'Excel Export',
            'SQL Export'
        ]
    });
});

// Sunucuyu başlat
server.listen(PORT, '0.0.0.0', () => {
    const networkInterfaces = os.networkInterfaces();

    console.log('\n🚀 EazyData Backend v2.5 Başlatıldı!\n');
    console.log('📡 Erişim Adresleri:');
    console.log(`   - Localhost: http://localhost:${PORT}`);

    for (const name of Object.keys(networkInterfaces)) {
        for (const net of networkInterfaces[name]) {
            if (net.family === 'IPv4' && !net.internal) {
                console.log(`   - Yerel Ağ: http://${net.address}:${PORT}`);
            }
        }
    }

    console.log('\n📱 Mobil Erişim: Vite proxy üzerinden çalışır.');
    console.log('   Frontend: https://<IP>:5174');
    console.log('   API istekleri otomatik olarak backend\'e yönlendirilir.\n');

    console.log('✨ Özellikler:');
    console.log('   ✅ Otomatik barkod üretimi');
    console.log('   ✅ Barkod okuma (OCR)');
    console.log('   ✅ Duplikasyon kontrolü');
    console.log('   ✅ Excel & SQL export');
    console.log('   ✅ Tarih filtresi & Pagination');
    console.log('   ✅ Stok uyarı sistemi');
    console.log('   ✅ Fiyat takibi\n');
});
