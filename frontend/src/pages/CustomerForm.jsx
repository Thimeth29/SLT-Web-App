import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { api } from "../api.js";
import { CONTACT_TYPES, LOCATIONS, SERVICE_TYPES } from "../constants.js";

const EMPTY = {
  accountManager: "",
  customerName: "",
  organization: "",
  contactNumber: "",
  email: "",
  services: [{ serviceId: "", serviceType: "" }],
  location: "",
  contacts: [],
};

// SVG icons
function BackIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 15, height: 15 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" style={{ width: 15, height: 15 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
    </svg>
  );
}

export default function CustomerForm() {
  const { id } = useParams();
  const nav = useNavigate();
  const [v, setV] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (id) {
      api("/customers/" + id)
        .then((c) => setV({ ...EMPTY, ...c }))
        .catch((e) => setError(e.message));
    }
  }, [id]);

  const addService = () =>
    setV({ ...v, services: [...v.services, { serviceId: "", serviceType: "" }] });

  const setService = (i, patch) =>
    setV({
      ...v,
      services: v.services.map((x, j) => (j === i ? { ...x, ...patch } : x)),
    });

  const removeService = (i) =>
    setV({ ...v, services: v.services.filter((_, j) => j !== i) });

  const addContact = () =>
    setV({ ...v, contacts: [...v.contacts, { type: "TECHNICAL", name: "" }] });

  const setContact = (i, patch) =>
    setV({
      ...v,
      contacts: v.contacts.map((c, j) => (j === i ? { ...c, ...patch } : c)),
    });

  const removeContact = (i) =>
    setV({ ...v, contacts: v.contacts.filter((_, j) => j !== i) });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    const body = {
      accountManager: v.accountManager,
      customerName: v.customerName,
      organization: v.organization,
      contactNumber: v.contactNumber,
      email: v.email,
      services: v.services.map((x) => ({
        serviceId: x.serviceId,
        serviceType: x.serviceType,
      })),
      location: v.location,
      contacts: v.contacts.map((c) => ({ type: c.type, name: c.name })),
    };

    try {
      await api(id ? "/customers/" + id : "/customers", {
        method: id ? "PUT" : "POST",
        body,
      });
      nav("/");
    } catch (err) {
      setError(err.message || "Failed to save customer");
      setSaving(false);
    }
  };

  return (
    <div className="form-shell">
      {/* Header with back button */}
      <div className="header-row">
        <div>
          <div style={{ marginBottom: "8px" }}>
            <Link to="/" className="secondary-btn" style={{ textDecoration: "none", display: "inline-flex" }}>
              <BackIcon />
              <span>Back to Directory</span>
            </Link>
          </div>
          <h2>{id ? `Edit Customer: ${v.customerName || "Record"}` : "Create Customer Profile"}</h2>
          <span className="subtitle">
            Configure primary customer credentials, data center service subscriptions, and points of contact.
          </span>
        </div>
      </div>

      {error && (
        <div className="error-banner" style={{ marginBottom: "18px" }}>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={submit} className="unified-form-card">
        {/* Section 1: General Info */}
        <div className="form-section">
          <div className="section-header">
            <h3>General Information</h3>
            <span className="subtitle">Basic company and account management details</span>
          </div>
          <div className="form-grid-2">
            <div className="form-field">
              <label>Customer Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Acme Corporation"
                value={v.customerName}
                onChange={(e) => setV({ ...v, customerName: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Organization / Entity *</label>
              <input
                type="text"
                required
                placeholder="e.g. SLT Enterprise"
                value={v.organization}
                onChange={(e) => setV({ ...v, organization: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Account Manager *</label>
              <input
                type="text"
                required
                placeholder="Manager name"
                value={v.accountManager}
                onChange={(e) => setV({ ...v, accountManager: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Data Center Location *</label>
              <select
                required
                value={v.location}
                onChange={(e) => setV({ ...v, location: e.target.value })}
              >
                <option value="">Select Location…</option>
                {Object.entries(LOCATIONS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label>Contact Phone Number *</label>
              <input
                type="text"
                required
                placeholder="+94 77 123 4567"
                value={v.contactNumber}
                onChange={(e) => setV({ ...v, contactNumber: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Email Address *</label>
              <input
                type="email"
                required
                placeholder="client@company.com"
                value={v.email}
                onChange={(e) => setV({ ...v, email: e.target.value })}
              />
            </div>
          </div>
        </div>

        {/* Section 2: Services */}
        <div className="form-section">
          <div className="section-header-row">
            <div>
              <h3>Assigned Data Center Services</h3>
              <span className="subtitle">Specify each Service ID and corresponding service plan.</span>
            </div>
            <button type="button" className="secondary-btn" onClick={addService}>
              <PlusIcon />
              <span>Add Service</span>
            </button>
          </div>

          <div className="dynamic-list">
            {v.services.map((x, i) => (
              <div className="dynamic-item-card" key={i}>
                <span className="dynamic-item-num">#{i + 1}</span>
                <input
                  required
                  placeholder="Service ID (e.g. DC-COL-001)"
                  value={x.serviceId}
                  onChange={(e) => setService(i, { serviceId: e.target.value })}
                />
                <select
                  required
                  value={x.serviceType}
                  onChange={(e) => setService(i, { serviceType: e.target.value })}
                >
                  <option value="">Select Service Type…</option>
                  {Object.entries(SERVICE_TYPES).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
                {v.services.length > 1 && (
                  <button
                    type="button"
                    className="action-btn-danger"
                    onClick={() => removeService(i)}
                    title="Remove Service"
                  >
                    <TrashIcon />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Additional Contacts */}
        <div className="form-section" style={{ borderBottom: "none" }}>
          <div className="section-header-row">
            <div>
              <h3>Additional Stakeholder Contacts</h3>
              <span className="subtitle">Add technical, administrative, billing, or escalation contacts.</span>
            </div>
            <button type="button" className="secondary-btn" onClick={addContact}>
              <PlusIcon />
              <span>Add Contact</span>
            </button>
          </div>

          {v.contacts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "28px", background: "var(--slate-50)", borderRadius: "var(--radius-md)", border: "1px dashed var(--slate-300)" }}>
              <p className="muted" style={{ margin: "0 0 10px 0", fontSize: "13.5px" }}>No additional contacts registered yet.</p>
              <button type="button" className="secondary-btn" onClick={addContact}>
                <PlusIcon />
                <span>Add Contact</span>
              </button>
            </div>
          ) : (
            <div className="dynamic-list">
              {v.contacts.map((c, i) => (
                <div className="dynamic-item-card" key={i}>
                  <span className="dynamic-item-num">#{i + 1}</span>
                  <select
                    value={c.type}
                    onChange={(e) => setContact(i, { type: e.target.value })}
                    style={{ maxWidth: "200px" }}
                  >
                    {Object.entries(CONTACT_TYPES).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Contact Full Name"
                    value={c.name}
                    onChange={(e) => setContact(i, { name: e.target.value })}
                  />
                  <button
                    type="button"
                    className="action-btn-danger"
                    onClick={() => removeContact(i)}
                    title="Remove Contact"
                  >
                    <TrashIcon />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Form Footer */}
        <div className="form-footer-actions">
          <button type="button" className="secondary-btn" onClick={() => nav("/")}>
            Cancel
          </button>
          <button type="submit" disabled={saving}>
            <CheckIcon />
            <span>{saving ? "Saving Changes..." : id ? "Update Customer" : "Save Customer"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
