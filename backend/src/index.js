import cors from "cors";
import express from "express";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { cfg } from "./config.js";
import { initDb, pool } from "./db.js";
import { adminOnly, adminOrDgm, authenticate } from "./http.js";
import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import customerRoutes from "./routes/customers.js";

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");
app.use(helmet({
  crossOriginResourcePolicy: { policy: "same-origin" },
}));
app.use(cors({
  origin: cfg.frontendUrl,
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));
app.use(express.json());
app.use(cookieParser());

app.use((req, res, next) => {
  if (["POST", "PUT", "DELETE", "PATCH"].includes(req.method)) {
    const origin = req.get("origin");
    if (origin && origin !== cfg.frontendUrl) {
      return res.status(403).json({ message: "Origin not allowed" });
    }
  }
  next();
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Please try again later." },
});

const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many registration attempts. Please try again later." },
});

app.get("/api/health", (_req, res) => {
  res.json({ service: "customer-portal-api", status: "ok" });
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", registrationLimiter);
app.use("/api/auth/forgot", authLimiter);
app.use("/api/auth/reset", authLimiter);
app.use("/api/auth/resend", authLimiter);
app.use("/api/auth", authRoutes);
app.use("/api/customers", authenticate, customerRoutes);
// Admin-only routes (full user management)
app.use("/api/admin", authenticate, adminOnly, adminRoutes);
// DGM-accessible routes (view their team members)
app.use("/api/team", authenticate, adminOrDgm, adminRoutes);

app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ message: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON" });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

await initDb();
const server = app.listen(cfg.port, () => console.log("API listening on http://localhost:" + cfg.port));
server.on("error", (error) => {
  if (error.code !== "EADDRINUSE") throw error;
  console.error(`API port ${cfg.port} is already in use. The existing API will continue running.`);
  pool.end().catch((closeError) => {
    console.error("Could not close the database pool after startup failed:", closeError);
  }).finally(() => {
    process.exitCode = 1;
  });
});
