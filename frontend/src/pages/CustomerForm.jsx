import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { api } from "../api.js";
import { useAuth } from "../auth.jsx";
import { useToast } from "../App.jsx";
import { CONTACT_TYPES, LOCATION_META, LOCATIONS, SERVICE_META, SERVICE_TYPES } from "../constants.js";

const EMPTY = {
  accountManager: "",
  customerName: "",
  organization: "",
  contactNumber: "",
  email: "",
  services: [{ serviceId: "", serviceType: "" }],
  location: "PITIPANA", // Default to flagship Tier III
  contacts: [],
};

// SVG icons
function BackIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" style={{ width: 16, height: 16 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" style={{ width: 15, height: 15 }}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" style={{ width: 16, height: 16 }}>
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
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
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

    const requiredValues = [
      v.customerName,
      v.organization,
      v.accountManager,
      v.contactNumber,
      v.email,
      v.location,
      ...v.services.flatMap((service) => [service.serviceId, service.serviceType]),
      ...v.contacts.map((contact) => contact.name),
    ];
    if (!v.services.length || requiredValues.some((value) => !value?.trim())) {
      setError("Complete all required customer and service fields before submitting.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) {
      setError("Enter a valid customer email address.");
      return;
    }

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
      const saved = await api(id ? "/customers/" + id : "/customers", {
        method: id ? "PUT" : "POST",
        body,
      });
      showToast(
        id
          ? "Customer profile updated successfully!"
          : saved.approvalStatus === "APPROVED"
            ? "Customer profile created successfully!"
            : saved.notificationWarning || "Customer submitted for approval. Status: Pending."
      );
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
          <div style={{ marginBottom: "10px" }}>
            <Link to="/" className="secondary-btn" style={{ textDecoration: "none", display: "inline-flex" }}>
              <BackIcon />
              <span>Back to Customer Directory</span>
            </Link>
          </div>
          <h2>{id ? `Edit Customer: ${v.customerName || "Profile"}` : "Create Customer Profile"}</h2>
          <span className="subtitle">
            Register enterprise customer credentials, assign SLTMobitel Data Center services, and add facility contacts.
          </span>
        </div>
      </div>

      {error && (
        <div className="error-banner" role="alert" style={{ marginBottom: "18px" }}>
          <span>{error}</span>
        </div>
      )}

      <form
        onSubmit={submit}
        noValidate
        className="unified-form-card"
      >
        {/* Section 1: Customer Profile & Primary Facility */}
        <div className="form-section">
          <div className="section-header-branded">
            <div className="section-badge-icon blue">
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ width: 20, height: 20 }}>
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="section-title-wrap">
              <h3>Customer Profile & Primary Facility</h3>
              <span className="subtitle">General company information and primary SLTMobitel facility allocation</span>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label>Customer Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Commercial Bank of Ceylon PLC"
                value={v.customerName}
                onChange={(e) => setV({ ...v, customerName: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Organization / Entity *</label>
              <input
                type="text"
                required
                placeholder="e.g. SLT Enterprise Corporate"
                value={v.organization}
                onChange={(e) => setV({ ...v, organization: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Assigned Account Manager *</label>
              <input
                type="text"
                required
                placeholder="e.g. Samantha Perera"
                value={v.accountManager}
                onChange={(e) => setV({ ...v, accountManager: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Primary Contact Phone *</label>
              <input
                type="text"
                required
                placeholder="+94 77 123 4567"
                value={v.contactNumber}
                onChange={(e) => setV({ ...v, contactNumber: e.target.value })}
              />
            </div>

            <div className="form-field full">
              <label>Official Customer Email Address *</label>
              <input
                type="email"
                required
                placeholder="client.contact@company.lk"
                value={v.email}
                onChange={(e) => setV({ ...v, email: e.target.value })}
              />
            </div>

            {/* Interactive Location Choice Cards */}
            <div className="form-field full" style={{ marginTop: "6px" }}>
              <label id="location-selector-label">Select Data Center Facility Location *</label>
              <div className="location-selector-grid" role="radiogroup" aria-labelledby="location-selector-label">
                {Object.entries(LOCATION_META).map(([key, meta]) => {
                  const isSel = v.location === key;
                  return (
                    <label
                      key={key}
                      className={`location-choice-card ${isSel ? `selected ${meta.color}` : ""}`}
                    >
                      <input
                        type="radio"
                        name="customer-location"
                        value={key}
                        checked={isSel}
                        onChange={() => setV({ ...v, location: key })}
                      />
                      <div className="choice-top-row">
                        <span className={`choice-tag ${meta.color}`}>{meta.tag}</span>
                        {isSel && (
                          <svg fill="currentColor" viewBox="0 0 20 20" style={{ width: 16, height: 16, color: "var(--mobitel-green-600)" }}>
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                      <span className="choice-name">{meta.name}</span>
                      <span className="choice-desc">{meta.description}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Section 2: Data Center Services */}
        <div className="form-section">
          <div className="section-header-branded" style={{ justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: "14px" }}>
              <div className="section-badge-icon cyan">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ width: 20, height: 20 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <div className="section-title-wrap">
                <h3>Assigned Data Center Services ({v.services.length})</h3>
                <span className="subtitle">Specify each unique Service ID and corresponding SLTMobitel plan.</span>
              </div>
            </div>
            <button type="button" className="secondary-btn" onClick={addService}>
              <PlusIcon />
              <span>Add Service</span>
            </button>
          </div>

          <div className="dynamic-list">
            {v.services.map((x, i) => {
              const meta = SERVICE_META[x.serviceType];
              return (
                <div className="dynamic-item-card" key={i}>
                  <span className="dynamic-item-num">{i + 1}</span>
                  <input
                    required
                    placeholder="Service ID (e.g. SLT-COL-001, OS-WEL-102)"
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
                        {label} {SERVICE_META[k]?.category ? `(${SERVICE_META[k].category})` : ""}
                      </option>
                    ))}
                  </select>
                  {v.services.length > 1 && (
                    <button
                      type="button"
                      className="action-btn-danger"
                      onClick={() => removeService(i)}
                      title="Remove this service"
                    >
                      <TrashIcon />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Section 3: Additional Contacts */}
        <div className="form-section" style={{ borderBottom: "none" }}>
          <div className="section-header-branded" style={{ justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: "14px" }}>
              <div className="section-badge-icon green">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ width: 20, height: 20 }}>
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div className="section-title-wrap">
                <h3>Additional Stakeholder Contacts ({v.contacts.length})</h3>
                <span className="subtitle">Add technical escalation leads or administrative decision-makers.</span>
              </div>
            </div>
            <button type="button" className="secondary-btn" onClick={addContact}>
              <PlusIcon />
              <span>Add Contact</span>
            </button>
          </div>

          {v.contacts.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px", background: "#f8fafc", borderRadius: "var(--radius-lg)", border: "1.5px dashed var(--slate-300)" }}>
              <p className="muted" style={{ margin: "0 0 12px 0", fontSize: "13.5px" }}>
                No additional stakeholder contacts registered yet.
              </p>
              <button type="button" className="secondary-btn" onClick={addContact}>
                <PlusIcon />
                <span>Add Contact Person</span>
              </button>
            </div>
          ) : (
            <div className="dynamic-list">
              {v.contacts.map((c, i) => (
                <div className="dynamic-item-card" key={i}>
                  <span className="dynamic-item-num">{i + 1}</span>
                  <select
                    value={c.type}
                    onChange={(e) => setContact(i, { type: e.target.value })}
                    style={{ maxWidth: "220px" }}
                  >
                    {Object.entries(CONTACT_TYPES).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label} Contact
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Contact Full Name & Title"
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

        {/* Form Footer Actions */}
        <div className="form-footer-actions">
          <button type="button" className="secondary-btn" onClick={() => nav("/")}>
            Cancel
          </button>
          <button type="submit" className="save-customer-btn" disabled={saving}>
            <CheckIcon />
            <span>
              {saving
                ? id ? "Saving changes..." : isAdmin ? "Saving customer..." : "Submitting for approval..."
                : id ? "Update Customer Profile" : "Save Customer Profile"}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
