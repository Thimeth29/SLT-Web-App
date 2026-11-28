import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import { cfg } from "./config.js";

export const pool = mysql.createPool({ ...cfg.db, waitForConnections: true, connectionLimit: 10, timezone: "Z" });

export async function initDb() {
  const { host, port, user, password, database } = cfg.db;
  const tempConn = await mysql.createConnection({ host, port, user, password });
  await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4`);
  await tempConn.end();

  // Create users table with 3-role hierarchy: ADMIN > DGM > ACCOUNT_MANAGER
  // manager_id: for ACCOUNT_MANAGER users, points to their DGM; NULL for ADMIN/DGM
  await pool.query(`CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN','DGM','ACCOUNT_MANAGER') NOT NULL DEFAULT 'ACCOUNT_MANAGER',
    manager_id BIGINT NULL,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL
  ) CHARACTER SET utf8mb4`);

  await pool.query(`CREATE TABLE IF NOT EXISTS auth_tokens (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    token VARCHAR(128) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    type ENUM('VERIFY','RESET') NOT NULL,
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
    location ENUM('HEADQUARTERS','WELIKADA','PITIPANA') NOT NULL,
    owner_id BIGINT NOT NULL,
    approval_status ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'APPROVED',
    approval_dgm_id BIGINT NULL,
    approval_decided_by BIGINT NULL,
    approval_decision_reason TEXT NULL,
    approval_decided_at DATETIME NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (owner_id) REFERENCES users(id),
    CONSTRAINT customers_approval_dgm_fk FOREIGN KEY (approval_dgm_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT customers_approval_decided_by_fk FOREIGN KEY (approval_decided_by) REFERENCES users(id) ON DELETE SET NULL,
    KEY idx_customers_approval_status (approval_status)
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

  await pool.query(`CREATE TABLE IF NOT EXISTS activity_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actor_id BIGINT NULL,
    actor_name VARCHAR(255) NOT NULL,
    actor_email VARCHAR(255) NOT NULL,
    actor_role VARCHAR(32) NOT NULL,
    action VARCHAR(64) NOT NULL,
    target_type VARCHAR(64) NULL,
    target_id VARCHAR(64) NULL,
    details TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_activity_logs_created_at (created_at),
    KEY idx_activity_logs_action (action),
    FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL
  ) CHARACTER SET utf8mb4`);

  // Run migrations to handle schema changes
  await migrateSchema();
  await migrateCustomerApprovalSchema();
  await migrateLegacyServices();

  // Seed admin account if not present
  const [rows] = await pool.query("SELECT id FROM users WHERE email = ?", [cfg.adminEmail]);
  if (rows.length === 0) {
    if (cfg.adminPassword.length < 10 ||
        !/[a-z]/.test(cfg.adminPassword) ||
        !/[A-Z]/.test(cfg.adminPassword) ||
        !/[0-9]/.test(cfg.adminPassword)) {
      throw new Error("ADMIN_PASSWORD must be at least 10 characters and include uppercase, lowercase, and a number");
    }
    await pool.query("INSERT INTO users (full_name, email, password_hash, role, enabled) VALUES (?,?,?,'ADMIN',TRUE)",
      ["Administrator", cfg.adminEmail, await bcrypt.hash(cfg.adminPassword, 10)]);
    console.log("Seeded admin account:", cfg.adminEmail);
  }
}

// Schema migrations: handle upgrades from older schemas
async function migrateSchema() {
  // Migrate old USER role -> ACCOUNT_MANAGER
  const [roleCheck] = await pool.query(
    "SELECT COLUMN_TYPE FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'role'"
  );
  if (roleCheck.length && roleCheck[0].COLUMN_TYPE.includes("'USER'")) {
    console.log("Migrating: renaming USER role to ACCOUNT_MANAGER...");
    // First update existing USER values, then alter the ENUM
    await pool.query("UPDATE users SET role = 'ACCOUNT_MANAGER' WHERE role = 'USER'");
    await pool.query("ALTER TABLE users MODIFY COLUMN role ENUM('ADMIN','DGM','ACCOUNT_MANAGER') NOT NULL DEFAULT 'ACCOUNT_MANAGER'");
    console.log("Role migration complete.");
  }

  // Add manager_id column if missing
  const [managerCol] = await pool.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'manager_id'"
  );
  if (!managerCol.length) {
    await pool.query("ALTER TABLE users ADD COLUMN manager_id BIGINT NULL AFTER role, ADD FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL");
    console.log("Added manager_id column to users.");
  }
}

async function migrateCustomerApprovalSchema() {
  const columns = [
    ["approval_status", "ENUM('PENDING','APPROVED','REJECTED') NOT NULL DEFAULT 'APPROVED'"],
    ["approval_dgm_id", "BIGINT NULL"],
    ["approval_decided_by", "BIGINT NULL"],
    ["approval_decision_reason", "TEXT NULL"],
    ["approval_decided_at", "DATETIME NULL"],
  ];

  for (const [name, definition] of columns) {
    const [rows] = await pool.query(
      "SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'customers' AND column_name = ?",
      [name]
    );
    if (!rows.length) {
      await pool.query(`ALTER TABLE customers ADD COLUMN ${name} ${definition}`);
    }
  }

  const constraints = [
    ["customers_approval_dgm_fk", "approval_dgm_id"],
    ["customers_approval_decided_by_fk", "approval_decided_by"],
  ];
  for (const [name, column] of constraints) {
    const [rows] = await pool.query(
      "SELECT 1 FROM information_schema.table_constraints WHERE table_schema = DATABASE() AND table_name = 'customers' AND constraint_name = ?",
      [name]
    );
    if (!rows.length) {
      await pool.query(
        `ALTER TABLE customers ADD CONSTRAINT ${name} FOREIGN KEY (${column}) REFERENCES users(id) ON DELETE SET NULL`
      );
    }
  }

  const [indexes] = await pool.query(
    "SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'customers' AND index_name = 'idx_customers_approval_status'"
  );
  if (!indexes.length) {
    await pool.query("CREATE INDEX idx_customers_approval_status ON customers (approval_status)");
  }
}

// One-time migration: old schema had customers.service_id + customer_service_types (multi-select).
async function migrateLegacyServices() {
  const [table] = await pool.query(
    "SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'customer_service_types'"
  );
  if (!table.length) return;
  const [col] = await pool.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'customers' AND column_name = 'service_id'");
  if (!col.length) return;
  const [customers] = await pool.query("SELECT id, service_id FROM customers");
  for (const c of customers) {
    const [types] = await pool.query("SELECT service_type FROM customer_service_types WHERE customer_id = ? ORDER BY service_type", [c.id]);
    let n = 0;
    for (const t of types) {
      n++;
      const sid = n === 1 ? c.service_id : c.service_id + "-" + n;
      await pool.query("INSERT INTO customer_services (customer_id, service_id, service_type) VALUES (?,?,?)", [c.id, sid, t.service_type]);
    }
  }
  await pool.query("ALTER TABLE customers DROP COLUMN service_id");
  await pool.query("RENAME TABLE customer_service_types TO customer_service_types_old");
  console.log("Migrated " + customers.length + " customer(s) to the multi-service schema");
}
