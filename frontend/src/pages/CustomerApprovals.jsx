import { useEffect, useState } from "react";
import { api } from "../api.js";
import { useToast } from "../App.jsx";
import { LOCATIONS } from "../constants.js";

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function CustomerApprovals() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workingId, setWorkingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState("");

  useEffect(() => {
    let active = true;
    api("/customers/approvals")
      .then((requests) => {
        if (active) setItems(requests);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message || "Could not load approval requests.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const decide = async (customer, decision, decisionReason = "") => {
    setError("");
    setWorkingId(customer.id);
    try {
      const result = await api(`/customers/approvals/${customer.id}/decision`, {
        method: "POST",
        body: { decision, reason: decisionReason },
      });
      setItems((current) => current.filter((item) => item.id !== customer.id));
      setRejectingId(null);
      setReason("");
      showToast(
        result.notificationWarning ||
          (decision === "APPROVE" ? "Customer record approved." : "Customer record rejected.")
      );
    } catch (requestError) {
      setError(requestError.message || "Could not save the approval decision.");
    } finally {
      setWorkingId(null);
    }
  };

  const reject = (event, customer) => {
    event.preventDefault();
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setError("Enter a reason before rejecting this customer.");
      return;
    }
    decide(customer, "REJECT", trimmedReason);
  };

  return (
    <div>
      <div className="header-row">
        <div>
          <h2>Customer Approvals</h2>
          <span className="subtitle">
            Review new customer submissions. Approved records become available in the customer directory.
          </span>
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert" style={{ marginBottom: "16px" }}>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <p className="muted" role="status">Loading approval requests…</p>
      ) : items.length === 0 ? (
        <div style={{
          background: "#fff",
          border: "1px solid var(--slate-200)",
          borderRadius: "var(--radius-lg)",
          color: "var(--slate-500)",
          padding: "36px 20px",
          textAlign: "center",
        }}>
          No customer records are waiting for approval.
        </div>
      ) : (
        <div className="table-wrapper">
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Customer Name</th>
                  <th>Customer Account Manager</th>
                  <th>Primary Contact</th>
                  <th>Branch / Location &amp; Services</th>
                  <th>Submitted By</th>
                  <th>Account Manager &amp; DGM</th>
                  <th>Submitted</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {items.map((customer) => (
                  <tr key={customer.id}>
                    <td>
                      <div className="customer-name-cell">
                        <strong className="customer-title">{customer.customerName}</strong>
                        <span className="customer-org">{customer.organization}</span>
                      </div>
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: "var(--slate-800)" }}>
                        {customer.accountManager || "—"}
                      </span>
                    </td>
                    <td>
                      <div>{customer.contactNumber}</div>
                      <a href={`mailto:${customer.email}`}>{customer.email}</a>
                    </td>
                    <td>
                      <div style={{ marginBottom: "6px" }}>
                        <span className={`location-badge ${(customer.location || "headquarters").toLowerCase()}`}>
                          <span className="location-dot"></span>
                          {LOCATIONS[customer.location] || customer.location}
                        </span>
                      </div>
                      <div className="tags">
                        {customer.services.map((service) => (
                          <span className="svc-item" key={service.serviceId}>
                            <span className="svc-id-box">{service.serviceId}</span>
                            <span>{service.serviceType}</span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, color: "var(--slate-800)" }}>{customer.ownerName}</div>
                      <div style={{ fontSize: "12px", marginBottom: "3px" }}>
                        <a href={`mailto:${customer.ownerEmail}`}>{customer.ownerEmail}</a>
                      </div>
                      {customer.ownerRole && (
                        <span className={`user-role-badge ${customer.ownerRole === "DGM" ? "dgm" : ""}`}>
                          {customer.ownerRole === "ACCOUNT_MANAGER" ? "Account Manager" : customer.ownerRole}
                        </span>
                      )}
                    </td>
                    <td>
                      <div style={{ fontSize: "12.5px", marginBottom: "6px" }}>
                        <span className="muted">Account Manager: </span>
                        {customer.ownerRole === "ACCOUNT_MANAGER" ? (
                          <div>
                            <strong>{customer.ownerName}</strong>
                            <div style={{ fontSize: "11.5px", color: "var(--slate-500)" }}>{customer.ownerEmail}</div>
                          </div>
                        ) : (
                          <strong>{customer.ownerName} ({customer.ownerRole})</strong>
                        )}
                      </div>
                      <div style={{ fontSize: "12.5px" }}>
                        <span className="muted">Assigned DGM: </span>
                        {customer.dgmName ? (
                          <div>
                            <strong>{customer.dgmName}</strong>
                            {customer.dgmEmail && (
                              <div style={{ fontSize: "11.5px", color: "var(--slate-500)" }}>{customer.dgmEmail}</div>
                            )}
                          </div>
                        ) : (
                          <span className="muted">Direct / Unassigned</span>
                        )}
                      </div>
                    </td>
                    <td>{formatDate(customer.createdAt)}</td>
                    <td style={{ minWidth: "230px" }}>
                      {rejectingId === customer.id ? (
                        <form onSubmit={(event) => reject(event, customer)}>
                          <label style={{ display: "block", marginBottom: "6px" }}>
                            Rejection reason
                            <textarea
                              required
                              maxLength={1000}
                              rows={3}
                              value={reason}
                              onChange={(event) => setReason(event.target.value)}
                              style={{ display: "block", marginTop: "5px", width: "100%" }}
                            />
                          </label>
                          <div style={{ display: "flex", gap: "8px" }}>
                            <button
                              type="submit"
                              className="action-btn-danger"
                              disabled={workingId === customer.id || !reason.trim()}
                            >
                              {workingId === customer.id ? "Rejecting…" : "Confirm rejection"}
                            </button>
                            <button
                              type="button"
                              className="secondary-btn"
                              disabled={workingId === customer.id}
                              onClick={() => {
                                setRejectingId(null);
                                setReason("");
                              }}
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="save-customer-btn"
                            disabled={workingId !== null}
                            onClick={() => decide(customer, "APPROVE")}
                          >
                            {workingId === customer.id ? "Approving…" : "Approve"}
                          </button>
                          <button
                            type="button"
                            className="action-btn-danger"
                            disabled={workingId !== null}
                            onClick={() => {
                              setRejectingId(customer.id);
                              setReason("");
                              setError("");
                            }}
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
