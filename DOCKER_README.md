# 🐋 Docker Quick Start Guide

## 🚀 Hızlı Başlangıç

### Development (Yerel Geliştirme)

```bash
# 1. Database başlat (PostgreSQL)
docker-compose up -d

# 2. Backend ve Frontend'i çalıştır
npm start
```

### Production (Tam Container Deployment)

```bash
# 1. Environment dosyasını hazırla
cp .env.production.example .env.production

# 2. .env.production'ı düzenle (şifreler, API keys)
# Güçlü secret oluştur:
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# 3. Container'ları build et ve başlat
docker-compose -f docker-compose.prod.yml up -d --build

# 4. Log'ları izle
docker-compose -f docker-compose.prod.yml logs -f
```

## 📋 Oluşturulan Dosyalar

### Docker Files

- ✅ `Dockerfile` - Frontend (Vite + Nginx)
- ✅ `backend/Dockerfile` - Backend (Node.js)
- ✅ `.dockerignore` - Build optimization
- ✅ `docker-compose.prod.yml` - Production deployment
- ✅ `nginx.conf` - Reverse proxy configuration

### Environment & Docs

- ✅ `.env.production.example` - Production template
- ✅ `DOCKER_DEPLOYMENT.md` - Detaylı deployment guide

### Endpoints

- ✅ `GET /api/health` - Health check endpoint
  - Database connectivity
  - Service status
  - Uptime tracking

## 🔍 Kontrol Komutları

```bash
# Health check
curl http://localhost/api/health
curl http://localhost:3000/api/health  # Direct backend

# Servis durumu
docker-compose -f docker-compose.prod.yml ps

# Container içine gir
docker-compose -f docker-compose.prod.yml exec backend sh
docker-compose -f docker-compose.prod.yml exec frontend sh

# Database'e bağlan
docker-compose -f docker-compose.prod.yml exec postgres psql -U eazydata_prod -d eazydata_production
```

## 🛑 Durdurma

```bash
# Development
docker-compose down

# Production
docker-compose -f docker-compose.prod.yml down

# Volume'ları da sil (DİKKAT: Veri kaybı!)
docker-compose -f docker-compose.prod.yml down -v
```

## 📊 Özellikler

### Security

- ✅ Non-root user containers
- ✅ Alpine Linux (minimal attack surface)
- ✅ Health checks
- ✅ Security headers (Nginx)
- ✅ Multi-stage builds

### Performance

- ✅ Gzip compression
- ✅ Static file caching
- ✅ Connection pooling (PostgreSQL)
- ✅ Log rotation

### Monitoring

- ✅ Health check endpoints
- ✅ Container health checks
- ✅ Service dependencies
- ✅ Structured logging

## 📚 Detaylı Dokümantasyon

Daha fazla bilgi için `DOCKER_DEPLOYMENT.md` dosyasına bakın:

- Troubleshooting
- Backup/Restore
- Production checklist
- SSL/TLS setup
- Monitoring

## ⚠️ Production Checklist

- [ ] `.env.production` dosyasını oluştur ve doldur
- [ ] Güçlü şifreler ve JWT secret'lar oluştur
- [ ] CORS_ORIGIN'i production domain'e ayarla
- [ ] SSL/TLS sertifikası kur
- [ ] Firewall kuralları ayarla
- [ ] Database backup stratejisi oluştur
- [ ] Monitoring kurulumu yap

## 🎯 Sonraki Adımlar

**Phase 1 Tamamlandı!** ✅

Sıradaki: **Phase 2 - Ticari Özellikler**

- Lisanslama Sistemi
- Multi-Tenant Architecture
- Ödeme Entegrasyonu (Stripe)
- Email Notifications
- Advanced Reporting

---

**Son Güncelleme:** 27 Aralık 2024  
**Versiyon:** 3.0  
**Phase:** 1 (Tamamlandı ✅)
