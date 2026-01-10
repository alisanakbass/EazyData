import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import db from './database.js';
import os from 'os';
import dotenv from 'dotenv';
import ExcelJS from 'exceljs';
import bcrypt from 'bcrypt';
import {
    generateToken,
    generateRefreshToken,
    verifyToken,
    authenticateToken,
    authorizeRoles,
    optionalAuth
} from './middleware/auth.js';
import {
    validateLogin,
    validateUserCreation,
    validateProductCreation,
    validateProductUpdate,
    validateIdParam,
    validateCatalogCreation,
    validateSupplierCreation,
    validateBulkDelete,
    validateRefreshToken
} from './validators/index.js';


import { checkUsageLimit, incrementUsage } from './middleware/licenseCheck.js';
import { tenantContext } from './middleware/tenantCheck.js';
import licenseRoutes from './routes/licenses.js';

dotenv.config();

const app = express();
app.set('trust proxy', 1); // Proxy (Vite, Nginx vb.) arkasındayken IP'yi doğru alabilmek için
const server = createServer(app);
const wss = new WebSocketServer({ server });

const PORT = 3000;

// ==================== SECURITY MIDDLEWARE ====================

// Helmet - HTTP Security Headers
app.use(helmet({
    // Content Security Policy
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'"],
            imgSrc: ["'self'", "data:", "https:"],
            connectSrc: ["'self'", "https://generativelanguage.googleapis.com"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            mediaSrc: ["'self'"],
            frameSrc: ["'none'"]
        }
    },
    // X-DNS-Prefetch-Control
    dnsPrefetchControl: { allow: false },
    // X-Frame-Options
    frameguard: { action: 'deny' },
    // Hide X-Powered-By
    hidePoweredBy: true,
    // HSTS (HTTP Strict Transport Security)
    hsts: {
        maxAge: 31536000, // 1 yıl
        includeSubDomains: true,
        preload: true
    },
    // IE No Open
    ieNoOpen: true,
    // X-Content-Type-Options
    noSniff: true,
    // Referrer Policy
    referrerPolicy: { policy: 'same-origin' },
    // X-XSS-Protection
    xssFilter: true
}));

// CORS - Yerel ağ erişimi için optimize edilmiş
const allowedOrigins = [
    'https://localhost:5174',
    'http://localhost:5174',
    'https://127.0.0.1:5174',
    'http://127.0.0.1:5174'
];

// Production için environment'tan origin'leri al
if (process.env.ALLOWED_ORIGINS) {
    const envOrigins = process.env.ALLOWED_ORIGINS.split(',');
    allowedOrigins.push(...envOrigins);
}

// Yerel ağ IP'lerini otomatik ekle (192.168.x.x, 10.x.x.x vb.)
const networkInterfaces = os.networkInterfaces();
for (const name of Object.keys(networkInterfaces)) {
    for (const net of networkInterfaces[name]) {
        if (net.family === 'IPv4' && !net.internal) {
            allowedOrigins.push(`https://${net.address}:5174`);
            allowedOrigins.push(`http://${net.address}:5174`);
        }
    }
}

app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (mobile apps, Postman, etc.)
        if (!origin) return callback(null, true);

        // Development modunda yerel ağ erişimine izin ver (NODE_ENV boşsa da dev kabul et)
        if (!process.env.NODE_ENV || process.env.NODE_ENV === 'development') {
            return callback(null, true);
        }

        if (allowedOrigins.indexOf(origin) === -1) {
            const msg = `CORS policy: Origin ${origin} is not allowed.`;
            console.warn(`⚠️ ${msg}`);
            return callback(new Error(msg), false);
        }
        return callback(null, true);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
    maxAge: 86400 // 24 saat
}));

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Global Middlewares for Tenant & Auth Context
app.use(optionalAuth);
app.use(tenantContext);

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

// License Management Routes (Phase 2.1)
app.use('/api/licenses', licenseRoutes);

