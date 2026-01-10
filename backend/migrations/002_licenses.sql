-- ====================================
-- License Management Schema
-- ====================================
-- Version: 1.0
-- Date: 2024-12-27
-- Description: Lisanslama sistemi tabloları
-- ====================================

-- ====================================
-- Licenses Table (Ana Lisans Tablosu)
-- ====================================
CREATE TABLE IF NOT EXISTS licenses (
    id SERIAL PRIMARY KEY,
    
    -- License Key (UUID format: XXXX-XXXX-XXXX-XXXX)
    key VARCHAR(19) UNIQUE NOT NULL,
    
    -- Plan Information
    plan VARCHAR(20) NOT NULL CHECK (plan IN ('FREE', 'BASIC', 'PRO', 'ENTERPRISE')),
    is_trial BOOLEAN DEFAULT FALSE,
    
    -- Customer Information
    customer_email VARCHAR(255),
    customer_name VARCHAR(255),
    company_name VARCHAR(255),
    
    -- License Features (JSON array)
    features JSONB DEFAULT '[]'::jsonb,
    
    -- Usage Limits (JSON object)
    limits JSONB DEFAULT '{}'::jsonb,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Dates
    issued_at BIGINT NOT NULL,
    expires_at BIGINT,
    activated_at BIGINT,
    deactivated_at BIGINT,
    
    -- Metadata
    notes TEXT,
    created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
    updated_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
    created_by VARCHAR(100),
    
    -- Soft delete
    deleted_at BIGINT
);

-- ====================================
-- License Usage Tracking Table
-- ====================================
CREATE TABLE IF NOT EXISTS license_usage (
    id SERIAL PRIMARY KEY,
    license_id INTEGER NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
    
    -- Usage Type (products, users, exports, api_calls, storage)
    usage_type VARCHAR(50) NOT NULL,
    
    -- Current usage count/size
    current_value INTEGER NOT NULL DEFAULT 0,
    
    -- Period (monthly reset için)
    period_start BIGINT NOT NULL,
    period_end BIGINT NOT NULL,
    
    -- Timestamps
    created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
    updated_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000,
    
    -- Composite unique: bir license_id için bir period'ta bir usage_type
    UNIQUE(license_id, usage_type, period_start)
);

-- ====================================
-- License History Table (Audit Log)
-- ====================================
CREATE TABLE IF NOT EXISTS license_history (
    id SERIAL PRIMARY KEY,
    license_id INTEGER NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
    
    -- Action (created, activated, deactivated, expired, renewed, upgraded, downgraded)
    action VARCHAR(50) NOT NULL,
    
    -- Previous vs New values (JSON)
    previous_value JSONB,
    new_value JSONB,
    
    -- Actor
    performed_by VARCHAR(100),
    
    -- Metadata
    notes TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    
    -- Timestamp
    created_at BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()) * 1000
);

-- ====================================
-- Indexes for Performance
-- ====================================

-- Licenses indexes
CREATE INDEX IF NOT EXISTS idx_licenses_key ON licenses(key);
CREATE INDEX IF NOT EXISTS idx_licenses_plan ON licenses(plan);
CREATE INDEX IF NOT EXISTS idx_licenses_customer_email ON licenses(customer_email);
CREATE INDEX IF NOT EXISTS idx_licenses_is_active ON licenses(is_active);
CREATE INDEX IF NOT EXISTS idx_licenses_expires_at ON licenses(expires_at);
CREATE INDEX IF NOT EXISTS idx_licenses_created_at ON licenses(created_at);

-- License usage indexes
CREATE INDEX IF NOT EXISTS idx_license_usage_license_id ON license_usage(license_id);
CREATE INDEX IF NOT EXISTS idx_license_usage_type ON license_usage(usage_type);
CREATE INDEX IF NOT EXISTS idx_license_usage_period ON license_usage(period_start, period_end);

-- License history indexes
CREATE INDEX IF NOT EXISTS idx_license_history_license_id ON license_history(license_id);
CREATE INDEX IF NOT EXISTS idx_license_history_action ON license_history(action);
CREATE INDEX IF NOT EXISTS idx_license_history_created_at ON license_history(created_at);

-- ====================================
-- Triggers for Updated_at
-- ====================================

