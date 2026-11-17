import jwt from "jsonwebtoken";
import { cfg } from "./config.js";
import { pool } from "./db.js";

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const str = (v) => (typeof v === "string" ? v.trim() : "");

export function require_(body, fields) {
  for (const f of fields) if (!str(body?.[f])) throw new HttpError(400, f + ": must not be blank");
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function authenticate(req, res, next) {
  try {
    const h = req.headers.authorization || "";
    if (!h.startsWith("Bearer ")) return res.status(401).json({ message: "Not authenticated" });
    let payload;
    try { payload = jwt.verify(h.slice(7), cfg.jwtSecret); } catch { return res.status(401).json({ message: "Invalid or expired session" }); }
    const [rows] = await pool.query("SELECT id, full_name, email, role, enabled FROM users WHERE id = ?", [payload.sub]);
    const u = rows[0];
    if (!u || !u.enabled) return res.status(401).json({ message: "Not authenticated" });
    req.user = { id: u.id, fullName: u.full_name, email: u.email, role: u.role };
    next();
  } catch (e) { next(e); }
}

export function adminOnly(req, res, next) {
  if (req.user?.role !== "ADMIN") return res.status(403).json({ message: "Admin access required" });
  next();
}
