import { Router } from "express";
import { ROLES } from "../config.js";
import { pool } from "../db.js";
import { HttpError, wrap } from "../http.js";

const router = Router();

const res_ = (u) => ({
  id: u.id,
  fullName: u.full_name,
  email: u.email,
  role: u.role,
  managerId: u.manager_id,
  managerName: u.manager_name || null,
  enabled: !!u.enabled,
  createdAt: u.created_at,
});

// GET /api/admin/users  — ADMIN: all users | DGM: only their team
router.get("/users", wrap(async (req, res) => {
  const isAdmin = req.user.role === "ADMIN";
  let rows;
  if (isAdmin) {
    // Admin sees everyone, with manager name joined
    [rows] = await pool.query(
      `SELECT u.*, m.full_name AS manager_name
       FROM users u
       LEFT JOIN users m ON m.id = u.manager_id
       ORDER BY u.role, u.full_name`
    );
  } else {
    // DGM sees only themselves + their ACCOUNT_MANAGERs
    [rows] = await pool.query(
      `SELECT u.*, m.full_name AS manager_name
       FROM users u
       LEFT JOIN users m ON m.id = u.manager_id
       WHERE u.id = ? OR u.manager_id = ?
       ORDER BY u.role, u.full_name`,
      [req.user.id, req.user.id]
    );
  }
  res.json(rows.map(res_));
}));

// PUT /api/admin/users/:id/role  — Admin only: change any user's role
router.put("/users/:id/role", wrap(async (req, res) => {
  if (req.user.role !== "ADMIN") throw new HttpError(403, "Only admins can change roles");
  const role = req.body?.role;
  if (!ROLES.includes(role)) throw new HttpError(400, "role: invalid value. Must be one of: " + ROLES.join(", "));
  const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [req.params.id]);
  const u = rows[0];
  if (!u) throw new HttpError(404, "User not found");
  if (u.id === req.user.id) throw new HttpError(400, "You cannot change your own role");
  if (!u.enabled) throw new HttpError(400, "User has not verified their email yet");
  // If downgrading a DGM, unlink their account managers
  if (u.role === "DGM" && role !== "DGM") {
    await pool.query("UPDATE users SET manager_id = NULL WHERE manager_id = ?", [u.id]);
  }
  // If becoming DGM/Admin, clear their own manager link
  if (["ADMIN", "DGM"].includes(role)) {
    await pool.query("UPDATE users SET manager_id = NULL WHERE id = ?", [u.id]);
  }
  await pool.query("UPDATE users SET role = ? WHERE id = ?", [role, u.id]);
  u.role = role;
  u.manager_id = null;
  res.json(res_(u));
}));

// PUT /api/admin/users/:id/manager  — Admin only: assign a DGM as manager
router.put("/users/:id/manager", wrap(async (req, res) => {
  if (req.user.role !== "ADMIN") throw new HttpError(403, "Only admins can assign managers");
  const [rows] = await pool.query("SELECT * FROM users WHERE id = ?", [req.params.id]);
  const u = rows[0];
  if (!u) throw new HttpError(404, "User not found");
  if (u.role !== "ACCOUNT_MANAGER") throw new HttpError(400, "Only ACCOUNT_MANAGER users can be assigned a DGM");

  const managerId = req.body?.managerId;
  if (managerId === null || managerId === undefined || managerId === "") {
    // Unassign
    await pool.query("UPDATE users SET manager_id = NULL WHERE id = ?", [u.id]);
    res.json({ ...res_(u), managerId: null, managerName: null });
    return;
  }
  const [mgrs] = await pool.query("SELECT * FROM users WHERE id = ? AND role = 'DGM' AND enabled = TRUE", [managerId]);
  if (!mgrs[0]) throw new HttpError(400, "managerId must refer to an active DGM user");
  await pool.query("UPDATE users SET manager_id = ? WHERE id = ?", [mgrs[0].id, u.id]);
  u.manager_id = mgrs[0].id;
  u.manager_name = mgrs[0].full_name;
  res.json(res_(u));
}));

// GET /api/admin/dgms  — Admin: list all DGMs (for manager picker dropdown)
router.get("/dgms", wrap(async (req, res) => {
  if (req.user.role !== "ADMIN") throw new HttpError(403, "Admin only");
  const [rows] = await pool.query(
    "SELECT id, full_name, email FROM users WHERE role = 'DGM' AND enabled = TRUE ORDER BY full_name"
  );
  res.json(rows.map(r => ({ id: r.id, fullName: r.full_name, email: r.email })));
}));

export default router;
