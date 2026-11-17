import cors from "cors";
import express from "express";
import { cfg } from "./config.js";
import { initDb } from "./db.js";
import { adminOnly, authenticate } from "./http.js";
import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import customerRoutes from "./routes/customers.js";

const app = express();
app.use(cors({ origin: cfg.frontendUrl }));
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/customers", authenticate, customerRoutes);
app.use("/api/admin", authenticate, adminOnly, adminRoutes);

app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ message: err.message });
  if (err.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON" });
  console.error(err);
  res.status(500).json({ message: "Internal server error" });
});

await initDb();
app.listen(cfg.port, () => console.log("API listening on http://localhost:" + cfg.port));
