-- EazyData PostgreSQL Schema
-- Version: 3.0
-- Created: 27 Aralık 2024

-- ==================== EXTENSIONS ====================

-- UUID support
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==================== TABLES ====================

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'PERSONEL' CHECK (role IN ('ADMIN', 'PERSONEL')),
    full_name VARCHAR(100) NOT NULL,
    created_at BIGINT NOT NULL,
    updated_at BIGINT,
    last_login BIGINT,
    is_active BOOLEAN DEFAULT TRUE,
    CONSTRAINT username_length CHECK (LENGTH(username) >= 3)
);

-- Products Table
CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    brand VARCHAR(100),
    barcode VARCHAR(20),
    generated_barcode VARCHAR(20),
    quantity NUMERIC(10, 2) NOT NULL DEFAULT 0,
    unit VARCHAR(50) NOT NULL,
    category VARCHAR(100),
    sub_category VARCHAR(100),
    product_type VARCHAR(100),
    specifications JSONB,
    purchase_price NUMERIC(10, 2) DEFAULT 0,
    sale_price NUMERIC(10, 2) DEFAULT 0,
    min_stock INTEGER DEFAULT 0,
    location VARCHAR(200),
    is_duplicate BOOLEAN DEFAULT FALSE,
    created_at BIGINT NOT NULL,
    created_by VARCHAR(50) NOT NULL,
    created_by_name VARCHAR(100),
    updated_at BIGINT,
    updated_by VARCHAR(50),
    CONSTRAINT quantity_positive CHECK (quantity >= 0),
    CONSTRAINT prices_positive CHECK (purchase_price >= 0 AND sale_price >= 0),
    CONSTRAINT min_stock_positive CHECK (min_stock >= 0)
);

-- Brands Table
CREATE TABLE IF NOT EXISTS brands (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at BIGINT NOT NULL,
    created_by VARCHAR(50),
    updated_at BIGINT
);

-- Categories Table
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    parent_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    created_at BIGINT NOT NULL,
    created_by VARCHAR(50),
    updated_at BIGINT
);

-- Units Table
CREATE TABLE IF NOT EXISTS units (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    abbreviation VARCHAR(10),
    created_at BIGINT NOT NULL,
    created_by VARCHAR(50)
);

-- Suppliers Table
CREATE TABLE IF NOT EXISTS suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    contact VARCHAR(200),
    address TEXT,
    email VARCHAR(100),
    phone VARCHAR(50),
    created_at BIGINT NOT NULL,
    created_by VARCHAR(50),
    updated_at BIGINT
);

-- ==================== INDEXES ====================

-- Users indexes
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- Products indexes (Performance için kritik)
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode) WHERE barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_generated_barcode ON products(generated_barcode) WHERE generated_barcode IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_created_by ON products(created_by);
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_quantity ON products(quantity);

-- Composite indexes (Çoklu filtreleme için)
CREATE INDEX IF NOT EXISTS idx_products_category_brand ON products(category, brand);
CREATE INDEX IF NOT EXISTS idx_products_search ON products(name, brand, category);

-- Full-text search index (Gelişmiş arama için)
CREATE INDEX IF NOT EXISTS idx_products_name_trgm ON products USING gin(name gin_trgm_ops);

-- Brands indexes
CREATE INDEX IF NOT EXISTS idx_brands_name ON brands(name);

-- Categories indexes
CREATE INDEX IF NOT EXISTS idx_categories_name ON categories(name);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);

-- Suppliers indexes
CREATE INDEX IF NOT EXISTS idx_suppliers_name ON suppliers(name);

-- ==================== DEFAULT DATA ====================

-- Default admin user (password: admin123 - bcrypt hash)
INSERT INTO users (username, password, role, full_name, created_at)
VALUES ('admin', '$2b$10$8K1p/a0dL3.HYnzYZ8K5UOKQy6rQz5Zx9aL0xYH8F9qJ6N5P3L2X.', 'ADMIN', 'Admin User', EXTRACT(EPOCH FROM NOW()) * 1000)
ON CONFLICT (username) DO NOTHING;

-- Default units
INSERT INTO units (name, abbreviation, created_at, created_by) VALUES
    ('Adet', 'Ad', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Kilogram', 'Kg', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Gram', 'g', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Litre', 'L', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Mililitre', 'mL', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Metre', 'm', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Santimetre', 'cm', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Paket', 'Pkt', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Kutu', 'Kt', EXTRACT(EPOCH FROM NOW()) * 1000, 'system'),
    ('Koli', 'Kl', EXTRACT(EPOCH FROM NOW()) * 1000, 'system')
ON CONFLICT (name) DO NOTHING;

-- ==================== TRIGGERS ====================

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = EXTRACT(EPOCH FROM NOW()) * 1000;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to tables
DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_products_updated_at ON products;
CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_brands_updated_at ON brands;
CREATE TRIGGER update_brands_updated_at
    BEFORE UPDATE ON brands
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_categories_updated_at ON categories;
CREATE TRIGGER update_categories_updated_at
    BEFORE UPDATE ON categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_suppliers_updated_at ON suppliers;
CREATE TRIGGER update_suppliers_updated_at
    BEFORE UPDATE ON suppliers
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ==================== VIEWS ====================

-- Low stock products view
CREATE OR REPLACE VIEW low_stock_products AS
SELECT 
    id,
    name,
    brand,
    category,
    quantity,
    min_stock,
    unit,
    (min_stock - quantity) as shortage,
    created_by
FROM products
WHERE quantity <= min_stock AND min_stock > 0
ORDER BY (min_stock - quantity) DESC;

-- Product statistics view
CREATE OR REPLACE VIEW product_stats AS
SELECT
    COUNT(*) as total_products,
    COUNT(DISTINCT category) as total_categories,
    COUNT(DISTINCT brand) as total_brands,
    SUM(quantity) as total_quantity,
    SUM(purchase_price * quantity) as total_purchase_value,
    SUM(sale_price * quantity) as total_sale_value,
    SUM((sale_price - purchase_price) * quantity) as total_profit
FROM products;

-- ==================== COMMENTS ====================

COMMENT ON TABLE users IS 'Kullanıcı tablosu - ADMIN ve PERSONEL rolleri';
COMMENT ON TABLE products IS 'Ürün envanteri tablosu';
COMMENT ON TABLE brands IS 'Marka kataloğu';
COMMENT ON TABLE categories IS 'Kategori kataloğu (hierarchical)';
COMMENT ON TABLE units IS 'Birim tanımları';
COMMENT ON TABLE suppliers IS 'Tedarikçi bilgileri';

-- ==================== GRANTS ====================

-- Grant permissions (production için özelleştirilebilir)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO eazydata;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO eazydata;

-- ==================== COMPLETION ====================

-- Log schema creation
DO $$
BEGIN
    RAISE NOTICE 'EazyData PostgreSQL schema successfully created!';
    RAISE NOTICE 'Tables: users, products, brands, categories, units, suppliers';
    RAISE NOTICE 'Indexes: Optimized for search and filtering';
    RAISE NOTICE 'Triggers: Auto-update timestamps';
    RAISE NOTICE 'Views: low_stock_products, product_stats';
END$$;
