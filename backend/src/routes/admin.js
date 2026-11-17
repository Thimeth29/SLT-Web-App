import { Router } from "express";
import { pool } from "../db.js";
import { HttpError, wrap } from "../http.js";

const router = Router();

const res_ = (u) => ({ id: u.id, fullName: u.full_name, email: u.email, role: u.role, enabled: !!u.enabled, createdAt: u.created_at });

router.get("/users", wrap(async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM users ORDER BY id");
  res.json(rows.map(res_));
}));

router.put("/users/:id/role", wrap(async (req, res) => {
  const role = req.body?.role;
  if (!["USER", "ADMIN"].includes(role)) throw new HttpError(400, "role: invalid value");
  const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [req.params.id]);
  const u = rows[0];
  if (!u) throw new HttpError(404, "User not found");
  if (u.id === req.user.id) throw new HttpError(400, "You cannot change your own role");
  if (!u.enabled) throw new HttpError(400, "User has not verified their email yet");
  await pool.query("UPDATE users SET role = ? WHERE id = ?", [role, u.id]);
  u.role = role;
  res.json(res_(u));
}));

export default router;
