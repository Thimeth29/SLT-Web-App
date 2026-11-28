import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, downloadFile } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useToast } from "../App.jsx";
import { CONTACT_TYPES, LOCATIONS, LOCATION_META, SERVICE_META, SERVICE_TYPES } from "../constants.js";

// Clean inline vector icons
function SearchIcon() {
  return (
    <svg className="search-icon" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
    </svg>
  );
}

function ExportIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2.755 0 5.455.232 8.083.678.533.09.917.556.917 1.096v1.044a2.25 2.25 0 01-.659 1.591l-5.432 5.432a2.25 2.25 0 00-.659 1.591v2.927a2.25 2.25 0 01-1.244 2.013L9.75 21v-6.568a2.25 2.25 0 00-.659-1.591L3.659 7.409A2.25 2.25 0 013 5.818V4.774c0-.54.384-1.006.917-1.096A48.32 48.32 0 0112 3z" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 14, height: 14 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 14, height: 14 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 12, height: 12 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
    </svg>
  );
}

export default function Customers() {
  const { isAdmin, canManageUsers } = useAuth();
  const { showToast } = useToast();
  const [q, setQ] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [organization, setOrganization] = useState("");
  const [accountManager, setAccountManager] = useState("");
  const [location, setLocation] = useState("");
  const [serviceType, setServiceType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [page, setPage] = useState(0);
  const [data, setData] = useState({ items: [], totalPages: 0, totalItems: 0 });
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [tableLoading, setTableLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Build query params based on current filter state
  const buildParams = useCallback(() => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (customerName.trim()) p.set("customerName", customerName.trim());
    if (organization.trim()) p.set("organization", organization.trim());
    if (accountManager.trim()) p.set("accountManager", accountManager.trim());
    if (location) p.set("location", location);
    if (serviceType) p.set("serviceType", serviceType);
    if (startDate) p.set("startDate", startDate);
    if (endDate) p.set("endDate", endDate);
    return p;
  }, [q, customerName, organization, accountManager, location, serviceType, startDate, endDate]);

  const load = useCallback(() => {
    setTableLoading(true);
    const p = buildParams();
    p.set("page", page);
    api("/customers?" + p.toString())
      .then((res) => {
        setData(res);
        setTableLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setTableLoading(false);
      });
  }, [buildParams, page]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const clearFilters = () => {
    setQ("");
    setCustomerName("");
    setOrganization("");
    setAccountManager("");
    setLocation("");
    setServiceType("");
    setStartDate("");
    setEndDate("");
    setPage(0);
    showToast("Filters reset to default view");
  };

  const handleCopy = (text, label) => {
    navigator.clipboard?.writeText(text);
    showToast(`${label} copied to clipboard`);
  };

  const handleExport = async () => {
    setExporting(true);
    setError("");
    showToast("Generating CSV export file...");
    try {
      const p = buildParams();
      await downloadFile("/customers/export?" + p.toString(), "slt_idc_customers_export.csv");
      showToast("Download completed successfully!");
    } catch (err) {
      setError(err.message || "Failed to export data");
    } finally {
      setExporting(false);
    }
  };

  const openDeleteModal = (c) => {
    setDeleteTarget(c);
    setDeleteConfirmText("");
    setError("");
  };

  const closeDeleteModal = () => {
    if (deleting) return;
    setDeleteTarget(null);
    setDeleteConfirmText("");
  };

  const confirmDelete = async (e) => {
    e.preventDefault();
    if (!deleteTarget || deleteConfirmText.trim() !== "confirm") return;
    setDeleting(true);
    try {
      await api("/customers/" + deleteTarget.id, { method: "DELETE" });
      showToast(`Customer "${deleteTarget.customerName}" deleted`);
      setDeleteTarget(null);
      setDeleteConfirmText("");
      load();
    } catch (err) {
      setError(err.message || "Failed to delete customer");
    } finally {
      setDeleting(false);
    }
  };

  const hasActiveFilters = Boolean(
    q || customerName || organization || accountManager || location || serviceType || startDate || endDate
  );

  // Count active filters
  const activeFiltersCount = [q, customerName, organization, accountManager, location, serviceType, startDate, endDate].filter(Boolean).length;

  // Calculate unique services count on current page
  const servicesOnPage = data.items.reduce((acc, curr) => acc + (curr.services?.length || 0), 0);

  return (
    <div>
      {/* Top Header Row */}
      <div className="header-row">
        <div>
          <h2>
            <span>{isAdmin ? "Enterprise Customer Directory" : "My Assigned Customers"}</span>
          </h2>
          <span className="subtitle">
            Manage SLTMobitel Data Center customer profiles, cloud subscriptions, and location contracts.
          </span>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="secondary-btn"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            <FilterIcon />
            <span>{showAdvanced ? "Hide Detailed Filters" : "Detailed Filters"}</span>
            {activeFiltersCount > 0 && (
              <span style={{ background: "var(--slt-blue-700)", color: "white", borderRadius: "10px", padding: "1px 6px", fontSize: "11px", fontWeight: 700 }}>
                {activeFiltersCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className="export-btn"
            disabled={exporting || data.totalItems === 0}
            onClick={handleExport}
            title={data.totalItems === 0 ? "No records to export" : "Export current view to Excel / CSV"}
          >
            <ExportIcon />
            <span>{exporting ? "Generating..." : "Export to CSV"}</span>
          </button>
        </div>
      </div>

      {/* Stats Overview Row — SLTMobitel Themed */}
      <div className="metrics-grid">
        <div className="metric-card blue">
          <div className="metric-data">
            <span className="metric-title">Enterprise Accounts</span>
            <span className="metric-value">{data.totalItems || 0}</span>
            <span className="metric-subtitle">
              <span className="pill-dot" style={{ background: "var(--slt-blue-700)" }}></span>
              Total registered clients
            </span>
          </div>
          <div className="metric-icon-box blue">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
          </div>
        </div>

        <div className="metric-card cyan">
          <div className="metric-data">
            <span className="metric-title">Current View</span>
            <span className="metric-value">{data.items.length || 0}</span>
            <span className="metric-subtitle">
              <span className="pill-dot" style={{ background: "var(--idc-cyan-600)" }}></span>
              Showing on page {page + 1}
            </span>
          </div>
          <div className="metric-icon-box cyan">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
        </div>

        <div className="metric-card green">
          <div className="metric-data">
            <span className="metric-title">IDC Active Subscriptions</span>
            <span className="metric-value">{servicesOnPage}</span>
            <span className="metric-subtitle">
              <span className="pill-dot" style={{ background: "var(--mobitel-green-500)" }}></span>
              Data center services active
            </span>
          </div>
          <div className="metric-icon-box green">
            <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
            </svg>
          </div>
        </div>
      </div>

      {/* Quick Location Pills Bar */}
      <div className="location-pills-bar">
        <span style={{ fontSize: "12.5px", fontWeight: 700, color: "var(--slate-500)", textTransform: "uppercase", letterSpacing: "0.04em", marginRight: "4px" }}>
          Location:
        </span>
        <button
          type="button"
          className={`location-pill ${location === "" ? "active" : ""}`}
          aria-pressed={location === ""}
          onClick={() => { setLocation(""); setPage(0); }}
        >
          All Locations
        </button>
        <button
          type="button"
          className={`location-pill ${location === "HEADQUARTERS" ? "active" : ""}`}
          aria-pressed={location === "HEADQUARTERS"}
          onClick={() => { setLocation("HEADQUARTERS"); setPage(0); }}
        >
          <span className="pill-dot" style={{ background: "var(--slt-blue-700)" }}></span>
          Headquarters
        </button>
        <button
          type="button"
          className={`location-pill ${location === "WELIKADA" ? "active cyan" : ""}`}
          aria-pressed={location === "WELIKADA"}
          onClick={() => { setLocation("WELIKADA"); setPage(0); }}
        >
          <span className="pill-dot" style={{ background: "var(--idc-cyan-500)" }}></span>
          Welikada IDC
        </button>
        <button
          type="button"
          className={`location-pill ${location === "PITIPANA" ? "active green" : ""}`}
          aria-pressed={location === "PITIPANA"}
          onClick={() => { setLocation("PITIPANA"); setPage(0); }}
        >
          <span className="pill-dot" style={{ background: "var(--mobitel-green-500)" }}></span>
          Pitipana Tier III
        </button>
      </div>

      {/* Filter Card */}
      <div className="filters-card">
        <div className="filters-primary">
          <div className="search-input-wrapper">
            <SearchIcon />
            <input
              aria-label="Search customer records"
              placeholder="Search by customer, organization, service ID, manager, or email..."
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
            />
          </div>

          <select
            value={serviceType}
            aria-label="Filter by service type"
            onChange={(e) => {
              setServiceType(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All Service Types</option>
            {Object.entries(SERVICE_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          {hasActiveFilters && (
            <button type="button" className="clear-btn" onClick={clearFilters} title="Reset all search filters">
              <ResetIcon />
              <span>Reset</span>
            </button>
          )}
        </div>

        {/* Collapsible Advanced Filters */}
        {showAdvanced && (
          <div className="filters-detailed">
            <div className="filter-group">
              <label>Customer Name</label>
              <input
                placeholder="e.g. Commercial Bank"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            <div className="filter-group">
              <label>Organization / Entity</label>
              <input
                placeholder="e.g. SLT Enterprise"
                value={organization}
                onChange={(e) => {
                  setOrganization(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            <div className="filter-group">
              <label>Account Manager</label>
              <input
                placeholder="e.g. Samantha"
                value={accountManager}
                onChange={(e) => {
                  setAccountManager(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            <div className="filter-group">
              <label>Created From</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            <div className="filter-group">
              <label>Created To</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(0);
                }}
              />
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="error-banner" style={{ marginBottom: "16px" }}>
          <span>{error}</span>
        </div>
      )}

      {/* Modern Data Table */}
      <div className="table-wrapper">
        {tableLoading && (
          <div className="table-loading-bar">
            <div className="table-loading-bar-fill"></div>
          </div>
        )}
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Customer & Organization</th>
                <th>Primary Contact</th>
                <th>Additional Contacts</th>
                <th>Services (ID & Type)</th>
                <th>Location</th>
                <th>Status</th>
                <th>Account Manager</th>
                {isAdmin && <th>Entered By</th>}
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((c) => {
                const locClass = c.location ? c.location.toLowerCase() : "headquarters";
                const statusKey = (c.approvalStatus || "APPROVED").toLowerCase();
                const statusLabel =
                  c.approvalStatus === "PENDING"
                    ? "Pending"
                    : c.approvalStatus === "REJECTED"
                      ? "Not Approved"
                      : "Approved";
                return (
                  <tr key={c.id}>
                    <td>
                      <div className="customer-name-cell">
                        <span className="customer-org">{c.organization}</span>
                        <span className="customer-title">{c.customerName}</span>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontWeight: 600 }}>{c.contactNumber}</span>
                        <button
                          type="button"
                          className="copy-mini-btn"
                          title="Copy Contact Number"
                          onClick={() => handleCopy(c.contactNumber, "Phone Number")}
                        >
                          <CopyIcon />
                        </button>
                      </div>
                      <div style={{ fontSize: "12px", color: "var(--slate-500)", marginTop: "2px" }}>
                        <a href={`mailto:${c.email}`} style={{ color: "inherit", textDecoration: "none" }}>
                          {c.email}
                        </a>
                      </div>
                    </td>
                    <td>
                      {c.contacts && c.contacts.length > 0 ? (
                        c.contacts.map((k, i) => (
                          <div key={i} style={{ fontSize: "12px", marginBottom: "3px" }}>
                            <strong>{k.name}</strong>{" "}
                            <span className="muted">({CONTACT_TYPES[k.type] || k.type})</span>
                          </div>
                        ))
                      ) : (
                        <span className="muted" style={{ fontSize: "12px" }}>—</span>
                      )}
                    </td>
                    <td>
                      <div className="tags">
                        {c.services.map((x) => {
                          const meta = SERVICE_META[x.serviceType] || { color: "blue", short: x.serviceType };
                          return (
                            <div key={x.serviceId} className="svc-item">
                              <span className="svc-id-box">
                                {x.serviceId}
                                <button
                                  type="button"
                                  className="copy-mini-btn"
                                  title="Copy Service ID"
                                  onClick={() => handleCopy(x.serviceId, "Service ID")}
                                >
                                  <CopyIcon />
                                </button>
                              </span>
                              <span className={`svc-tag ${meta.color}`}>
                                {SERVICE_TYPES[x.serviceType] || x.serviceType}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </td>
                    <td>
                      <span className={`location-badge ${locClass}`}>
                        <span className="location-dot"></span>
                        {LOCATIONS[c.location] || c.location}
                      </span>
                    </td>
                    <td>
                      <span
                        className={`approval-badge ${statusKey}`}
                        title={c.approvalStatus === "REJECTED" && c.approvalReason ? `Reason: ${c.approvalReason}` : statusLabel}
                      >
                        <span className="approval-dot"></span>
                        {statusLabel}
                      </span>
                      {c.approvalStatus === "REJECTED" && c.approvalReason && (
                        <div className="approval-reason-note">{c.approvalReason}</div>
                      )}
                    </td>
                    <td>
                      <span style={{ fontWeight: 600, color: "var(--slate-800)" }}>{c.accountManager}</span>
                    </td>
                    {isAdmin && (
                      <td>
                        <span title={c.ownerEmail} style={{ fontSize: "12.5px" }}>{c.ownerName}</span>
                      </td>
                    )}
                    <td>
                      <div className="actions" style={{ justifyContent: "flex-end" }}>
                        <Link to={"/customers/" + c.id} className="edit-link" title="Edit Customer Details">
                          <EditIcon />
                          <span>Edit</span>
                        </Link>
                        {canManageUsers && (
                          <button
                            type="button"
                            className="action-btn-danger"
                            onClick={() => openDeleteModal(c)}
                            title="Delete Customer Record"
                          >
                            <TrashIcon />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {data.items.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 9 : 8} style={{ textAlign: "center", padding: "56px 20px" }}>
                    <div style={{ maxWidth: "380px", margin: "0 auto", display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
                      <div style={{ width: 56, height: 56, borderRadius: "50%", background: "var(--slt-blue-50)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--slt-blue-700)" }}>
                        <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ width: 28, height: 28 }}>
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                        </svg>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: "16px", color: "var(--slate-800)" }}>
                        No Customer Records Found
                      </div>
                      <p style={{ margin: 0, fontSize: "13px", color: "var(--slate-500)", lineHeight: 1.5 }}>
                        {hasActiveFilters
                          ? "None of the records match your active search filters. Try clearing filters to see all accounts."
                          : "No customer records have been added yet."}
                      </p>
                      {hasActiveFilters ? (
                        <button type="button" className="secondary-btn" onClick={clearFilters} style={{ marginTop: "4px" }}>
                          Clear All Filters
                        </button>
                      ) : (
                        <Link to="/customers/new" className="export-btn" style={{ textDecoration: "none", marginTop: "4px", padding: "8px 16px", borderRadius: "8px" }}>
                          Add First Customer
                        </Link>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="pagination-bar">
          <span className="pagination-info">
            Showing <strong>{data.items.length}</strong> of <strong>{data.totalItems}</strong> enterprise records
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

      {/* AWS-Style Confirm Delete Modal */}
      {deleteTarget && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title" onClick={closeDeleteModal}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-danger-icon">
                <TrashIcon />
              </div>
              <div>
                <h3 id="delete-modal-title" style={{ margin: 0, fontSize: "17px", color: "var(--slate-900)" }}>
                  Delete Customer Record
                </h3>
                <p style={{ margin: "2px 0 0", fontSize: "12.5px", color: "var(--slate-500)" }}>
                  Permanent action — cannot be undone
                </p>
              </div>
            </div>

            <form onSubmit={confirmDelete}>
              <div className="modal-body">
                <p style={{ margin: "0 0 12px", fontSize: "13.5px", color: "var(--slate-700)", lineHeight: 1.5 }}>
                  You are about to permanently delete <strong>{deleteTarget.customerName}</strong>{" "}
                  ({deleteTarget.organization}) and all of its associated data center services and contacts.
                </p>
                <label className="modal-confirm-label" htmlFor="delete-confirm-input">
                  To confirm deletion, type <code>confirm</code> in the box below:
                </label>
                <input
                  id="delete-confirm-input"
                  type="text"
                  autoFocus
                  autoComplete="off"
                  placeholder="confirm"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  className="modal-confirm-input"
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="secondary-btn" onClick={closeDeleteModal} disabled={deleting}>
                  Cancel
                </button>
                <button
                  type="submit"
                  className="modal-delete-btn"
                  disabled={deleteConfirmText.trim() !== "confirm" || deleting}
                >
                  {deleting ? "Deleting..." : "Delete Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
