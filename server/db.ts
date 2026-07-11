// AI-Powered Kitchen & Analytics SaaS — PostgreSQL Datastore Pool
// Location: /server/db.ts

import fs from "fs";
import path from "path";
import pg from "pg";
import bcrypt from "bcryptjs";
import { User, MenuItem, Ingredient, Order, Payment, AuditLog, MenuCategory, Restaurant, RestaurantTable } from "../src/types";

const { Pool } = pg;

// Connection Pool Configuration
const databaseUrl = process.env.DATABASE_URL;
let dbPool: pg.Pool | null = null;
let isConnected = false;

if (databaseUrl) {
  try {
    dbPool = new Pool({
      connectionString: databaseUrl,
      ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : undefined,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
    console.log("PostgreSQL Connection Pool initialized successfully.");
  } catch (err) {
    console.error("Failed to initialize PostgreSQL pool:", err);
  }
} else {
  console.log("DATABASE_URL is not set. Resilient In-Memory Storage Active.");
}

export const InMemDB = {
  restaurants: [] as Restaurant[],
  users: [] as User[],
  categories: [] as MenuCategory[],
  menuItems: [] as MenuItem[],
  ingredients: [] as Ingredient[],
  itemIngredients: [] as any[],
  orders: [] as Order[],
  payments: [] as Payment[],
  auditLogs: [] as AuditLog[],
  predictionHistory: [] as any[],
  predictionAccuracy: [] as any[],
  feedback: [] as any[],
  tables: [] as RestaurantTable[]
};

// Query Executor Interface with resilient PG failover
export async function executeQuery<T = any>(text: string, params?: any[]): Promise<T[]> {
  if (dbPool) {
    try {
      const res = await dbPool.query(text, params);
      isConnected = true;
      return res.rows as T[];
    } catch (err) {
      console.warn("PostgreSQL execution error. Redirecting to Sandbox fallback layer:", err);
      isConnected = false;
    }
  }
  return []; // Fallback for production systems is to operate standard mock flows.
}

export function isDbActive(): boolean {
  return dbPool !== null && isConnected;
}

// Helper functions to safely parse Date fields from PostgreSQL (which may be returned as Dates, strings, or nulls)
function safeIsoString(val: any): string {
  if (!val) return new Date().toISOString();
  if (val instanceof Date) {
    try {
      return val.toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  const parsed = new Date(val);
  if (isNaN(parsed.getTime())) {
    return new Date().toISOString();
  }
  return parsed.toISOString();
}

function safeDateOnly(val: any): string {
  if (!val) return new Date().toISOString().split('T')[0];
  if (val instanceof Date) {
    try {
      return val.toISOString().split('T')[0];
    } catch {
      return new Date().toISOString().split('T')[0];
    }
  }
  if (typeof val === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      return val;
    }
    const parsed = new Date(val);
    if (!isNaN(parsed.getTime())) {
      return parsed.toISOString().split('T')[0];
    }
  }
  return new Date().toISOString().split('T')[0];
}

// Synchronize from Postgres Database to InMemDB cache
async function syncFromPostgres(client: pg.PoolClient) {
  try {
    // 0. Restaurants
    const restRows = await client.query("SELECT * FROM restaurants");
    InMemDB.restaurants = restRows.rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      logo: r.logo,
      address: r.address,
      email: r.email,
      phone: r.phone,
      type: r.type,
      ownerName: r.owner_name,
      subscriptionStatus: r.subscription_status,
      isActive: r.is_active,
      createdAt: r.created_at ? safeIsoString(r.created_at) : undefined
    }));

    // 1. Roles & Users
    const usersRows = await client.query("SELECT * FROM users WHERE deleted_at IS NULL");
    InMemDB.users = usersRows.rows.map((r: any) => ({
      id: r.id,
      username: r.username,
      email: r.email,
      passwordHash: r.password_hash,
      role: r.role,
      avatarUrl: r.avatar_url,
      isActive: r.is_active,
      restaurantId: r.restaurant_id,
      permissions: r.permissions_json ? JSON.parse(r.permissions_json) : undefined
    }));

    // 2. Categories
    const catRows = await client.query("SELECT * FROM menu_categories");
    InMemDB.categories = catRows.rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      icon: r.icon,
      restaurantId: r.restaurant_id
    }));

    // 3. Menu Items
    const menuRows = await client.query("SELECT * FROM menu_items WHERE deleted_at IS NULL");
    InMemDB.menuItems = menuRows.rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      price: parseFloat(r.price),
      categoryId: r.category_id,
      image: r.image,
      isAvailable: r.is_available,
      restaurantId: r.restaurant_id
    }));

    // 4. Ingredients
    const ingRows = await client.query("SELECT * FROM ingredients");
    InMemDB.ingredients = ingRows.rows.map((r: any) => ({
      id: r.id,
      name: r.name,
      unit: r.unit,
      currentStock: parseFloat(r.current_stock),
      minimumThreshold: parseFloat(r.minimum_threshold),
      restaurantId: r.restaurant_id
    }));

    // 5. Item Ingredients
    const itemIngRows = await client.query("SELECT * FROM item_ingredients");
    InMemDB.itemIngredients = itemIngRows.rows.map((r: any) => ({
      menuItemId: r.menu_item_id,
      ingredientId: r.ingredient_id,
      quantityNeeded: parseFloat(r.quantity_needed)
    }));

    // 6. Orders
    const orderRows = await client.query("SELECT * FROM orders ORDER BY created_at DESC");
    const orderItemsRows = await client.query("SELECT * FROM order_items");
    
    const orderItemsByOrderId: Record<string, any[]> = {};
    orderItemsRows.rows.forEach((oi: any) => {
      if (!orderItemsByOrderId[oi.order_id]) {
        orderItemsByOrderId[oi.order_id] = [];
      }
      orderItemsByOrderId[oi.order_id].push({
        id: oi.id,
        menuItemId: oi.menu_item_id,
        name: oi.name,
        price: parseFloat(oi.price),
        quantity: oi.quantity,
        notes: oi.notes || undefined
      });
    });

    InMemDB.orders = orderRows.rows.map((r: any) => ({
      id: r.id,
      tableNumber: r.table_number,
      status: r.status,
      customerName: r.customer_name || "Walk-in Guest",
      items: orderItemsByOrderId[r.id] || [],
      subtotal: parseFloat(r.subtotal),
      taxGst: parseFloat(r.tax_gst),
      total: parseFloat(r.total),
      timestamp: safeIsoString(r.timestamp),
      restaurantId: r.restaurant_id
    }));

    // 7. Payments
    const payRows = await client.query("SELECT * FROM payments ORDER BY timestamp DESC");
    InMemDB.payments = payRows.rows.map((r: any) => ({
      id: r.id,
      orderId: r.order_id,
      tableNumber: r.table_number,
      method: r.method,
      subtotal: parseFloat(r.subtotal),
      taxGst: parseFloat(r.tax_gst),
      total: parseFloat(r.total),
      timestamp: safeIsoString(r.timestamp),
      restaurantId: r.restaurant_id
    }));

    // 8. Audit Logs
    const auditRows = await client.query("SELECT * FROM audit_logs ORDER BY timestamp DESC");
    InMemDB.auditLogs = auditRows.rows.map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      userName: r.user_name,
      userRole: r.user_role as any,
      action: r.action,
      timestamp: safeIsoString(r.timestamp),
      restaurantId: r.restaurant_id
    }));

    // 9. AI Predictions
    const predRows = await client.query("SELECT * FROM ai_predictions ORDER BY date DESC");
    InMemDB.predictionHistory = predRows.rows.map((r: any) => ({
      id: r.id,
      date: safeDateOnly(r.date),
      predictions: JSON.parse(r.predictions_json),
      predictedIngredients: JSON.parse(r.ingredients_json),
      estimatedSavings: parseFloat(r.estimated_savings),
      recommendations: JSON.parse(r.recommendations_json),
      isLiveAI: r.is_live_ai,
      aiStatus: r.ai_status,
      restaurantId: r.restaurant_id
    }));

    // 10. Customer Feedback
    try {
      const fbRows = await client.query("SELECT * FROM customer_feedback ORDER BY timestamp DESC");
      InMemDB.feedback = fbRows.rows.map((r: any) => ({
        id: r.id,
        rating: r.rating,
        foodQuality: r.food_quality,
        serviceQuality: r.service_quality,
        comments: r.comments || "",
        orderId: r.order_id || "",
        timestamp: safeIsoString(r.timestamp),
        restaurantId: r.restaurant_id
      }));
    } catch (e) {
      console.warn("Could not query customer_feedback table:", e);
      InMemDB.feedback = [];
    }

    // 11. Restaurant Tables
    try {
      const tableRows = await client.query("SELECT * FROM restaurant_tables");
      InMemDB.tables = tableRows.rows.map((r: any) => ({
        id: r.id,
        tableNumber: r.table_number,
        seats: r.seats,
        status: r.status,
        restaurantId: r.restaurant_id
      }));
    } catch (e) {
      console.warn("Could not query restaurant_tables table:", e);
      InMemDB.tables = [];
    }

    console.log(`Synced local cache from PostgreSQL: ${InMemDB.restaurants.length} restaurants, ${InMemDB.users.length} users, ${InMemDB.menuItems.length} menu items, ${InMemDB.ingredients.length} ingredients, ${InMemDB.orders.length} orders.`);
  } catch (err) {
    console.error("Error syncing cache from PostgreSQL:", err);
  }
}
const BACKUP_FILE = path.join(process.cwd(), "database", "inmem_persistence.json");

