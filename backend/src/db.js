import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { cfg } from "./config.js";

export const pool = mysql.createPool({ ...cfg.db, waitForConnections: true, connectionLimit: 10, timezone: "Z" });

export async function initDb() {
  await pool.query(`CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM(\x27USER\x27,\x27ADMIN\x27) NOT NULL DEFAULT \x27USER\x27,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
  ) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS auth_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(128) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    type ENUM(\x27VERIFY\x27,\x27RESET\x27) NOT NULL,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  ) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS customers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_manager VARCHAR(255) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    organization VARCHAR(255) NOT NULL,
    contact_number VARCHAR(64) NOT NULL,
    email VARCHAR(255) NOT NULL,
    location ENUM(\x27HEADQUARTERS\x27,\x27WELIKADA\x27,\x27PITIPANA\x27) NOT NULL,
    owner_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id)
  ) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS customer_services (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    service_id VARCHAR(128) NOT NULL UNIQUE,
    service_type VARCHAR(32) NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  ) CHARACTER SET utf8mb4`);
  await pool.query(`CREATE TABLE IF NOT EXISTS customer_contacts (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    contact_type ENUM('TECHNICAL','ADMINISTRATIVE') NOT NULL,
    name VARCHAR(255) NOT NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
  ) CHARACTER SET utf8mb4`);

  await migrateLegacyServices();

  const [rows] = await pool.query("SELECT id FROM users WHERE email = ?", [cfg.adminEmail]);
  if (rows.length === 0) {
    if (cfg.adminPassword.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters to seed the first admin");
    await pool.query("INSERT INTO users (full_name, email, password_hash, role, enabled) VALUES (?,?,?,\x27ADMIN\x27,TRUE)",
      ["Administrator", cfg.adminEmail, await bcrypt.hash(cfg.adminPassword, 10)]);
    console.log("Seeded admin account:", cfg.adminEmail);
  }
}

// One-time migration: old schema had customers.service_id + customer_service_types (multi-select).
// New schema has one row per service (own Service ID + one Service Type) in customer_services.
async function migrateLegacyServices() {
  const [col] = await pool.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'customers' AND column_name = 'service_id'");
  if (!col.length) return;
  const [customers] = await pool.query("SELECT id, service_id FROM customers");
  for (const c of customers) {
    const [types] = await pool.query("SELECT service_type FROM customer_service_types WHERE customer_id = ? ORDER BY service_type", [c.id]);
    let n = 0;
    for (const t of types) {
      n++;
      // First service keeps the original ID; extra types get a suffix to keep IDs unique (edit them in the app).
      const sid = n === 1 ? c.service_id : c.service_id + "-" + n;
      await pool.query("INSERT INTO customer_services (customer_id, service_id, service_type) VALUES (?,?,?)", [c.id, sid, t.service_type]);
    }
  }
  await pool.query("ALTER TABLE customers DROP COLUMN service_id");
  await pool.query("RENAME TABLE customer_service_types TO customer_service_types_old");
  console.log("Migrated " + customers.length + " customer(s) to the multi-service schema");
}
