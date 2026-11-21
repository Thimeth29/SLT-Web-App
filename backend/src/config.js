import "dotenv/config";

const e = process.env;
export const cfg = {
  port: Number(e.PORT || 8080),
  db: {
    host: e.DB_HOST || "localhost",
    port: Number(e.DB_PORT || 3306),
    database: e.DB_NAME || "customer_portal",
    user: e.DB_USER || "portal",
    password: e.DB_PASSWORD || "",
  },
  mail: {
    host: e.MAIL_HOST || "localhost", port: Number(e.MAIL_PORT || 1025), secure: e.MAIL_SECURE === "true",
    user: e.MAIL_USER || "", pass: e.MAIL_PASSWORD || "", from: e.MAIL_FROM || "no-reply@slt.com.lk",
  },
  frontendUrl: (e.FRONTEND_URL || "http://localhost:5173").replace(/\/+$/, ""),
  allowedDomains: (e.ALLOWED_DOMAINS || "slt.com.lk").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
  jwtSecret: e.JWT_SECRET || "",
  jwtExpiry: e.JWT_EXPIRY || "60m",
  tokenHours: Number(e.TOKEN_EXPIRY_HOURS || 24),
  adminEmail: (e.ADMIN_EMAIL || "admin@slt.com.lk").toLowerCase(),
  adminPassword: e.ADMIN_PASSWORD || "",
  cookieSecure: e.COOKIE_SECURE === "true" || (e.FRONTEND_URL || "").startsWith("https://"),
};

if (cfg.jwtSecret.length < 32) {
  console.error("JWT_SECRET must be set to at least 32 characters (see .env.example).");
  process.exit(1);
}

export const SERVICE_TYPES = ["OBJECT_STORAGE", "CO_LOCATION", "D_IPVPN", "FIREWALL", "VIRTUAL_HOSTING", "ZOHO_EMAIL", "WAF", "D_EDL", "D_DAB", "D_BIL", "CS_CGP_EMAIL", "DATA_BACKUP"];
export const LOCATIONS = ["HEADQUARTERS", "WELIKADA", "PITIPANA"];
export const ROLES = ["ADMIN", "DGM", "ACCOUNT_MANAGER"];