export function saveLocalBackup() {
  try {
    fs.writeFileSync(BACKUP_FILE, JSON.stringify(InMemDB, null, 2), "utf8");
  } catch (err) {
    console.error("Failed to write local database backup:", err);
  }
}

export function loadLocalBackup() {
  try {
    if (fs.existsSync(BACKUP_FILE)) {
      const data = fs.readFileSync(BACKUP_FILE, "utf8");
      const parsed = JSON.parse(data);
      if (parsed) {
        if (Array.isArray(parsed.restaurants)) InMemDB.restaurants = parsed.restaurants;
        if (Array.isArray(parsed.users)) InMemDB.users = parsed.users;
        if (Array.isArray(parsed.categories)) InMemDB.categories = parsed.categories;
        if (Array.isArray(parsed.menuItems)) InMemDB.menuItems = parsed.menuItems;
        if (Array.isArray(parsed.ingredients)) InMemDB.ingredients = parsed.ingredients;
        if (Array.isArray(parsed.itemIngredients)) InMemDB.itemIngredients = parsed.itemIngredients;
        if (Array.isArray(parsed.orders)) {
          const seenIds = new Set<string>();
          const uniqueOrders: any[] = [];
          parsed.orders.forEach((o: any) => {
            if (o.id && !seenIds.has(o.id)) {
              seenIds.add(o.id);
              uniqueOrders.push(o);
            }
          });
          InMemDB.orders = uniqueOrders;
        }
        if (Array.isArray(parsed.payments)) {
          const seenPayIds = new Set<string>();
          const uniquePayments: any[] = [];
          parsed.payments.forEach((p: any) => {
            if (p.id && !seenPayIds.has(p.id)) {
              seenPayIds.add(p.id);
              uniquePayments.push(p);
            }
          });
          InMemDB.payments = uniquePayments;
        }
        if (Array.isArray(parsed.auditLogs)) InMemDB.auditLogs = parsed.auditLogs;
        if (parsed.predictionHistory) InMemDB.predictionHistory = parsed.predictionHistory;
        if (parsed.predictionAccuracy) InMemDB.predictionAccuracy = parsed.predictionAccuracy;
        if (parsed.feedback) InMemDB.feedback = parsed.feedback;
        if (Array.isArray(parsed.tables)) InMemDB.tables = parsed.tables;
        console.log(`Successfully loaded database backup from inmem_persistence.json. Restaurants: ${InMemDB.restaurants.length}, Users: ${InMemDB.users.length}`);
      }
    }
  } catch (err) {
    console.error("Failed to load local database backup:", err);
  }
}

