import { pool } from "./db.js";

/**
 * Record an activity log entry for admin audit visibility.
 * Errors are logged rather than thrown so auditing never blocks core actions.
 */
export async function logActivity({ actor, action, targetType = null, targetId = null, details = "" }) {
  try {
    const actorId = actor?.id ?? null;
    const actorName = actor?.fullName || actor?.full_name || "System";
    const actorEmail = actor?.email || "";
    const actorRole = actor?.role || "SYSTEM";
    await pool.query(
      `INSERT INTO activity_logs (actor_id, actor_name, actor_email, actor_role, action, target_type, target_id, details)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [actorId, actorName, actorEmail, actorRole, action, targetType, targetId ? String(targetId) : null, details]
    );
  } catch (err) {
    console.error("Failed to record activity log:", err?.message || err);
  }
}
