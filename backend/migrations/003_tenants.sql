-- ====================================
-- Multi-Tenant Architecture Schema
-- ====================================
-- Version: 1.0
-- Date: 2024-12-27
-- Description: Çoklu mağaza sistemi tabloları
-- ====================================

-- ====================================
-- Tenants Table
-- ====================================
CREATE TABLE IF NOT EXISTS tenants (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED', 'TRIAL')),
    
    -- Mağaza Ayarları (JSON)
    settings JSONB DEFAULT '{
        "theme": "dark",
        "currency": "TRY",
        "timezone": "Europe/Istanbul",
        "logo_url": null,
        "language": "tr"
    }'::jsonb,
    
    -- Metadata
    created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
    updated_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
    deleted_at BIGINT
);

-- Index for slug
CREATE INDEX IF NOT EXISTS idx_tenants_slug ON tenants(slug);

-- ====================================
-- Add tenant_id to Existing Tables
-- ====================================

-- 1. Users Table Update
ALTER TABLE users ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES tenants(id);
-- Mevcut kullanıcıları tek bir tenant'a bağlamak gerekirse (birinci tenant ID'si 1 ise):
-- UPDATE users SET tenant_id = 1 WHERE tenant_id IS NULL;

-- 2. Products Table Update
ALTER TABLE products ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES tenants(id);

-- 3. Brands Table Update (Unique constraint per tenant)
ALTER TABLE brands ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES tenants(id);
ALTER TABLE brands DROP CONSTRAINT IF EXISTS brands_name_key; -- Eski unique constraint'i kaldır
-- ALTER TABLE brands ADD CONSTRAINT brands_tenant_name_unique UNIQUE(tenant_id, name);

-- 4. Categories Table Update
ALTER TABLE categories ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES tenants(id);
ALTER TABLE categories DROP CONSTRAINT IF EXISTS categories_name_key;

-- 5. Licenses Table Update
ALTER TABLE licenses ADD COLUMN IF NOT EXISTS tenant_id INTEGER REFERENCES tenants(id);

-- ====================================
-- Default Data (Mağaza 1)
-- ====================================
INSERT INTO tenants (name, slug, status)
VALUES ('EazyData Demo Mağaza', 'demo', 'ACTIVE')
ON CONFLICT (slug) DO NOTHING;

-- ====================================
-- Comments
-- ====================================
COMMENT ON TABLE tenants IS 'Mağazalar ve müşteriler tablosu';
COMMENT ON COLUMN tenants.slug IS 'Mağaza için özel URL uzantısı';