// Initialize PostgreSQL Schema and synchronize State
export async function initializeDatabase() {
  loadLocalBackup();
  if (!dbPool) return;
  try {
    const client = await dbPool.connect();
    console.log("Successfully connected to PostgreSQL datastore.");
    isConnected = true;
    
    // Check if table exists
    const tableCheck = await client.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'users'
      );
    `);
    
    const exists = tableCheck.rows[0]?.exists;
    if (!exists) {
      console.log("PostgreSQL tables do not exist. Bootstrapping enterprise database schema...");
      const schemaPath = path.join(process.cwd(), "database", "schema.sql");
      const schemaSql = fs.readFileSync(schemaPath, "utf8");
      await client.query(schemaSql);
      console.log("PostgreSQL schema and seed data bootstrapped successfully.");
    } else {
      console.log("PostgreSQL enterprise database schema is already active. Running schema migrations...");
      await client.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS permissions_json TEXT;");
    }
    
    await syncFromPostgres(client);
    client.release();
  } catch (err) {
    console.error("Failed to boot/sync PostgreSQL database schema:", err);
    isConnected = false;
  }
}

// Write/Persistence helper functions to mirror InMemDB mutations into PostgreSQL
export async function persistRestaurant(rest: Restaurant) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO restaurants (id, name, logo, address, email, phone, type, owner_name, subscription_status, is_active) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (id) DO UPDATE SET 
         name = EXCLUDED.name, 
         logo = EXCLUDED.logo, 
         address = EXCLUDED.address, 
         email = EXCLUDED.email, 
         phone = EXCLUDED.phone, 
         type = EXCLUDED.type, 
         owner_name = EXCLUDED.owner_name,
         subscription_status = EXCLUDED.subscription_status,
         is_active = EXCLUDED.is_active,
         updated_at = CURRENT_TIMESTAMP`,
      [rest.id, rest.name, rest.logo || "", rest.address || "", rest.email || "", rest.phone || "", rest.type || "", rest.ownerName || "", rest.subscriptionStatus || "Active", rest.isActive]
    );
  } catch (err) {
    console.error("Error persisting restaurant to PostgreSQL:", err);
  }
}

