# 🚀 EazyData v3.0

Modern, güvenli ve ölçeklenebilir envanter yönetim sistemi.

[![Version](https://img.shields.io/badge/version-3.0.0-blue.svg)](https://github.com/yourusername/eazydata)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue.svg)](https://www.postgresql.org)

## ✨ Özellikler

### 🔒 Güvenlik

- ✅ **Bcrypt** ile şifre hashleme
- ✅ **JWT** authentication + refresh tokens
- ✅ **Input validation** (express-validator)
- ✅ **Rate limiting** (brute force koruması)
- ✅ **Helmet.js** ile HTTP security headers
- ✅ **CORS** whitelist politikası
- ✅ **API key** validation

### 🗄️ Database

- ✅ **PostgreSQL** (production)
- ✅ **SQLite** (development)
- ✅ **Docker Compose** ile kolay setup
- ✅ **Migration scripts** (SQLite → PostgreSQL)
- ✅ **Connection pooling**
- ✅ **Health check** endpoint

### 📊 Monitoring & Logging

- ✅ **Winston** logger (daily rotation)
- ✅ **Morgan** HTTP request logging
- ✅ **Error handling** (custom error classes)
- ✅ **Security event** logging
- ✅ **Performance** tracking

### 🎨 Frontend

- ✅ **React** + **Vite**
- ✅ **Responsive** design
- ✅ **Dark theme**
- ✅ **Real-time** updates (WebSocket)
- ✅ **AI-powered** product recognition (Google Gemini)
- ✅ **Barcode** scanning

## 🚦 Hızlı Başlangıç

### Gereksinimler

- **Node.js** 18.0.0 veya üzeri
- **npm** 9.0.0 veya üzeri
- **Docker** (PostgreSQL için - opsiyonel)

### Kurulum

```bash
# Repository'yi klonla
git clone https://github.com/yourusername/eazydata.git
cd eazydata

# Dependencies yükle
npm install
cd backend && npm install && cd ..

# Environment variables
cp .env.example .env
# .env dosyasını düzenle (API keys, database config, vb.)

# Development mode - SQLite
npm start

# Production mode - PostgreSQL
docker-compose up -d postgres
npm run start:prod
```

### İlk Kullanıcı

Varsayılan admin hesabı:

- **Kullanıcı adı:** admin
- **Şifre:** admin123

⚠️ **ÖNEMLİ:** İlk girişte şifreyi değiştirin!

## 📖 Kullanım

### Development

```bash
# Frontend + Backend (concurrent)
npm start

# Sadece Backend
cd backend && npm start

# Sadece Frontend
npm run dev
```

### Production

```bash
# PostgreSQL başlat
docker-compose up -d postgres

# Database migration çalıştır
cd backend
node scripts/migrate-data.js

# Production build
npm run build

# Production server
npm run start:prod
```

## 🗄️ Database

### SQLite (Development)

Varsayılan olarak `backend/inventory.db` kullanılır.

### PostgreSQL (Production)

```bash
# PostgreSQL container başlat
docker-compose up -d postgres

# pgAdmin (database yönetimi - opsiyonel)
docker-compose --profile tools up -d pgadmin
# URL: http://localhost:5050
# Email: admin@eazydata.local
# Password: admin

# Migration çalıştır
cd backend
node scripts/migrate-data.js

# .env dosyasında DB_TYPE değiştir
DB_TYPE=postgres
```

## 🔐 Güvenlik

### Environment Variables

```bash
# .env dosyasını oluştur
cp .env.example .env

# Kritik ayarlar:
NODE_ENV=production
JWT_SECRET=your_strong_secret_min_32_chars
POSTGRES_PASSWORD=your_strong_password_min_12_chars
GEMINI_API_KEY=your_api_key
```

### Production Checklist

- [ ] `NODE_ENV=production` olarak ayarlandı
- [ ] JWT_SECRET güçlü ve benzersiz
- [ ] Database şifresi güçlü
- [ ] ALLOWED_ORIGINS production domain'leri içeriyor
- [ ] .env dosyası .gitignore'da
- [ ] SSL/HTTPS aktif
- [ ] Firewall yapılandırıldı
- [ ] Backup stratejisi hazır
- [ ] Monitoring aktif

## 📝 API Dokümantasyonu

### Authentication

```bash
# Login
POST /api/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}

# Response
{
  "success": true,
  "user": { ... },
  "accessToken": "jwt_token",
  "refreshToken": "refresh_token",
  "expiresIn": "7d"
}
```

### Products

```bash
# Get all products
GET /api/products
Authorization: Bearer {accessToken}

# Create product
POST /api/products
Content-Type: application/json
Authorization: Bearer {accessToken}

{
  "name": "Ürün Adı",
  "brand": "Marka",
  "quantity": 100,
  "unit": "Adet",
  ...
}
```

Detaylı API dokümantasyonu için: [API_DOCS.md](backend/docs/API_DOCS.md)

## 🧪 Testing

```bash
# Unit tests
npm test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Coverage
npm run test:coverage
```

## 📊 Monitoring

### Logs

```bash
# Log dosyaları
backend/logs/
├── eazydata-2024-12-27.log      # Combined logs
├── error-2024-12-27.log         # Error logs
├── security-2024-12-27.log      # Security events
├── exceptions-2024-12-27.log    # Exceptions
└── rejections-2024-12-27.log    # Promise rejections
```

### Health Check

```bash
GET /health

# Response
{
  "status": "ok",
  "uptime": 12345,
  "database": "healthy",
  "timestamp": "2024-12-27T00:38:00Z"
}
```

## 🛠️ Teknolojiler

### Backend

- Node.js
- Express.js
- PostgreSQL / SQLite
- JWT (jsonwebtoken)
- Bcrypt
- Winston
- Helmet
- express-validator
- express-rate-limit

### Frontend

- React 18
- Vite
- WebSocket
- Google Gemini AI

### DevOps

- Docker
- Docker Compose
- GitHub Actions (CI/CD)

## 📁 Proje Yapısı

```
eazydata/
├── backend/
│   ├── config/          # Configuration files
│   ├── middleware/      # Express middleware
│   ├── validators/      # Input validation
│   ├── utils/          # Utilities (logger, etc.)
│   ├── scripts/        # Migration & utility scripts
│   ├── migrations/     # Database migrations
│   ├── docs/           # Backend documentation
│   ├── logs/           # Log files (gitignored)
│   └── server.js       # Main server file
├── src/                # Frontend source
├── public/             # Static files
├── docker-compose.yml  # Docker configuration
└── package.json        # Dependencies
```

## 🤝 Katkıda Bulunma

1. Fork yapın
2. Feature branch oluşturun (`git checkout -b feature/amazing-feature`)
3. Commit yapın (`git commit -m 'feat: Add amazing feature'`)
4. Push yapın (`git push origin feature/amazing-feature`)
5. Pull Request açın

## 📄 Lisans

Bu proje MIT lisansı altında lisanslanmıştır. Detaylar için [LICENSE](LICENSE) dosyasına bakın.

## 👥 Ekip

- **Geliştirici:** [Your Name]
- **Email:** your.email@example.com
- **GitHub:** [@yourusername](https://github.com/yourusername)

## 🙏 Teşekkürler

- [React](https://reactjs.org/)
- [Express](https://expressjs.com/)
- [PostgreSQL](https://www.postgresql.org/)
- [Winston](https://github.com/winstonjs/winston)
- [Google Gemini AI](https://ai.google.dev/)

## 📞 Destek

Bir sorunuz veya sorununuz mu var?

- 📧 Email: support@eazydata.com
- 🐛 Issues: [GitHub Issues](https://github.com/yourusername/eazydata/issues)
- 💬 Discussions: [GitHub Discussions](https://github.com/yourusername/eazydata/discussions)

---

**EazyData v3.0** - Modern Envanter Yönetimi 🚀

Made with ❤️ in Turkey 🇹🇷