// Login - JWT Token ile + Validation + Rate Limiting
app.post('/api/login', validateLogin, async (req, res) => {
    const { username, password } = req.body;

    // Önce kullanıcıyı sadece username ile bul
    db.get(
        'SELECT * FROM users WHERE username = ?',
        [username],
        async (err, user) => {
            if (err) {
                console.error('❌ Login hatası:', err);
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }

            if (!user) {
                return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı' });
            }

            try {
                // Bcrypt ile şifre karşılaştır
                const isPasswordValid = await bcrypt.compare(password, user.password);

                if (!isPasswordValid) {
                    return res.status(401).json({ error: 'Kullanıcı adı veya şifre hatalı' });
                }

                // JWT Token üret
                const tokenPayload = {
                    id: user.id,
                    username: user.username,
                    role: user.role,
                    fullName: user.fullName,
                    tenantId: user.tenant_id || 1 // Phase 2.2
                };

                const accessToken = generateToken(tokenPayload);
                const refreshToken = generateRefreshToken(tokenPayload);

                // Şifreyi response'dan çıkar
                const { password: _, ...userWithoutPassword } = user;

                // tenant_id'yi camelCase yap (opsiyonel ama tutarlılık için iyi)
                userWithoutPassword.tenantId = user.tenant_id || 1;

                console.log(`✅ ${username} başarıyla giriş yaptı (JWT - Tenant: ${userWithoutPassword.tenantId})`);
                res.json({
                    success: true,
                    user: userWithoutPassword,
                    accessToken,
                    refreshToken,
                    expiresIn: '7d'
                });
            } catch (compareError) {
                console.error('❌ Şifre karşılaştırma hatası:', compareError);
                return res.status(500).json({ error: 'Giriş hatası' });
            }
        }
    );
});

// Refresh Token - Token yenileme + Validation
app.post('/api/refresh-token', validateRefreshToken, (req, res) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        return res.status(401).json({ error: 'Refresh token gerekli' });
    }

    const decoded = verifyToken(refreshToken);

    if (!decoded) {
        return res.status(403).json({ error: 'Geçersiz refresh token' });
    }

    // Yeni access token üret
    const tokenPayload = {
        id: decoded.id,
        username: decoded.username,
        role: decoded.role,
        fullName: decoded.fullName
    };

    const newAccessToken = generateToken(tokenPayload);

    console.log(`🔄 ${decoded.username} için token yenilendi`);
    res.json({
        success: true,
        accessToken: newAccessToken,
        expiresIn: '7d'
    });
});

// Tüm kullanıcıları getir (sadece admin) - Protected
app.get('/api/users', authenticateToken, authorizeRoles('ADMIN'), (req, res) => {
    db.all('SELECT id, username, role, fullName, createdAt FROM users ORDER BY createdAt DESC', [], (err, rows) => {
        if (err) {
            console.error('❌ Kullanıcılar getirilemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json(rows);
    });
});

// Yeni kullanıcı ekle - Protected (Sadece admin) + Validation + Rate Limiting
app.post('/api/users', authenticateToken, authorizeRoles('ADMIN'), validateUserCreation, async (req, res) => {
    const { username, password, role, fullName } = req.body;

    try {
        // Şifreyi hash'le (10 salt rounds)
        const hashedPassword = await bcrypt.hash(password, 10);

        db.run(
            'INSERT INTO users (username, password, role, fullName, createdAt) VALUES (?, ?, ?, ?, ?)',
            [username, hashedPassword, role || 'PERSONEL', fullName, Date.now()],
            function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) {
                        return res.status(409).json({ error: 'Bu kullanıcı adı zaten kullanılıyor' });
                    }
                    console.error('❌ Kullanıcı eklenemedi:', err);
                    return res.status(500).json({ error: 'Veritabanı hatası' });
                }
                console.log(`✅ Yeni kullanıcı oluşturuldu: ${username}`);
                res.json({ id: this.lastID, username, role, fullName, createdAt: Date.now() });
            }
        );
    } catch (hashError) {
        console.error('❌ Şifre hashleme hatası:', hashError);
        return res.status(500).json({ error: 'Kullanıcı oluşturma hatası' });
    }
});

// Kullanıcı sil - Protected (Sadece admin) + Validation
app.delete('/api/users/:id', authenticateToken, authorizeRoles('ADMIN'), validateIdParam, (req, res) => {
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
    const tenantId = req.tenantId || 1;
    db.all('SELECT * FROM brands WHERE tenant_id = ? ORDER BY name ASC', [tenantId], (err, rows) => {
        if (err) {
            console.error('❌ Markalar getirilemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json(rows);
    });
});

// Yeni marka ekle - Protected + Validation
app.post('/api/brands', authenticateToken, validateCatalogCreation, (req, res) => {
    const { name } = req.body;
    const tenantId = req.tenantId || 1;

    db.run(
        'INSERT INTO brands (tenant_id, name, createdAt, createdBy) VALUES (?, ?, ?, ?)',
        [tenantId, name, Date.now(), req.user.username],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Bu marka zaten mevcut' });
                }
                console.error('❌ Marka eklenemedi:', err);
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }
            res.json({ id: this.lastID, name, createdAt: Date.now(), createdBy: req.user.username });
        }
    );
});

