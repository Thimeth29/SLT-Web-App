import { useCallback, useEffect, useState } from "react";
import { api } from "../api.js";

const ACTION_META = {
  LOGIN: { label: "Sign In", cls: "log-pill blue" },
  CUSTOMER_CREATED: { label: "Customer Created", cls: "log-pill cyan" },
  CUSTOMER_UPDATED: { label: "Customer Updated", cls: "log-pill blue" },
  CUSTOMER_DELETED: { label: "Customer Deleted", cls: "log-pill red" },
  CUSTOMER_APPROVED: { label: "Customer Approved", cls: "log-pill green" },
  CUSTOMER_REJECTED: { label: "Customer Rejected", cls: "log-pill red" },
  USER_ROLE_CHANGED: { label: "Role Changed", cls: "log-pill amber" },
  USER_MANAGER_ASSIGNED: { label: "DGM Assigned", cls: "log-pill amber" },
};

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function formatRole(role) {
  if (role === "ACCOUNT_MANAGER") return "Account Manager";
  return role || "System";
}

export default function AdminLogs() {
  const [q, setQ] = useState("");
  const [action, setAction] = useState("");
  const [role, setRole] = useState("");
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    const p = new URLSearchParams();
    p.set("page", page);
    p.set("size", "25");
    if (q.trim()) p.set("q", q.trim());
    if (action) p.set("action", action);
    if (role) p.set("role", role);

    api("/admin/logs?" + p.toString())
      .then((res) => setData(res))
      .catch((err) => setError(err.message || "Failed to load activity logs"))
      .finally(() => setLoading(false));
  }, [q, action, role, page]);

  useEffect(() => {
    const t = setTimeout(load, 200);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div>
      <div className="header-row">
        <div>
          <h2>Portal Activity Logs</h2>
          <span className="subtitle">
            Monitor sign-ins, customer submissions, approvals, edits, and user hierarchy changes across the portal.
          </span>
        </div>
        <div className="header-actions">
          <button type="button" className="secondary-btn" onClick={load} disabled={loading}>
            <span>{loading ? "Refreshing..." : "Refresh Logs"}</span>
          </button>
        </div>
      </div>

      <div className="filters-card" style={{ marginBottom: "18px" }}>
        <div className="filters-primary">
          <div className="search-input-wrapper">
            <input
              aria-label="Search activity logs"
              placeholder="Search by user name, email, or activity details..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
            />
          </div>

          <select
            aria-label="Filter by action"
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All Actions</option>
            {Object.entries(ACTION_META).map(([key, meta]) => (
              <option key={key} value={key}>{meta.label}</option>
            ))}
          </select>

          <select
            aria-label="Filter by role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All Roles</option>
            <option value="ADMIN">ADMIN</option>
            <option value="DGM">DGM</option>
            <option value="ACCOUNT_MANAGER">Account Manager</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert" style={{ marginBottom: "16px" }}>
          <span>{error}</span>
        </div>
      )}

      <div className="table-wrapper">
        {loading && (
          <div className="table-loading-bar">
            <div className="table-loading-bar-fill"></div>
          </div>
        )}
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Time</th>
                <th>User &amp; Role</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((log) => {
                const meta = ACTION_META[log.action] || { label: log.action, cls: "log-pill blue" };
                return (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: "nowrap", fontSize: "12.5px", color: "var(--slate-600)" }}>
                      {formatDate(log.createdAt)}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: "var(--slate-800)" }}>{log.actorName}</div>
                      <div style={{ fontSize: "12px", color: "var(--slate-500)" }}>{log.actorEmail}</div>
                      <span
                        className={`user-role-badge ${log.actorRole === "ADMIN" ? "admin" : log.actorRole === "DGM" ? "dgm" : ""}`}
                        style={{ marginTop: "4px", display: "inline-block" }}
                      >
                        {formatRole(log.actorRole)}
                      </span>
                    </td>
                    <td>
                      <span className={meta.cls}>{meta.label}</span>
                    </td>
                    <td style={{ fontSize: "13px", color: "var(--slate-700)", maxWidth: "460px" }}>
                      {log.details || "—"}
                    </td>
                  </tr>
                );
              })}
              {!loading && data.items.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: "40px 20px", color: "var(--slate-500)" }}>
                    No activity logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination-bar">
          <span className="pagination-info">
            Showing <strong>{data.items.length}</strong> of <strong>{data.totalItems}</strong> log entries
          </span>
          {data.totalPages > 1 && (
            <div className="pagination-controls">
              <button
                type="button"
                className="pager-btn"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>
              <span style={{ fontSize: "13px", fontWeight: 700, color: "var(--slt-blue-700)", margin: "0 6px" }}>
                Page {page + 1} of {data.totalPages}
              </span>
              <button
                type="button"
                className="pager-btn"
                disabled={page + 1 >= data.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