export async function persistOrder(order: Order) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO orders (id, table_number, status, customer_name, subtotal, tax_gst, total, timestamp, restaurant_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, updated_at = CURRENT_TIMESTAMP`,
      [order.id, order.tableNumber, order.status, order.customerName, order.subtotal, order.taxGst, order.total, new Date(order.timestamp), order.restaurantId || 'rest-1']
    );
    
    for (const oi of order.items) {
      await executeQuery(
        `INSERT INTO order_items (id, order_id, menu_item_id, name, price, quantity, notes) 
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [oi.id, order.id, oi.menuItemId, oi.name, oi.price, oi.quantity, oi.notes || ""]
      );
    }
  } catch (err) {
    console.error("Error persisting order to PostgreSQL:", err);
  }
}

export async function persistOrderStatus(orderId: string, status: string) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `UPDATE orders SET status = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2`,
      [status, orderId]
    );
  } catch (err) {
    console.error("Error updating order status in PostgreSQL:", err);
  }
}

export async function persistPayment(payment: Payment) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO payments (id, order_id, table_number, method, subtotal, tax_gst, total, timestamp, restaurant_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (id) DO NOTHING`,
      [payment.id, payment.orderId, payment.tableNumber, payment.method, payment.subtotal, payment.taxGst, payment.total, new Date(payment.timestamp), payment.restaurantId || 'rest-1']
    );
  } catch (err) {
    console.error("Error persisting payment to PostgreSQL:", err);
  }
}

export async function persistIngredient(ing: Ingredient) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO ingredients (id, name, unit, current_stock, minimum_threshold, restaurant_id) 
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (id) DO UPDATE SET 
         name = EXCLUDED.name, 
         unit = EXCLUDED.unit, 
         current_stock = EXCLUDED.current_stock, 
         minimum_threshold = EXCLUDED.minimum_threshold,
         updated_at = CURRENT_TIMESTAMP`,
      [ing.id, ing.name, ing.unit, ing.currentStock, ing.minimumThreshold, ing.restaurantId || 'rest-1']
    );
  } catch (err) {
    console.error("Error persisting ingredient to PostgreSQL:", err);
  }
}

export async function persistMenuItem(item: MenuItem) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO menu_items (id, name, description, price, category_id, image, is_available, restaurant_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO UPDATE SET 
         name = EXCLUDED.name, 
         description = EXCLUDED.description, 
         price = EXCLUDED.price, 
         category_id = EXCLUDED.category_id, 
         image = EXCLUDED.image, 
         is_available = EXCLUDED.is_available,
         updated_at = CURRENT_TIMESTAMP`,
      [item.id, item.name, item.description, item.price, item.categoryId, item.image, item.isAvailable, item.restaurantId || 'rest-1']
    );
  } catch (err) {
    console.error("Error persisting menu item to PostgreSQL:", err);
  }
}

export async function persistCategory(cat: MenuCategory) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO menu_categories (id, name, description, icon, restaurant_id) 
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET 
         name = EXCLUDED.name, 
         description = EXCLUDED.description, 
         icon = EXCLUDED.icon,
         updated_at = CURRENT_TIMESTAMP`,
      [cat.id, cat.name, cat.description || "", cat.icon || "Utensils", cat.restaurantId || 'rest-1']
    );
  } catch (err) {
    console.error("Error persisting menu category to PostgreSQL:", err);
  }
}

export async function persistDeleteMenuItem(id: string) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `UPDATE menu_items SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [id]
    );
  } catch (err) {
    console.error("Error soft-deleting menu item in PostgreSQL:", err);
  }
}

export async function persistAuditLog(log: AuditLog) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO audit_logs (id, user_id, user_name, user_role, action, timestamp, restaurant_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO NOTHING`,
      [log.id, log.userId, log.userName, log.userRole, log.action, new Date(log.timestamp), log.restaurantId || 'rest-1']
    );
  } catch (err) {
    console.error("Error persisting audit log to PostgreSQL:", err);
  }
}

