import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function AdminUsers() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");

  const load = () =>
    api("/admin/users")
      .then(setUsers)
      .catch((e) => setError(e.message));

  useEffect(() => {
    load();
  }, []);

  const setRole = async (u, role) => {
    setError("");
    try {
      await api("/admin/users/" + u.id + "/role", {
        method: "PUT",
        body: { role },
      });
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div>
      <div className="header-row">
        <div>
          <h2>User Administration</h2>
          <span className="subtitle">
            Manage system access, team member privileges, and administrator authorization.
          </span>
        </div>
      </div>

      {error && (
        <div className="error-banner" style={{ marginBottom: "16px" }}>
          <span>{error}</span>
        </div>
      )}

      <div className="table-wrapper">
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>User Full Name</th>
                <th>Company Email</th>
                <th>Verification</th>
                <th>Role Privileges</th>
                <th>Account Created</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="customer-name-cell">
                      <strong style={{ fontSize: "14px", color: "var(--slate-900)" }}>{u.fullName}</strong>
                      {u.email === user.email && (
                        <span style={{ color: "var(--primary-700)", fontWeight: 600 }}>(You)</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontFamily: "ui-monospace, monospace", fontSize: "13px" }}>{u.email}</span>
                  </td>
                  <td>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        fontSize: "12px",
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: "var(--radius-full)",
                        background: u.enabled ? "var(--mobitel-50)" : "var(--slate-100)",
                        color: u.enabled ? "var(--mobitel-700)" : "var(--slate-500)",
                        border: `1px solid ${u.enabled ? "var(--mobitel-100)" : "var(--slate-200)"}`,
                      }}
                    >
                      <span
                        style={{
                          width: 6,
                          height: 6,
                          borderRadius: "50%",
                          background: u.enabled ? "var(--mobitel-500)" : "var(--slate-400)",
                        }}
                      ></span>
                      {u.enabled ? "Verified" : "Pending"}
                    </span>
                  </td>
                  <td>
                    <span
                      style={{
                        fontSize: "11.5px",
                        fontWeight: 700,
                        padding: "3px 8px",
                        borderRadius: "var(--radius-sm)",
                        background: u.role === "ADMIN" ? "var(--primary-50)" : "var(--slate-100)",
                        color: u.role === "ADMIN" ? "var(--primary-700)" : "var(--slate-600)",
                        border: `1px solid ${u.role === "ADMIN" ? "var(--primary-100)" : "var(--slate-200)"}`,
                      }}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td>
                    <span className="muted" style={{ fontSize: "13px" }}>
                      {new Date(u.createdAt).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </td>
                  <td>
                    <div className="actions" style={{ justifyContent: "flex-end" }}>
                      {u.email !== user.email &&
                        (u.role === "USER" ? (
                          <button
                            type="button"
                            className="secondary-btn"
                            disabled={!u.enabled}
                            onClick={() => setRole(u, "ADMIN")}
                            style={{ fontSize: "12px", padding: "5px 10px" }}
                          >
                            Promote to Admin
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="secondary-btn"
                            onClick={() => setRole(u, "USER")}
                            style={{ fontSize: "12px", padding: "5px 10px" }}
                          >
                            Demote to User
                          </button>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", padding: "32px", color: "var(--slate-500)" }}>
                    No users loaded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