-- Auto-update updated_at on licenses
CREATE OR REPLACE FUNCTION update_licenses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = EXTRACT(EPOCH FROM NOW()) * 1000;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_licenses_updated_at
    BEFORE UPDATE ON licenses
    FOR EACH ROW
    EXECUTE FUNCTION update_licenses_updated_at();

-- Auto-update updated_at on license_usage
CREATE OR REPLACE FUNCTION update_license_usage_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = EXTRACT(EPOCH FROM NOW()) * 1000;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_license_usage_updated_at
    BEFORE UPDATE ON license_usage
    FOR EACH ROW
    EXECUTE FUNCTION update_license_usage_updated_at();

-- ====================================
-- Views for Easy Querying
-- ====================================

-- Active licenses with remaining days
CREATE OR REPLACE VIEW v_active_licenses AS
SELECT 
    l.*,
    CASE 
        WHEN l.expires_at IS NULL THEN -1
        WHEN l.expires_at > EXTRACT(EPOCH FROM NOW()) * 1000 THEN 
            CEIL((l.expires_at - EXTRACT(EPOCH FROM NOW()) * 1000) / (24 * 60 * 60 * 1000))
        ELSE 0
    END AS remaining_days,
    CASE 
        WHEN l.expires_at IS NULL THEN 'never_expires'
        WHEN l.expires_at > EXTRACT(EPOCH FROM NOW()) * 1000 THEN 'active'
        ELSE 'expired'
    END AS status
FROM licenses l
WHERE l.is_active = TRUE AND l.deleted_at IS NULL;

-- License usage summary
CREATE OR REPLACE VIEW v_license_usage_summary AS
SELECT 
    l.id AS license_id,
    l.key,
    l.plan,
    lu.usage_type,
    lu.current_value,
    (l.limits->lu.usage_type)::INTEGER AS limit_value,
    CASE 
        WHEN (l.limits->lu.usage_type)::INTEGER = -1 THEN 100.0
        WHEN (l.limits->lu.usage_type)::INTEGER = 0 THEN 0.0
        ELSE (lu.current_value::FLOAT / (l.limits->lu.usage_type)::INTEGER * 100)
    END AS usage_percentage
FROM licenses l
LEFT JOIN license_usage lu ON l.id = lu.license_id
WHERE l.is_active = TRUE AND l.deleted_at IS NULL;

-- ====================================
-- Default Data (Optional)
-- ====================================

-- Örnek FREE plan lisansı (development için)
-- Production'da bu satırları yoruma alın
INSERT INTO licenses (key, plan, is_trial, customer_email, customer_name, features, limits, issued_at, expires_at, is_active, created_by)
VALUES (
    'DEV0-FREE-0000-0001',
    'FREE',
    FALSE,
    'dev@eazydata.local',
    'Development User',
    '["basic_inventory", "barcode_scan"]'::jsonb,
    '{"products": 50, "users": 2, "exports": 5, "apiCalls": 1000, "storage": 100}'::jsonb,
    EXTRACT(EPOCH FROM NOW()) * 1000,
    EXTRACT(EPOCH FROM NOW() + INTERVAL '365 days') * 1000,
    TRUE,
    'system'
)
ON CONFLICT (key) DO NOTHING;

-- ====================================
-- Comments for Documentation
-- ====================================
COMMENT ON TABLE licenses IS 'Ana lisans tablosu - tüm lisans bilgilerini saklar';
COMMENT ON TABLE license_usage IS 'Lisans kullanım takibi - aylık/dönemsel kullanım istatistikleri';
COMMENT ON TABLE license_history IS 'Lisans geçmişi - tüm lisans değişikliklerinin audit logu';

COMMENT ON COLUMN licenses.key IS 'Benzersiz lisans anahtarı (UUID format)';
COMMENT ON COLUMN licenses.plan IS 'Plan tipi: FREE, BASIC, PRO, ENTERPRISE';
COMMENT ON COLUMN licenses.features IS 'Aktif özellikler listesi (JSON array)';
COMMENT ON COLUMN licenses.limits IS 'Kullanım limitleri (JSON object)';
COMMENT ON COLUMN licenses.expires_at IS 'Lisans son kullanma tarihi (NULL = süresiz)';

-- Migration tamamlandı
SELECT 'License management schema created successfully!' AS status;
