import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useToast } from "../App.jsx";

const ROLE_LABELS = {
  ADMIN: "Administrator",
  DGM: "DGM",
  ACCOUNT_MANAGER: "Account Manager",
};

const ROLE_STYLE = {
  ADMIN: { background: "var(--slt-blue-100)", color: "var(--slt-blue-700)", border: "1px solid var(--slt-blue-200)" },
  DGM: { background: "var(--idc-cyan-100)", color: "var(--idc-cyan-800)", border: "1px solid var(--idc-cyan-100)" },
  ACCOUNT_MANAGER: { background: "var(--mobitel-green-50)", color: "var(--mobitel-green-700)", border: "1px solid var(--mobitel-green-200)" },
};

export default function AdminUsers() {
  const { user, isAdmin } = useAuth();
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [dgms, setDgms] = useState([]);
  const [error, setError] = useState("");

  const load = () => {
    const usersReq = api("/admin/users").then(setUsers).catch((e) => setError(e.message));
    const dgmsReq = isAdmin
      ? api("/admin/dgms").then(setDgms).catch(() => {})
      : Promise.resolve();
    return Promise.all([usersReq, dgmsReq]);
  };

  useEffect(() => { load(); }, []);

  const setRole = async (u, role) => {
    setError("");
    try {
      const updated = await api("/admin/users/" + u.id + "/role", { method: "PUT", body: { role } });
      showToast(`${u.fullName} → ${ROLE_LABELS[role]}`);
      setUsers((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      // Refresh DGM list if role changed to/from DGM
      if (role === "DGM" || u.role === "DGM") {
        api("/admin/dgms").then(setDgms).catch(() => {});
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const setManager = async (u, managerId) => {
    setError("");
    try {
      const updated = await api("/admin/users/" + u.id + "/manager", {
        method: "PUT",
        body: { managerId: managerId || null },
      });
      showToast(`${u.fullName} assigned to ${updated.managerName || "No DGM"}`);
      setUsers((prev) => prev.map((x) => (x.id === updated.id ? { ...x, managerId: updated.managerId, managerName: updated.managerName } : x)));
    } catch (e) {
      setError(e.message);
    }
  };

  const accountManagers = users.filter((u) => u.role === "ACCOUNT_MANAGER");
  const dgmUsers = users.filter((u) => u.role === "DGM");
  const admins = users.filter((u) => u.role === "ADMIN");

  return (
    <div>
      <div className="header-row">
        <div>
          <h2>User Administration</h2>
          <span className="subtitle">
            Manage portal roles and team assignments — Admin · DGM · Account Manager
          </span>
        </div>
      </div>

      {error && (
        <div className="error-banner" style={{ marginBottom: "16px" }}>
          <span>{error}</span>
        </div>
      )}

      {/* Role hierarchy legend */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" }}>
        {[
          { role: "ADMIN", desc: "Full access to all features and users" },
          { role: "DGM", desc: "Sees team's customer records, manages account managers" },
          { role: "ACCOUNT_MANAGER", desc: "Sees only their own customer records" },
        ].map(({ role, desc }) => (
          <div key={role} style={{ display: "flex", alignItems: "center", gap: "8px", background: "#f8fafc", border: "1px solid var(--slate-200)", borderRadius: "8px", padding: "8px 14px" }}>
            <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "4px", ...ROLE_STYLE[role] }}>
              {ROLE_LABELS[role]}
            </span>
            <span style={{ fontSize: "12px", color: "var(--slate-500)" }}>{desc}</span>
          </div>
        ))}
      </div>

      <div className="table-wrapper">
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Verification</th>
                <th>Role</th>
                {isAdmin && <th>Assigned DGM</th>}
                <th>Joined</th>
                {isAdmin && <th style={{ textAlign: "right" }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="customer-name-cell">
                      <strong style={{ fontSize: "14px", color: "var(--slate-900)" }}>{u.fullName}</strong>
                      {u.email === user.email && (
                        <span style={{ color: "var(--slt-blue-700)", fontWeight: 700, fontSize: "11px" }}>
                          (You)
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontFamily: "ui-monospace, SFMono-Regular, monospace", fontSize: "13px", color: "var(--slate-700)" }}>
                      {u.email}
                    </span>
                  </td>
                  <td>
                    <span style={{
                      display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 700,
                      padding: "3px 10px", borderRadius: "var(--radius-full)",
                      background: u.enabled ? "var(--mobitel-green-50)" : "var(--warning-50)",
                      color: u.enabled ? "var(--mobitel-green-700)" : "var(--warning-700)",
                      border: `1px solid ${u.enabled ? "var(--mobitel-green-200)" : "var(--warning-100)"}`,
                    }}>
                      <span style={{ width: 6, height: 6, borderRadius: "50%", background: u.enabled ? "var(--mobitel-green-500)" : "var(--warning-500)" }} />
                      {u.enabled ? "Verified" : "Pending"}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: "11.5px", fontWeight: 700, padding: "3px 9px", borderRadius: "var(--radius-sm)", letterSpacing: "0.03em", ...ROLE_STYLE[u.role] }}>
                      {ROLE_LABELS[u.role] || u.role}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      {u.role === "ACCOUNT_MANAGER" ? (
                        <select
                          value={u.managerId || ""}
                          onChange={(e) => setManager(u, e.target.value || null)}
                          style={{ fontSize: "13px", padding: "4px 8px", borderRadius: "6px", border: "1px solid var(--slate-300)", color: "var(--slate-700)", background: "#fff", cursor: "pointer" }}
                        >
                          <option value="">— No DGM —</option>
                          {dgms.map((d) => (
                            <option key={d.id} value={d.id}>{d.fullName}</option>
                          ))}
                        </select>
                      ) : (
                        <span className="muted" style={{ fontSize: "13px" }}>—</span>
                      )}
                    </td>
                  )}
                  <td>
                    <span className="muted" style={{ fontSize: "13px" }}>
                      {new Date(u.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                    </span>
                  </td>
                  {isAdmin && (
                    <td>
                      <div className="actions" style={{ justifyContent: "flex-end", gap: "6px" }}>
                        {u.email !== user.email && u.enabled && (
                          <>
                            {u.role !== "ADMIN" && (
                              <button
                                type="button"
                                className="secondary-btn"
                                onClick={() => setRole(u, "ADMIN")}
                                style={{ fontSize: "11px", padding: "4px 10px", color: "var(--slt-blue-700)", borderColor: "var(--slt-blue-200)" }}
                              >
                                → Admin
                              </button>
                            )}
                            {u.role !== "DGM" && (
                              <button
                                type="button"
                                className="secondary-btn"
                                onClick={() => setRole(u, "DGM")}
                                style={{ fontSize: "11px", padding: "4px 10px", color: "var(--idc-cyan-800)", borderColor: "var(--idc-cyan-100)" }}
                              >
                                → DGM
                              </button>
                            )}
                            {u.role !== "ACCOUNT_MANAGER" && (
                              <button
                                type="button"
                                className="secondary-btn"
                                onClick={() => setRole(u, "ACCOUNT_MANAGER")}
                                style={{ fontSize: "11px", padding: "4px 10px" }}
                              >
                                → Acct Mgr
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 7 : 6} style={{ textAlign: "center", padding: "40px", color: "var(--slate-500)" }}>
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DGM Team Summary (admin only) */}
      {isAdmin && dgmUsers.length > 0 && (
        <div style={{ marginTop: "28px" }}>
          <h3 style={{ fontSize: "15px", fontWeight: 700, color: "var(--slate-800)", marginBottom: "12px" }}>DGM Team Overview</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "12px" }}>
            {dgmUsers.map((dgm) => {
              const members = accountManagers.filter((am) => am.managerId === dgm.id);
              return (
                <div key={dgm.id} style={{ background: "#fff", border: "1px solid var(--slate-200)", borderRadius: "10px", padding: "16px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 700, padding: "2px 8px", borderRadius: "4px", ...ROLE_STYLE["DGM"] }}>DGM</span>
                    <span style={{ fontWeight: 700, fontSize: "14px", color: "var(--slate-900)" }}>{dgm.fullName}</span>
                  </div>
                  {members.length === 0 ? (
                    <p style={{ fontSize: "12px", color: "var(--slate-400)", margin: 0 }}>No account managers assigned yet</p>
                  ) : (
                    <ul style={{ margin: 0, padding: "0 0 0 16px", fontSize: "13px", color: "var(--slate-600)" }}>
                      {members.map((am) => <li key={am.id}>{am.fullName}</li>)}
                    </ul>
                  )}
                </div>
              );
            })}
            {/* Unassigned account managers */}
            {accountManagers.filter((am) => !am.managerId).length > 0 && (
              <div style={{ background: "#fafafa", border: "1px dashed var(--slate-300)", borderRadius: "10px", padding: "16px" }}>
                <div style={{ fontWeight: 700, fontSize: "13px", color: "var(--slate-500)", marginBottom: "10px" }}>⚠ Unassigned</div>
                <ul style={{ margin: 0, padding: "0 0 0 16px", fontSize: "13px", color: "var(--slate-500)" }}>
                  {accountManagers.filter((am) => !am.managerId).map((am) => <li key={am.id}>{am.fullName}</li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
