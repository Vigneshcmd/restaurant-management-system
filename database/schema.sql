-- AI-Powered Kitchen & Analytics SaaS — PostgreSQL Production Database Schema
-- Location: /database/schema.sql

-- Enable extension for UUID primary keys if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Define Restaurants Table
CREATE TABLE IF NOT EXISTS restaurants (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    logo TEXT,
    address TEXT,
    email VARCHAR(150),
    phone VARCHAR(50),
    type VARCHAR(100),
    owner_name VARCHAR(150),
    subscription_status VARCHAR(50) DEFAULT 'Active',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Define Roles Table
CREATE TABLE IF NOT EXISTS roles (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Define Users Table
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) REFERENCES roles(id) ON DELETE SET NULL,
    avatar_url TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE,
    deleted_at TIMESTAMP, -- Soft Delete support
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Define Menu Categories Table
CREATE TABLE IF NOT EXISTS menu_categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(100) DEFAULT 'Utensils',
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (restaurant_id, name)
);

-- Define Menu Items Table
CREATE TABLE IF NOT EXISTS menu_items (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    category_id VARCHAR(50) REFERENCES menu_categories(id) ON DELETE CASCADE,
    image TEXT,
    is_available BOOLEAN DEFAULT TRUE,
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE,
    deleted_at TIMESTAMP, -- Soft Delete support
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Define Ingredients Table
CREATE TABLE IF NOT EXISTS ingredients (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    unit VARCHAR(20) NOT NULL DEFAULT 'KG',
    current_stock DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    minimum_threshold DECIMAL(12, 2) NOT NULL DEFAULT 10.00,
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (restaurant_id, name)
);

-- Define Recipe Matrix (Menu Item to Ingredient mapping)
CREATE TABLE IF NOT EXISTS item_ingredients (
    menu_item_id VARCHAR(50) REFERENCES menu_items(id) ON DELETE CASCADE,
    ingredient_id VARCHAR(50) REFERENCES ingredients(id) ON DELETE CASCADE,
    quantity_needed DECIMAL(10, 4) NOT NULL DEFAULT 0.0000,
    PRIMARY KEY (menu_item_id, ingredient_id)
);

-- Define Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(50) PRIMARY KEY,
    table_number VARCHAR(10) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'Placed', -- Placed, Preparing, Served, Paid, Cancelled
    customer_name VARCHAR(100) DEFAULT 'Walk-in Guest',
    subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    tax_gst DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Define Order Items Table
CREATE TABLE IF NOT EXISTS order_items (
    id VARCHAR(50) PRIMARY KEY,
    order_id VARCHAR(50) REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id VARCHAR(50) REFERENCES menu_items(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    quantity INTEGER NOT NULL DEFAULT 1,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Define Payments Table
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(50) PRIMARY KEY,
    order_id VARCHAR(50) REFERENCES orders(id) ON DELETE SET NULL,
    table_number VARCHAR(10) NOT NULL,
    method VARCHAR(50) NOT NULL, -- UPI, Card, Cash
    subtotal DECIMAL(10, 2) NOT NULL,
    tax_gst DECIMAL(10, 2) NOT NULL,
    total DECIMAL(10, 2) NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Define AI Predictions & Forecast Reports Table
CREATE TABLE IF NOT EXISTS ai_predictions (
    id VARCHAR(50) PRIMARY KEY,
    date DATE NOT NULL,
    predictions_json TEXT NOT NULL,          -- JSON string mapping item_id to suggested volumes
    ingredients_json TEXT NOT NULL,          -- JSON string mapping ingredient_id to forecasted amounts
    estimated_savings DECIMAL(10, 2) NOT NULL,
    recommendations_json TEXT NOT NULL,      -- JSON string list of core optimization recommendations
    is_live_ai BOOLEAN DEFAULT FALSE,
    ai_status VARCHAR(100) DEFAULT 'Offline',
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (restaurant_id, date)
);

-- Define Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50) NOT NULL,
    user_name VARCHAR(100) NOT NULL,
    user_role VARCHAR(50) NOT NULL,
    action TEXT NOT NULL,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE
);

-- Define Customer Feedback Table
CREATE TABLE IF NOT EXISTS customer_feedback (
    id VARCHAR(50) PRIMARY KEY,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    food_quality INTEGER NOT NULL CHECK (food_quality >= 1 AND food_quality <= 5),
    service_quality INTEGER NOT NULL CHECK (service_quality >= 1 AND service_quality <= 5),
    comments TEXT,
    order_id VARCHAR(50),
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE
);

-- Define Restaurant Tables Table
CREATE TABLE IF NOT EXISTS restaurant_tables (
    id VARCHAR(50) PRIMARY KEY,
    table_number VARCHAR(10) NOT NULL,
    seats INTEGER NOT NULL DEFAULT 4,
    status VARCHAR(50) NOT NULL DEFAULT 'Available',
    restaurant_id VARCHAR(50) REFERENCES restaurants(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (restaurant_id, table_number)
);

-- Create Efficient System Indexes
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_restaurant ON users(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_restaurant_tables_restaurant ON restaurant_tables(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_timestamp ON orders(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant ON orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_payments_timestamp ON payments(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_payments_restaurant ON payments(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_restaurant ON audit_logs(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_customer_feedback_timestamp ON customer_feedback(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_customer_feedback_restaurant ON customer_feedback(restaurant_id);

-- ==========================================
-- SEED INITIAL SYSTEM DATA SCRIPT
-- ==========================================

-- Seed Roles
INSERT INTO roles (id, name, description) VALUES
('Admin', 'Administrator', 'Full system configuration, catalog controls, and SaaS auditing dashboards.') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, name, description) VALUES
('Chef', 'Head Culinary Baker', 'Access kitchen order dispatcher queues and raw stock safety limits.') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, name, description) VALUES
('Cashier', 'Finance Cashier', 'Print corporate thermal invoices, authorize tables checkout, and verify registers.') ON CONFLICT (id) DO NOTHING;
INSERT INTO roles (id, name, description) VALUES
('Manager', 'Operations Manager', 'Adjust active schedules, restock inventory items, and analyze forecast models.') ON CONFLICT (id) DO NOTHING;
