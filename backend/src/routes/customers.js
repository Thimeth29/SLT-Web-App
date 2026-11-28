import { Router } from "express";
import { logActivity } from "../audit.js";
import { LOCATIONS, SERVICE_TYPES } from "../config.js";
import { pool } from "../db.js";
import { EMAIL_RE, HttpError, require_, str, wrap } from "../http.js";
import { sendCustomerApprovalOutcome, sendCustomerApprovalRequest } from "../mail.js";

const router = Router();
const isAdmin = (u) => u.role === "ADMIN";
const isDgm = (u) => u.role === "DGM";
const canSeeAll = (u) => isAdmin(u) || isDgm(u);

const SELECT = `SELECT c.*, u.full_name AS owner_name, u.email AS owner_email, u.role AS owner_role,
  dgm.full_name AS dgm_name, dgm.email AS dgm_email
  FROM customers c
  JOIN users u ON u.id = c.owner_id
  LEFT JOIN users dgm ON dgm.id = COALESCE(c.approval_dgm_id, u.manager_id)`;

async function withTypes(rows) {
  if (!rows.length) return [];
  const [svcs] = await pool.query(
    "SELECT customer_id, service_id, service_type FROM customer_services WHERE customer_id IN (?) ORDER BY id",
    [rows.map((r) => r.id)]
  );
  const map = new Map();
  for (const t of svcs) {
    if (!map.has(t.customer_id)) map.set(t.customer_id, []);
    map.get(t.customer_id).push({ serviceId: t.service_id, serviceType: t.service_type });
  }
  const [contacts] = await pool.query(
    "SELECT customer_id, contact_type, name FROM customer_contacts WHERE customer_id IN (?) ORDER BY id",
    [rows.map((r) => r.id)]
  );
  const cmap = new Map();
  for (const c of contacts) {
    if (!cmap.has(c.customer_id)) cmap.set(c.customer_id, []);
    cmap.get(c.customer_id).push({ type: c.contact_type, name: c.name });
  }
  return rows.map((r) => ({
    id: r.id,
    accountManager: r.account_manager,
    customerName: r.customer_name,
    organization: r.organization,
    contactNumber: r.contact_number,
    email: r.email,
    services: map.get(r.id) || [],
    location: r.location,
    contacts: cmap.get(r.id) || [],
    ownerName: r.owner_name,
    ownerEmail: r.owner_email,
    ownerRole: r.owner_role || null,
    dgmName: r.dgm_name || null,
    dgmEmail: r.dgm_email || null,
    approvalStatus: r.approval_status,
    approvalReason: r.approval_decision_reason,
    approvalDecidedAt: r.approval_decided_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

function parse(body) {
  require_(body, ["accountManager", "customerName", "organization", "contactNumber", "email"]);
  if (!EMAIL_RE.test(str(body.email))) throw new HttpError(400, "email: must be a valid email address");
  if (!Array.isArray(body.services) || body.services.length === 0)
    throw new HttpError(400, "services: add at least one service");
  const services = body.services.map((x) => {
    if (!str(x?.serviceId)) throw new HttpError(400, "services: Service ID must not be blank");
    if (!SERVICE_TYPES.includes(x?.serviceType)) throw new HttpError(400, "services: invalid Service Type");
    return { serviceId: str(x.serviceId), serviceType: x.serviceType };
  });
  const ids = services.map((x) => x.serviceId.toLowerCase());
  if (new Set(ids).size !== ids.length) throw new HttpError(409, "Duplicate Service ID in this form");
  if (!LOCATIONS.includes(body.location)) throw new HttpError(400, "location: invalid value");
  const rawContacts = body.contacts ?? [];
  if (!Array.isArray(rawContacts)) throw new HttpError(400, "contacts: invalid value");
  const contacts = rawContacts.map((c) => {
    if (!["TECHNICAL", "ADMINISTRATIVE"].includes(c?.type)) throw new HttpError(400, "contacts: invalid contact type");
    if (!str(c?.name)) throw new HttpError(400, "contacts: name must not be blank");
    return { type: c.type, name: str(c.name) };
  });
  return {
    contacts,
    accountManager: str(body.accountManager),
    customerName: str(body.customerName),
    organization: str(body.organization),
    contactNumber: str(body.contactNumber),
    email: str(body.email),
    services,
    location: body.location,
  };
}

async function findAccessible(id, user) {
  let query, params;
  if (isAdmin(user)) {
    query = SELECT + " WHERE c.id = ? AND c.approval_status = 'APPROVED'";
    params = [id];
  } else if (isDgm(user)) {
    // DGM sees approved records owned by themselves or their account managers
    query = SELECT + " JOIN users ou ON ou.id = c.owner_id WHERE c.id = ? AND c.approval_status = 'APPROVED' AND (c.owner_id = ? OR ou.manager_id = ?)";
    params = [id, user.id, user.id];
  } else {
    // Account Manager sees their own records regardless of approval status
    query = SELECT + " WHERE c.id = ? AND c.owner_id = ?";
    params = [id, user.id];
  }
  const [rows] = await pool.query(query, params);
  if (!rows[0]) throw new HttpError(404, "Record not found");
  return rows[0];
}

async function saveServices(conn, id, services) {
  await conn.query("DELETE FROM customer_services WHERE customer_id = ?", [id]);
  await conn.query(
    "INSERT INTO customer_services (customer_id, service_id, service_type) VALUES ?",
    [services.map((x) => [id, x.serviceId, x.serviceType])]
  );
}

async function saveContacts(conn, id, contacts) {
  await conn.query("DELETE FROM customer_contacts WHERE customer_id = ?", [id]);
  if (contacts.length)
    await conn.query(
      "INSERT INTO customer_contacts (customer_id, contact_type, name) VALUES ?",
      [contacts.map((c) => [id, c.type, c.name])]
    );
}

const isDup = (e) => e?.code === "ER_DUP_ENTRY";

async function deliverNotifications(recipients, sendEmail, description, warningMessage) {
  if (!recipients.length) {
    console.error(`${description}: no active recipients were found`);
    return warningMessage;
  }

  const results = await Promise.allSettled(
    recipients.map((recipient) => Promise.resolve().then(() => sendEmail(recipient)))
  );
  const failures = results
    .map((result, index) => ({ result, recipient: recipients[index] }))
    .filter(({ result }) => result.status === "rejected");
  if (failures.length) {
    console.error(
      `${description}: email delivery failed for ${failures.map(({ recipient }) => recipient).join(", ")}`,
      failures.map(({ result }) => result.reason?.message || "Unknown email error")
    );
    return warningMessage;
  }
  return "";
}

function escapeLike(text) {
  return text.replace(/[%_\\]/g, "\\$&");
}

function buildFilter(req) {
  const where = [];
  const args = [];

  // Visibility filter based on role
  if (isAdmin(req.user)) {
    // Admin sees all approved records in the directory.
    where.push("c.approval_status = 'APPROVED'");
  } else if (isDgm(req.user)) {
    // DGM sees approved records owned by themselves or their ACCOUNT_MANAGERs
    where.push("c.approval_status = 'APPROVED'");
    where.push("(c.owner_id = ? OR EXISTS (SELECT 1 FROM users am WHERE am.id = c.owner_id AND am.manager_id = ?))");
    args.push(req.user.id, req.user.id);
  } else {
    // ACCOUNT_MANAGER sees all their own records with approval status (PENDING, APPROVED, REJECTED)
    where.push("c.owner_id = ?");
    args.push(req.user.id);
  }

  // General search keyword across all text fields
  const q = str(req.query.q);
  if (q) {
    const like = "%" + escapeLike(q) + "%";
    where.push(
      "(" +
        [
          "c.customer_name",
          "c.organization",
          "c.account_manager",
          "c.email",
          "c.contact_number",
        ]
          .map((f) => f + " LIKE ?")
          .join(" OR ") +
        " OR EXISTS (SELECT 1 FROM customer_services s WHERE s.customer_id = c.id AND s.service_id LIKE ?))"
    );
    args.push(...Array(6).fill(like));
  }

  // Specific filter: Customer Name
  const customerName = str(req.query.customerName);
  if (customerName) {
    where.push("c.customer_name LIKE ?");
    args.push("%" + escapeLike(customerName) + "%");
  }

  // Specific filter: Organization
  const organization = str(req.query.organization);
  if (organization) {
    where.push("c.organization LIKE ?");
    args.push("%" + escapeLike(organization) + "%");
  }

  // Specific filter: Account Manager
  const accountManager = str(req.query.accountManager);
  if (accountManager) {
    where.push("c.account_manager LIKE ?");
    args.push("%" + escapeLike(accountManager) + "%");
  }

  // Specific filter: Service ID
  const serviceId = str(req.query.serviceId);
  if (serviceId) {
    where.push("EXISTS (SELECT 1 FROM customer_services s WHERE s.customer_id = c.id AND s.service_id LIKE ?)");
    args.push("%" + escapeLike(serviceId) + "%");
  }

  // Specific filter: Location
  const location = str(req.query.location);
  if (location && LOCATIONS.includes(location)) {
    where.push("c.location = ?");
    args.push(location);
  }

  // Specific filter: Service Type
  const serviceType = str(req.query.serviceType);
  if (serviceType && SERVICE_TYPES.includes(serviceType)) {
    where.push(
      "EXISTS (SELECT 1 FROM customer_services t WHERE t.customer_id = c.id AND t.service_type = ?)"
    );
    args.push(serviceType);
  }

  // Specific filter: Date range (Created At)
  const startDate = str(req.query.startDate);
  if (startDate) {
    where.push("c.created_at >= ?");
    args.push(startDate + " 00:00:00");
  }
  const endDate = str(req.query.endDate);
  if (endDate) {
    where.push("c.created_at <= ?");
    args.push(endDate + " 23:59:59");
  }

  const clause = where.length ? " WHERE " + where.join(" AND ") : "";
  return { clause, args };
}

function toCsvField(val) {
  if (val === null || val === undefined) return '""';
  let s = String(val);
  if (/^[=+\-@]/.test(s) || /^\t/.test(s) || /^\r/.test(s)) s = "'" + s;
  s = s.replace(/"/g, '""');
  return `"${s}"`;
}

// GET /api/customers - List paginated
router.get("/", wrap(async (req, res) => {
  const { clause, args } = buildFilter(req);
  const size = Math.min(Math.max(parseInt(req.query.size) || 20, 1), 100);
  const page = Math.max(parseInt(req.query.page) || 0, 0);

  const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM customers c" + clause, args);
  const [rows] = await pool.query(
    SELECT + clause + " ORDER BY c.id DESC LIMIT ? OFFSET ?",
    [...args, size, page * size]
  );
  res.json({ items: await withTypes(rows), page, totalPages: Math.ceil(n / size), totalItems: n });
}));

// GET /api/customers/approvals - Pending customer records for Admins and assigned DGMs
router.get("/approvals", wrap(async (req, res) => {
  if (!isAdmin(req.user) && !isDgm(req.user)) {
    throw new HttpError(403, "Only admins and DGMs can review customer records");
  }
  const where = isAdmin(req.user)
    ? " WHERE c.approval_status = 'PENDING'"
    : " WHERE c.approval_status = 'PENDING' AND c.approval_dgm_id = ?";
  const params = isAdmin(req.user) ? [] : [req.user.id];
  const [rows] = await pool.query(
    SELECT + where + " ORDER BY c.created_at ASC, c.id ASC",
    params
  );
  res.json(await withTypes(rows));
}));

// POST /api/customers/approvals/:id/decision - Approve or reject a pending customer record
router.post("/approvals/:id/decision", wrap(async (req, res) => {
  if (!isAdmin(req.user) && !isDgm(req.user)) {
    throw new HttpError(403, "Only admins and DGMs can review customer records");
  }
  const decision = str(req.body?.decision).toUpperCase();
  if (!["APPROVE", "REJECT"].includes(decision)) {
    throw new HttpError(400, "decision: must be APPROVE or REJECT");
  }
  const reason = str(req.body?.reason);
  if (decision === "REJECT" && !reason) {
    throw new HttpError(400, "reason: required when rejecting a customer record");
  }
  if (reason.length > 1000) {
    throw new HttpError(400, "reason: must be 1000 characters or fewer");
  }

  const conn = await pool.getConnection();
  let customer;
  try {
    await conn.beginTransaction();
    const [rows] = await conn.query(
      `SELECT c.id, c.customer_name, c.approval_status, c.approval_dgm_id,
              u.email AS owner_email
       FROM customers c
       JOIN users u ON u.id = c.owner_id
       WHERE c.id = ?
       FOR UPDATE`,
      [req.params.id]
    );
    customer = rows[0];
    if (!customer) throw new HttpError(404, "Customer approval request not found");
    if (customer.approval_status !== "PENDING") {
      throw new HttpError(409, "This customer record has already been reviewed");
    }
    if (
      !isAdmin(req.user) &&
      String(customer.approval_dgm_id) !== String(req.user.id)
    ) {
      throw new HttpError(403, "Only the assigned DGM or an admin can review this record");
    }

    const status = decision === "APPROVE" ? "APPROVED" : "REJECTED";
    await conn.query(
      `UPDATE customers
       SET approval_status = ?, approval_decided_by = ?,
           approval_decision_reason = ?, approval_decided_at = UTC_TIMESTAMP()
       WHERE id = ?`,
      [status, req.user.id, decision === "REJECT" ? reason : null, customer.id]
    );
    await conn.commit();
    customer.approvalStatus = status;
    customer.approvalReason = decision === "REJECT" ? reason : "";
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }

  await logActivity({
    actor: req.user,
    action: customer.approvalStatus === "APPROVED" ? "CUSTOMER_APPROVED" : "CUSTOMER_REJECTED",
    targetType: "CUSTOMER",
    targetId: customer.id,
    details: `${customer.approvalStatus === "APPROVED" ? "Approved" : "Rejected"} customer "${customer.customer_name}" (submitted by ${customer.owner_email})${customer.approvalReason ? ` — Reason: ${customer.approvalReason}` : ""}`,
  });

  const notificationWarning = await deliverNotifications(
    [customer.owner_email],
    (recipient) => sendCustomerApprovalOutcome(
      recipient,
      { customerName: customer.customer_name },
      customer.approvalStatus,
      customer.approvalReason
    ),
    "Customer decision notification",
    "Decision saved, but the submitting user could not be notified by email."
  );
  res.json({
    approvalStatus: customer.approvalStatus,
    notificationWarning: notificationWarning || undefined,
  });
}));

// GET /api/customers/export - Export matching records as CSV / Excel
router.get("/export", wrap(async (req, res) => {
  const { clause, args } = buildFilter(req);
  const [rows] = await pool.query(SELECT + clause + " ORDER BY c.id DESC", args);
  const data = await withTypes(rows);
  const typeFilter = str(req.query.serviceType);
  const idFilter = str(req.query.serviceId).toLowerCase();

  const headers = [
    "Customer Name",
    "Organization",
    "Contact Number",
    "Technical Contacts",
    "Administrative Contacts",
    "Email Address",
    "Service ID",
    "Service Type",
    "Location",
    "Account Manager",
    ...(canSeeAll(req.user) ? ["Entered By (Name)", "Entered By (Email)"] : []),
    "Created At",
    "Updated At",
  ];

  const csvRows = [headers.map(toCsvField).join(",")];

  const fmt = (d) => new Date(d).toISOString().replace("T", " ").substring(0, 19);

  // One CSV row per service. If filtering by service type / ID, only matching services are exported.
  for (const item of data) {
    let services = item.services;
    if (typeFilter) services = services.filter((x) => x.serviceType === typeFilter);
    if (idFilter) services = services.filter((x) => x.serviceId.toLowerCase().includes(idFilter));
    for (const svc of services) {
      const row = [
        item.customerName,
        item.organization,
        item.contactNumber,
        item.contacts.filter((c) => c.type === "TECHNICAL").map((c) => c.name).join("; "),
        item.contacts.filter((c) => c.type === "ADMINISTRATIVE").map((c) => c.name).join("; "),
        item.email,
        svc.serviceId,
        svc.serviceType,
        item.location,
        item.accountManager,
        ...(canSeeAll(req.user) ? [item.ownerName, item.ownerEmail] : []),
        fmt(item.createdAt),
        fmt(item.updatedAt),
      ];
      csvRows.push(row.map(toCsvField).join(","));
    }
  }

  // Prepend UTF-8 BOM (\uFEFF) so Excel opens UTF-8 files seamlessly
  const csvContent = "\uFEFF" + csvRows.join("\r\n");
  const filename = `customers_export_${new Date().toISOString().substring(0, 10)}.csv`;

  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.send(csvContent);
}));

// GET /api/customers/:id
router.get("/:id", wrap(async (req, res) => {
  res.json((await withTypes([await findAccessible(req.params.id, req.user)]))[0]);
}));

// POST /api/customers
router.post("/", wrap(async (req, res) => {
  const c = parse(req.body);
  const autoApprove = isAdmin(req.user);
  const approvalStatus = autoApprove ? "APPROVED" : "PENDING";
  const conn = await pool.getConnection();
  let customerId;
  let recipients = [];
  try {
    await conn.beginTransaction();
    const [r] = await conn.query(
      `INSERT INTO customers
       (account_manager, customer_name, organization, contact_number, email, location, owner_id, approval_status, approval_dgm_id, approval_decided_by, approval_decided_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,${autoApprove ? "UTC_TIMESTAMP()" : "NULL"})`,
      [
        c.accountManager,
        c.customerName,
        c.organization,
        c.contactNumber,
        c.email,
        c.location,
        req.user.id,
        approvalStatus,
        autoApprove ? null : (req.user.managerId || null),
        autoApprove ? req.user.id : null,
      ]
    );
    customerId = r.insertId;
    await saveServices(conn, r.insertId, c.services);
    await saveContacts(conn, r.insertId, c.contacts);
    if (!autoApprove) {
      const [reviewers] = await conn.query(
        `SELECT email FROM users WHERE role = 'ADMIN' AND enabled = TRUE
         UNION
         SELECT email FROM users WHERE id = ? AND role = 'DGM' AND enabled = TRUE`,
        [req.user.managerId || null]
      );
      recipients = reviewers.map((reviewer) => reviewer.email);
    }
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw isDup(e) ? new HttpError(409, "Service ID already exists") : e;
  } finally {
    conn.release();
  }

  if (autoApprove) {
    await logActivity({
      actor: req.user,
      action: "CUSTOMER_CREATED",
      targetType: "CUSTOMER",
      targetId: customerId,
      details: `Created customer "${c.customerName}" (${c.organization}) at ${c.location} — auto-approved by Admin`,
    });
    return res.status(201).json({
      id: customerId,
      approvalStatus: "APPROVED",
    });
  }

  await logActivity({
    actor: req.user,
    action: "CUSTOMER_CREATED",
    targetType: "CUSTOMER",
    targetId: customerId,
    details: `Submitted customer "${c.customerName}" (${c.organization}) at ${c.location} for approval`,
  });

  const notificationWarning = await deliverNotifications(
    recipients,
    (recipient) => sendCustomerApprovalRequest(recipient, {
      customerName: c.customerName,
      organization: c.organization,
      ownerName: req.user.fullName,
      ownerEmail: req.user.email,
    }),
    "Customer approval request notification",
    "Customer is pending approval, but one or more reviewers could not be notified by email."
  );
  res.status(201).json({
    id: customerId,
    approvalStatus: "PENDING",
    notificationWarning: notificationWarning || undefined,
  });
}));

// PUT /api/customers/:id
router.put("/:id", wrap(async (req, res) => {
  const existing = await findAccessible(req.params.id, req.user);
  const c = parse(req.body);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query(
      "UPDATE customers SET account_manager=?, customer_name=?, organization=?, contact_number=?, email=?, location=? WHERE id=?",
      [c.accountManager, c.customerName, c.organization, c.contactNumber, c.email, c.location, existing.id]
    );
    await saveServices(conn, existing.id, c.services);
    await saveContacts(conn, existing.id, c.contacts);
    await conn.commit();
    await logActivity({
      actor: req.user,
      action: "CUSTOMER_UPDATED",
      targetType: "CUSTOMER",
      targetId: existing.id,
      details: `Updated customer "${c.customerName}" (${c.organization}) at ${c.location}`,
    });
    res.json((await withTypes([await findAccessible(existing.id, req.user)]))[0]);
  } catch (e) {
    await conn.rollback();
    throw isDup(e) ? new HttpError(409, "Service ID already exists") : e;
  } finally {
    conn.release();
  }
}));

// DELETE /api/customers/:id
router.delete("/:id", wrap(async (req, res) => {
  if (!canSeeAll(req.user)) throw new HttpError(403, "Only admins and DGMs can delete records");
  const c = await findAccessible(req.params.id, req.user);
  await pool.query("DELETE FROM customers WHERE id = ?", [c.id]);
  await logActivity({
    actor: req.user,
    action: "CUSTOMER_DELETED",
    targetType: "CUSTOMER",
    targetId: c.id,
    details: `Deleted customer "${c.customer_name}" (${c.organization})`,
  });
  res.status(204).end();
}));

export default router;