export async function persistPrediction(pred: any) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    const predId = pred.id || `pred-${pred.restaurantId || 'rest-1'}-${pred.date}`;
    await executeQuery(
      `INSERT INTO ai_predictions (id, date, predictions_json, ingredients_json, estimated_savings, recommendations_json, is_live_ai, ai_status, restaurant_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (restaurant_id, date) DO UPDATE SET 
         predictions_json = EXCLUDED.predictions_json,
         ingredients_json = EXCLUDED.ingredients_json,
         estimated_savings = EXCLUDED.estimated_savings,
         recommendations_json = EXCLUDED.recommendations_json,
         is_live_ai = EXCLUDED.is_live_ai,
         ai_status = EXCLUDED.ai_status,
         updated_at = CURRENT_TIMESTAMP`,
      [
        predId, 
        new Date(pred.date), 
        JSON.stringify(pred.predictions), 
        JSON.stringify(pred.predictedIngredients), 
        pred.estimatedSavings || 0, 
        JSON.stringify(pred.recommendations || []), 
        pred.isLiveAI ?? false, 
        pred.aiStatus || "Offline Model",
        pred.restaurantId || 'rest-1'
      ]
    );
  } catch (err) {
    console.error("Error persisting prediction to PostgreSQL:", err);
  }
}

export async function persistUser(user: User) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO users (id, username, email, password_hash, role, avatar_url, is_active, restaurant_id, permissions_json, updated_at) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET 
         username = EXCLUDED.username, 
         email = EXCLUDED.email, 
         password_hash = CASE WHEN EXCLUDED.password_hash <> '' THEN EXCLUDED.password_hash ELSE users.password_hash END, 
         role = EXCLUDED.role, 
         avatar_url = EXCLUDED.avatar_url, 
         is_active = EXCLUDED.is_active,
         restaurant_id = EXCLUDED.restaurant_id,
         permissions_json = EXCLUDED.permissions_json,
         updated_at = CURRENT_TIMESTAMP`,
      [user.id, user.username, user.email || `${user.username}@grillai.com`, user.passwordHash || "", user.role, user.avatarUrl || "", user.isActive, user.restaurantId || 'rest-1', user.permissions ? JSON.stringify(user.permissions) : null]
    );
  } catch (err) {
    console.error("Error persisting user to PostgreSQL:", err);
  }
}

export async function persistDeleteUser(id: string) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `UPDATE users SET deleted_at = CURRENT_TIMESTAMP WHERE id = $1`,
      [id]
    );
  } catch (err) {
    console.error("Error soft-deleting user in PostgreSQL:", err);
  }
}

export async function persistFeedback(fb: any) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO customer_feedback (id, rating, food_quality, service_quality, comments, order_id, timestamp, restaurant_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [fb.id, fb.rating, fb.foodQuality, fb.serviceQuality, fb.comments || "", fb.orderId || null, new Date(fb.timestamp), fb.restaurantId || 'rest-1']
    );
  } catch (err) {
    console.error("Error persisting feedback to PostgreSQL:", err);
  }
}

export async function persistTable(table: RestaurantTable) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(
      `INSERT INTO restaurant_tables (id, table_number, seats, status, restaurant_id, updated_at)
       VALUES ($1, $2, $3, $4, $5, CURRENT_TIMESTAMP)
       ON CONFLICT (id) DO UPDATE SET
         table_number = EXCLUDED.table_number,
         seats = EXCLUDED.seats,
         status = EXCLUDED.status,
         updated_at = CURRENT_TIMESTAMP`,
      [table.id, table.tableNumber, table.seats, table.status, table.restaurantId]
    );
  } catch (err) {
    console.error("Error persisting table to PostgreSQL:", err);
  }
}

export async function persistDeleteTable(id: string) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(`DELETE FROM restaurant_tables WHERE id = $1`, [id]);
  } catch (err) {
    console.error("Error deleting table in PostgreSQL:", err);
  }
}

export async function persistDeleteCategory(id: string) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(`DELETE FROM menu_categories WHERE id = $1`, [id]);
  } catch (err) {
    console.error("Error deleting menu category in PostgreSQL:", err);
  }
}

export async function persistDeleteIngredient(id: string) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(`DELETE FROM ingredients WHERE id = $1`, [id]);
  } catch (err) {
    console.error("Error deleting ingredient in PostgreSQL:", err);
  }
}

export async function persistDeleteFeedback(id: string) {
  saveLocalBackup();
  if (!dbPool || !isConnected) return;
  try {
    await executeQuery(`DELETE FROM customer_feedback WHERE id = $1`, [id]);
  } catch (err) {
    console.error("Error deleting feedback in PostgreSQL:", err);
  }
}
