# Database Migrations

Bu klasör EazyData projesinin database migration dosyalarını içerir.

## Dosyalar

### `init.sql`

PostgreSQL için initial schema. Docker container başlatıldığında otomatik çalışır.

**İçerik:**

- ✅ Tablo tanımları (users, products, brands, categories, units, suppliers)
- ✅ Index'ler (performance optimization)
- ✅ Foreign key constraints
- ✅ Check constraints (data validation)
- ✅ Triggers (auto-update timestamps)
- ✅ Views (low_stock_products, product_stats)
- ✅ Default data (admin user, units)

## PostgreSQL Kullanımı

### Docker ile Başlatma

```bash
# PostgreSQL container'ı başlat
docker-compose up -d postgres

# Logları kontrol et
docker-compose logs postgres

# Bağlantıyı test et
docker-compose exec postgres psql -U eazydata -d eazydata -c "SELECT COUNT(*) FROM users;"
```

### pgAdmin ile Yönetim

```bash
# pgAdmin'i başlat (opsiyonel)
docker-compose --profile tools up -d pgadmin

# Tarayıcıda aç: http://localhost:5050
# Email: admin@eazydata.local
# Password: admin
```

### Manuel Migration Çalıştırma

```bash
# SQL dosyasını container'a kopyala
docker cp backend/migrations/init.sql eazydata-postgres:/tmp/

# SQL'i çalıştır
docker-compose exec postgres psql -U eazydata -d eazydata -f /tmp/init.sql
```

## SQLite'dan PostgreSQL'e Geçiş

`.env` dosyasında `DB_TYPE` değişkenini değiştirin:

```bash
# Development (SQLite)
DB_TYPE=sqlite

# Production (PostgreSQL)
DB_TYPE=postgres
```

## Migration İşlemleri

### Yeni Migration Oluşturma

```bash
# Migrations klasöründe yeni bir .sql dosyası oluştur
# Örnek: 001_add_audit_log.sql

# Format:
# <migration_number>_<description>.sql
```

### Migration Çalıştırma

```bash
# Docker container'da çalıştır
docker-compose exec postgres psql -U eazydata -d eazydata -f /docker-entrypoint-initdb.d/<migration_file>.sql
```

## Yedekleme ve Geri Yükleme

### PostgreSQL Yedekleme

```bash
# Database dump al
docker-compose exec postgres pg_dump -U eazydata eazydata > backup.sql

# Veya pg_dumpall ile tüm database'leri
docker-compose exec postgres pg_dumpall -U eazydata > full_backup.sql
```

### Geri Yükleme

```bash
# Backup'ı geri yükle
docker-compose exec -T postgres psql -U eazydata eazydata < backup.sql
```

## Schema Değişiklikleri

Mevcut tablolarda değişiklik yaparken:

1. **Migration dosyası oluştur**
2. **ALTER TABLE** komutlarını kullan
3. **Rollback script'i hazırla**
4. **Test ortamında dene**
5. **Production'a uygula**

Örnek:

```sql
-- 001_add_email_to_users.sql
ALTER TABLE users ADD COLUMN email VARCHAR(100);
CREATE INDEX idx_users_email ON users(email);

-- Rollback için
-- ALTER TABLE users DROP COLUMN email;
```

## İndex Yönetimi

### Mevcut İndexleri Görüntüleme

```sql
SELECT
    tablename,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname = 'public'
ORDER BY tablename, indexname;
```

### İndex İstatistikleri

```sql
SELECT
    schemaname,
    tablename,
    indexname,
    idx_scan as index_scans,
    idx_tup_read as tuples_read,
    idx_tup_fetch as tuples_fetched
FROM pg_stat_user_indexes
ORDER BY idx_scan DESC;
```

## Performance Monitoring

### Yavaş Sorguları Bulma

```sql
SELECT
    query,
    calls,
    total_time,
    mean_time,
    max_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;
```

### Tablo Boyutları

```sql
SELECT
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) as size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

## Troubleshooting

### Bağlantı Sorunları

```bash
# Container çalışıyor mu?
docker-compose ps

# Logları kontrol et
docker-compose logs postgres

# Container'a gir
docker-compose exec postgres bash

# PostgreSQL'e bağlan
psql -U eazydata -d eazydata
```

### Reset Database

```bash
# Tüm verileri sil ve yeniden oluştur
docker-compose down -v
docker-compose up -d postgres
```

## Best Practices

1. ✅ Her migration için timestamp ekle
2. ✅ Rollback script'i hazırla
3. ✅ Test ortamında dene
4. ✅ Backup al
5. ✅ Transaction kullan
6. ✅ Index'leri optimize et
7. ✅ Foreign key constraints ekle
8. ✅ Check constraints ile validasyon

## Notlar

- PostgreSQL 16 Alpine kullanılıyor (hafif ve hızlı)
- Connection pooling aktif (min: 2, max: 10)
- Health check her 10 saniyede bir çalışıyor
- Data persistence için volume kullanılıyor
- pgAdmin opsiyonel (--profile tools ile aktif)