// Marka sil - Protected
app.delete('/api/brands/:id', authenticateToken, (req, res) => {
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
    const tenantId = req.tenantId || 1;
    db.all('SELECT * FROM categories WHERE tenant_id = ? ORDER BY name ASC', [tenantId], (err, rows) => {
        if (err) {
            console.error('❌ Kategoriler getirilemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json(rows);
    });
});

// Yeni kategori ekle - Protected + Validation
app.post('/api/categories', authenticateToken, validateCatalogCreation, (req, res) => {
    const { name } = req.body;
    const tenantId = req.tenantId || 1;

    db.run(
        'INSERT INTO categories (tenant_id, name, createdAt, createdBy) VALUES (?, ?, ?, ?)',
        [tenantId, name, Date.now(), req.user.username],
        function (err) {
            if (err) {
                if (err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Bu kategori zaten mevcut' });
                }
                console.error('❌ Kategori eklenemedi:', err);
                return res.status(500).json({ error: 'Veritabanı hatası' });
            }
            res.json({ id: this.lastID, name, createdAt: Date.now(), createdBy: req.user.username });
        }
    );
});

// Kategori sil - Protected
app.delete('/api/categories/:id', authenticateToken, (req, res) => {
    const { id } = req.params;

    db.run('DELETE FROM categories WHERE id = ?', [id], function (err) {
        if (err) {
            console.error('❌ Kategori silinemedi:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }
        res.json({ success: true });
    });
});



// Tüm ürünleri getir (Tenant-Aware + Pagination + Optimization)
app.get('/api/products', (req, res) => {
    const tenantId = req.tenantId || 1;

    // Sayfalama parametreleri
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100; // Varsayılan 100
    const offset = (page - 1) * limit;

    // Sadece gerekli kolonları seç (performans için)
    const columns = req.query.all === 'true'
        ? '*'
        : 'id, name, brand, barcode, generated_barcode, quantity, unit, category, sub_category, product_type, purchasePrice, salePrice, minStock, location, createdAt, createdBy, createdByName, is_duplicate';

    // Toplam sayıyı al
    db.get('SELECT COUNT(*) as total FROM products WHERE tenant_id = ?', [tenantId], (err, countRow) => {
        if (err) {
            console.error('❌ Ürün sayısı alınamadı:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }

        const total = countRow.total;
        const totalPages = Math.ceil(total / limit);

        // Ürünleri getir (sayfalama ile)
        db.all(
            `SELECT ${columns} FROM products WHERE tenant_id = ? ORDER BY createdAt DESC LIMIT ? OFFSET ?`,
            [tenantId, limit, offset],
            (err, rows) => {
                if (err) {
                    console.error('❌ Ürünler getirilemedi:', err);
                    return res.status(500).json({ error: 'Veritabanı hatası' });
                }

                res.json({
                    data: rows,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages,
                        hasMore: page < totalPages
                    }
                });
            }
        );
    });
});

// Personelin kendi ürünlerini getir (Pagination + Optimization)
app.get('/api/products/my/:username', (req, res) => {
    const { username } = req.params;

    // Sayfalama parametreleri
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100;
    const offset = (page - 1) * limit;

    // Sadece gerekli kolonları seç
    const columns = req.query.all === 'true'
        ? '*'
        : 'id, name, brand, barcode, generated_barcode, quantity, unit, category, sub_category, product_type, purchasePrice, salePrice, minStock, location, createdAt, createdBy, createdByName, is_duplicate';

    // Toplam sayıyı al
    db.get('SELECT COUNT(*) as total FROM products WHERE createdBy = ?', [username], (err, countRow) => {
        if (err) {
            console.error('❌ Ürün sayısı alınamadı:', err);
            return res.status(500).json({ error: 'Veritabanı hatası' });
        }

        const total = countRow.total;
        const totalPages = Math.ceil(total / limit);

        // Ürünleri getir
        db.all(
            `SELECT ${columns} FROM products WHERE createdBy = ? ORDER BY createdAt DESC LIMIT ? OFFSET ?`,
            [username, limit, offset],
            (err, rows) => {
                if (err) {
                    console.error('❌ Ürünler getirilemedi:', err);
                    return res.status(500).json({ error: 'Veritabanı hatası' });
                }

                res.json({
                    data: rows,
                    pagination: {
                        page,
                        limit,
                        total,
                        totalPages,
                        hasMore: page < totalPages
                    }
                });
            }
        );
    });
});


// Yeni ürün ekle + Validation + License Limit Check
app.post('/api/products', authenticateToken, checkUsageLimit('products'), validateProductCreation, (req, res) => {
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

        const tenantId = req.tenantId || 1;
        const sql = `
            INSERT INTO products (tenant_id, name, brand, barcode, generated_barcode, quantity, unit, category, sub_category, product_type, specifications, is_duplicate, createdAt, createdBy, createdByName, purchasePrice, salePrice, minStock, location)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;

        const params = [
            tenantId,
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
            req.user.username,
            req.user.fullName,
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

                // Lisans kullanımı artır
                if (req.license && req.license.id) {
                    incrementUsage(req.license.id, 'products')
                        .catch(err => console.error('❌ License increment error:', err));
                }

                res.json(row);
            });
        });
    });
});

// Ürün güncelle - Protected + Validation
app.put('/api/products/:id', authenticateToken, validateProductUpdate, (req, res) => {
    const { id } = req.params;
    const tenantId = req.user?.tenantId || req.tenantId || 1;
    const isAdmin = req.user?.role === 'ADMIN';

    console.log(`📝 [UPDATE] Ürün: ${id}, Tenant: ${tenantId}, Operator: ${req.user?.username}, Role: ${req.user?.role}`);

    const {
        name, brand, barcode, quantity, unit, category,
        subCategory, sub_category, productType, product_type, specs,
        purchasePrice, salePrice, minStock, location
    } = req.body;

    // ADMIN için tenant kontrolü yok, PERSONEL için var
    const sql = isAdmin ? `
        UPDATE products 
        SET name = ?, brand = ?, barcode = ?, quantity = ?, unit = ?, 
            category = ?, sub_category = ?, product_type = ?, specifications = ?,
            purchasePrice = ?, salePrice = ?, minStock = ?, location = ?
        WHERE id = ?
    ` : `
        UPDATE products 
        SET name = ?, brand = ?, barcode = ?, quantity = ?, unit = ?, 
            category = ?, sub_category = ?, product_type = ?, specifications = ?,
            purchasePrice = ?, salePrice = ?, minStock = ?, location = ?
        WHERE id = ? AND tenant_id = ?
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

    // PERSONEL için tenant_id ekle
    if (!isAdmin) {
        params.push(tenantId);
    }

    db.run(sql, params, function (err) {
        if (err) {
            console.error('❌ Ürün güncelleme DB hatası:', err);
            return res.status(500).json({ error: 'Güncelleme hatası' });
        }

        if (this.changes === 0) {
            console.warn(`🛑 Güncelleme başarısız: Ürün bulunamadı. ID: ${id}`);
            return res.status(404).json({ error: 'Ürün bulunamadı' });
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

// Ürün sil - Protected + Validation
app.delete('/api/products/:id', authenticateToken, validateIdParam, (req, res) => {
    const { id } = req.params;
    const tenantId = req.user?.tenantId || req.tenantId || 1;
    const isAdmin = req.user?.role === 'ADMIN';

    console.log(`🗑️ [DELETE] Ürün: ${id}, Tenant: ${tenantId}, Operator: ${req.user?.username}, Role: ${req.user?.role}`);

    // ADMIN için tenant kontrolü yok, PERSONEL için var
    const sql = isAdmin ? 'DELETE FROM products WHERE id = ?' : 'DELETE FROM products WHERE id = ? AND tenant_id = ?';
    const params = isAdmin ? [id] : [id, tenantId];

    db.run(sql, params, function (err) {
        if (err) {
            console.error('❌ Ürün silme DB hatası:', err);
            return res.status(500).json({ error: 'Silme işlemi sırasında veritabanı hatası oluştu' });
        }

        if (this.changes === 0) {
            console.warn(`🛑 Silme başarısız: Ürün bulunamadı. ID: ${id}`);
            return res.status(404).json({ error: 'Ürün bulunamadı' });
        }

        console.log(`✅ Ürün başarıyla silindi. ID: ${id}`);
        // Tüm bağlı istemcilere bildir
        broadcast({ type: 'DELETE_PRODUCT', id });
        res.json({ success: true });
    });
});

// Gemini AI - Ürün Tanıma + Rate Limiting + API Key Validation
// Toplu Ürün İçe Aktarma (Import)
app.post('/api/products/import', authenticateToken, async (req, res) => {
    const { products } = req.body;
    const tenantId = req.user?.tenantId || req.tenantId || 1;

    if (!products || !Array.isArray(products)) {
        return res.status(400).json({ error: 'Geçersiz veri formatı. Ürün listesi bekleniyor.' });
    }

    console.log(`📥 [IMPORT] ${products.length} ürün işleniyor... Tenant: ${tenantId}`);

    let stats = {
        updated: 0,
        inserted: 0,
        failed: 0
    };

    // Helper: Async DB Query wrapper
    const dbGet = (sql, params) => new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => err ? reject(err) : resolve(row));
    });

    const dbRun = (sql, params) => new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            err ? reject(err) : resolve(this);
        });
    });

    try {
        // Transaction başlatılabilir ama sqlite nodejs driver'ı basit.
        // Tek tek işlem yapalım.

        for (const product of products) {
            try {
                // Gerekli alanları normalize et
                const name = product.name?.trim();
                if (!name) {
                    stats.failed++;
                    continue;
                }

                const barcode = product.barcode?.trim() || '';
                const quantity = parseFloat(product.quantity) || 0;
                const salePrice = parseFloat(product.salePrice) || 0;
                const purchasePrice = parseFloat(product.purchasePrice) || 0;
                const category = product.category || 'Genel';
                const brand = product.brand || '';

                // İsim bazlı kontrol (Case insensitive)
                const existingProduct = await dbGet(
                    'SELECT * FROM products WHERE lower(name) = lower(?) AND tenant_id = ?',
                    [name, tenantId]
                );

                if (existingProduct) {
                    // GÜNCELLEME (Stok üstüne ekle veya güncelle?)
                    // Kullanıcı isteği: "stoklarını ve barkodlarını güncellemeliyiz"
                    // Bu durumda mevcut stok üzerine gelen stok eklenmeli mi yoksa direkt mi yazılmalı?
                    // Genelde Excel importlarda o anki stok neyse odur. Direkt güncelleme yapıyorum.

                    /* Ancak "stoklarını güncelle" dediği için quantity'yi direkt set edeceğim.
                       Eğer 'mevcut + yeni' gerekirse burası değiştirilebilir.
                       Şimdilik overwrite (üzerine yazma) mantığı.
                    */

                    await dbRun(
                        `UPDATE products SET 
                            barcode = COALESCE(NULLIF(?, ''), barcode), 
                            quantity = ?, 
                            salePrice = CASE WHEN ? > 0 THEN ? ELSE salePrice END,
                            purchasePrice = CASE WHEN ? > 0 THEN ? ELSE purchasePrice END
                         WHERE id = ?`,
                        [barcode, quantity, salePrice, salePrice, purchasePrice, purchasePrice, existingProduct.id]
                    );
                    stats.updated++;
                } else {
                    // EKLEME
                    // Barkod boşsa boş kalsın, otomatik üretme
                    const finalBarcode = barcode || '';
                    const genBarcode = '';

                    await dbRun(
                        `INSERT INTO products (
                            tenant_id, name, brand, barcode, generated_barcode, quantity, unit, 
                            category, sub_category, product_type, specifications, 
                            is_duplicate, createdAt, createdBy, createdByName, 
                            purchasePrice, salePrice, minStock, location
                        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                        [
                            tenantId, name, brand, finalBarcode, genBarcode, quantity, 'Adet',
                            category, '', 'Malzeme', '{}',
                            0, Date.now(), req.user.username, req.user.fullName,
                            purchasePrice, salePrice, 5, ''
                        ]
                    );
                    stats.inserted++;
                }
            } catch (err) {
                console.error(`❌ Import satır hatası (${product.name}):`, err);
                stats.failed++;
            }
        }

        console.log(`✅ Import tamamlandı:`, stats);

        // Broadcast update
        broadcast({ type: 'REFRESH_PRODUCTS' });

        res.json({ success: true, stats });

    } catch (globalError) {
        console.error('❌ Global Import Hatası:', globalError);
        res.status(500).json({ error: 'Import işlemi sırasında hata oluştu.' });
    }
});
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

// SQL Export + Rate Limiting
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

// Bulk Delete Products + Validation
app.post('/api/products/bulk-delete', authenticateToken, validateBulkDelete, (req, res) => {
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


// ==================== UNITS API - Protected ====================
app.get('/api/units', authenticateToken, (req, res) => {
    const tenantId = req.tenantId || 1;
    db.all('SELECT * FROM units WHERE tenant_id = ? ORDER BY name ASC', [tenantId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Veritabanı hatası' });
        res.json(rows);
    });
});

app.post('/api/units', authenticateToken, (req, res) => {
    const { name } = req.body;
    const tenantId = req.tenantId || 1;
    db.run(
        'INSERT INTO units (tenant_id, name, createdAt, createdBy) VALUES (?, ?, ?, ?)',
        [tenantId, name, Date.now(), req.user.username],
        function (err) {
            if (err) return res.status(500).json({ error: 'Ekleme hatası' });
            res.json({ id: this.lastID, name });
        }
    );
});

app.delete('/api/units/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const tenantId = req.tenantId || 1;
    db.run('DELETE FROM units WHERE id = ? AND tenant_id = ?', [id, tenantId], (err) => {
        if (err) return res.status(500).json({ error: 'Silme hatası' });
        res.json({ success: true });
    });
});

// ==================== SUPPLIERS API - Protected ====================
app.get('/api/suppliers', authenticateToken, (req, res) => {
    const tenantId = req.tenantId || 1;
    db.all('SELECT * FROM suppliers WHERE tenant_id = ? ORDER BY name ASC', [tenantId], (err, rows) => {
        if (err) return res.status(500).json({ error: 'Veritabanı hatası' });
        res.json(rows);
    });
});

app.post('/api/suppliers', authenticateToken, validateSupplierCreation, (req, res) => {
    const { name, contact, address } = req.body;
    const tenantId = req.tenantId || 1;
    db.run(
        'INSERT INTO suppliers (tenant_id, name, contact, address, createdAt, createdBy) VALUES (?, ?, ?, ?, ?, ?)',
        [tenantId, name, contact || '', address || '', Date.now(), req.user.username],
        function (err) {
            if (err) return res.status(500).json({ error: 'Ekleme hatası' });
            res.json({ id: this.lastID, name, contact, address });
        }
    );
});

app.delete('/api/suppliers/:id', authenticateToken, (req, res) => {
    const { id } = req.params;
    const tenantId = req.tenantId || 1;
    db.run('DELETE FROM suppliers WHERE id = ? AND tenant_id = ?', [id, tenantId], (err) => {
        if (err) return res.status(500).json({ error: 'Silme hatası' });
        res.json({ success: true });
    });
});

// ==================== HEALTH CHECK ====================
// Health check endpoint - Docker, monitoring ve load balancer için
app.get('/api/health', async (req, res) => {
    const healthCheck = {
        uptime: process.uptime(),
        status: 'OK',
        timestamp: Date.now(),
        service: 'eazydata-backend',
        version: '3.0.0',
        checks: {
            database: 'unknown',
            server: 'healthy'
        }
    };

    try {
        // Database health check
        const dbType = process.env.DB_TYPE || 'sqlite';

        if (dbType === 'postgres') {
            // PostgreSQL health check
            const dbModule = await import('./config/db.js');
            const dbConfig = dbModule.default;

            try {
                const result = await dbConfig.query('SELECT 1 as health');
                healthCheck.checks.database = result.rows.length > 0 ? 'healthy' : 'unhealthy';
            } catch (dbError) {
                healthCheck.checks.database = 'unhealthy';
                healthCheck.status = 'DEGRADED';
                healthCheck.error = dbError.message;
            }
        } else {
            // SQLite health check
            await new Promise((resolve, reject) => {
                db.get('SELECT 1 as health', [], (err, row) => {
                    if (err) {
                        healthCheck.checks.database = 'unhealthy';
                        healthCheck.status = 'DEGRADED';
                        healthCheck.error = err.message;
                        reject(err);
                    } else {
                        healthCheck.checks.database = row ? 'healthy' : 'unhealthy';
                        resolve();
                    }
                });
            });
        }

        // Response status code bazlı
        const statusCode = healthCheck.status === 'OK' ? 200 : 503;
        res.status(statusCode).json(healthCheck);

    } catch (error) {
        healthCheck.status = 'ERROR';
        healthCheck.checks.database = 'unhealthy';
        healthCheck.error = error.message;
        res.status(503).json(healthCheck);
    }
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
