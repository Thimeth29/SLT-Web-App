import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { logActivity } from "../audit.js";
import { cfg } from "../config.js";
import { pool } from "../db.js";
import { EMAIL_RE, HttpError, require_, str, wrap } from "../http.js";
import { sendReset, sendVerification } from "../mail.js";

const router = Router();
const OK = { message: "OK" };
const norm = (e) => str(e).toLowerCase();

async function issueToken(userId, type) {
  await pool.query("DELETE FROM auth_tokens WHERE user_id = ? AND type = ?", [userId, type]);
  const token = crypto.randomBytes(32).toString("hex");
  await pool.query("INSERT INTO auth_tokens (token, user_id, type, expires_at) VALUES (?,?,?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? HOUR))", [token, userId, type, cfg.tokenHours]);
  return token;
}

async function validToken(token, type) {
  const [rows] = await pool.query("SELECT id, user_id, expires_at < UTC_TIMESTAMP() AS expired FROM auth_tokens WHERE token = ? AND type = ?", [str(token), type]);
  const t = rows[0];
  if (!t) throw new HttpError(400, "Invalid or already used link");
  if (t.expired) throw new HttpError(400, "This link has expired. Please request a new one.");
  return t;
}

const checkPassword = (p) => {
  if (typeof p !== "string" || p.length < 10 ||
      !/[a-z]/.test(p) || !/[A-Z]/.test(p) || !/[0-9]/.test(p)) {
    throw new HttpError(400, "password: must be at least 10 characters and include uppercase, lowercase, and a number");
  }
};

function setSessionCookie(res, token) {
  res.cookie("portal_session", token, {
    httpOnly: true,
    secure: cfg.cookieSecure,
    sameSite: "strict",
    maxAge: 60 * 60 * 1000,
    path: "/",
  });
}

router.post("/register", wrap(async (req, res) => {
  require_(req.body, ["fullName", "email"]);
  checkPassword(req.body.password);
  const email = norm(req.body.email);
  if (!EMAIL_RE.test(email)) throw new HttpError(400, "email: must be a valid email address");
  const anyDomain = cfg.allowedDomains.includes("*");
  if (!anyDomain && !cfg.allowedDomains.some((d) => email.endsWith("@" + d)))
    throw new HttpError(400, "Only company email addresses are allowed: " + cfg.allowedDomains.map((d) => "@" + d).join(", "));
  const [exists] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
  if (exists.length) throw new HttpError(409, "An account with this email already exists");
  const [r] = await pool.query("INSERT INTO users (full_name, email, password_hash) VALUES (?,?,?)",
    [str(req.body.fullName), email, await bcrypt.hash(req.body.password, 10)]);
  await sendVerification(email, await issueToken(r.insertId, "VERIFY"));
  res.json({ message: "Account created. Check your email to verify it." });
}));

router.post("/verify", wrap(async (req, res) => {
  const t = await validToken(req.body?.token, "VERIFY");
  await pool.query("UPDATE users SET enabled = TRUE WHERE id = ?", [t.user_id]);
  await pool.query("DELETE FROM auth_tokens WHERE id = ?", [t.id]);
  res.json(OK);
}));

router.post("/resend", wrap(async (req, res) => {
  const [rows] = await pool.query("SELECT id, email FROM users WHERE email = ? AND enabled = FALSE", [norm(req.body?.email)]);
  if (rows[0]) await sendVerification(rows[0].email, await issueToken(rows[0].id, "VERIFY"));
  res.json(OK);
}));

router.post("/forgot", wrap(async (req, res) => {
  const [rows] = await pool.query("SELECT id, email FROM users WHERE email = ? AND enabled = TRUE", [norm(req.body?.email)]);
  if (rows[0]) await sendReset(rows[0].email, await issueToken(rows[0].id, "RESET"));
  res.json(OK);
}));

router.post("/reset", wrap(async (req, res) => {
  checkPassword(req.body?.password);
  const t = await validToken(req.body?.token, "RESET");
  await pool.query("UPDATE users SET password_hash = ? WHERE id = ?", [await bcrypt.hash(req.body.password, 10), t.user_id]);
  await pool.query("DELETE FROM auth_tokens WHERE id = ?", [t.id]);
  res.json(OK);
}));

router.post("/login", wrap(async (req, res) => {
  const [rows] = await pool.query("SELECT * FROM users WHERE email = ?", [norm(req.body?.email)]);
  const u = rows[0];
  if (!u || typeof req.body?.password !== "string" || !(await bcrypt.compare(req.body.password, u.password_hash)))
    throw new HttpError(401, "Invalid email or password");
  if (!u.enabled) throw new HttpError(403, "Email not verified. Check your inbox.");
  const token = jwt.sign({ role: u.role }, cfg.jwtSecret, { subject: String(u.id), expiresIn: cfg.jwtExpiry });
  setSessionCookie(res, token);
  await logActivity({
    actor: u,
    action: "LOGIN",
    targetType: "USER",
    targetId: u.id,
    details: `${u.full_name} (${u.role}) signed in`,
  });
  res.json({ token, fullName: u.full_name, email: u.email, role: u.role });
}));

router.post("/logout", (req, res) => {
  res.clearCookie("portal_session", {
    httpOnly: true,
    secure: cfg.cookieSecure,
    sameSite: "strict",
    path: "/",
  });
  res.json(OK);
});

export default router;
