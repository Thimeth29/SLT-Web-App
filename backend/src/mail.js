import nodemailer from "nodemailer";
import { cfg } from "./config.js";

const transport = nodemailer.createTransport({
  host: cfg.mail.host, port: cfg.mail.port, secure: cfg.mail.secure,
  auth: cfg.mail.user ? { user: cfg.mail.user, pass: cfg.mail.pass } : undefined,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 20000,
});

const htmlWrap = (title, bodyHtml) => `<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#f0f4f8;font-family:Arial,Helvetica,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f4f8;padding:40px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,43,91,0.10);">
        <!-- Header -->
        <tr><td style="background:linear-gradient(135deg,#004b9e 0%,#003580 100%);padding:28px 36px;border-bottom:4px solid #38a825;">
          <div style="font-size:11px;font-weight:700;color:#38a825;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:4px;">Sri Lanka Telecom</div>
          <div style="font-size:20px;font-weight:800;color:#ffffff;letter-spacing:0.04em;">SLTMobitel Internet Data Center</div>
          <div style="font-size:12px;color:rgba(255,255,255,0.7);margin-top:4px;">Customer Portal — Automated Notification</div>
        </td></tr>
        <!-- Body -->
        <tr><td style="padding:36px 36px 28px;">
          ${bodyHtml}
        </td></tr>
        <!-- Footer -->
        <tr><td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 36px;text-align:center;">
          <p style="margin:0;font-size:11px;color:#94a3b8;">This is an automated message from the SLTMobitel IDC Customer Portal.<br>Please do not reply to this email. For support, contact your account manager.</p>
          <p style="margin:8px 0 0;font-size:11px;color:#cbd5e1;">© ${new Date().getFullYear()} Sri Lanka Telecom PLC. All rights reserved.</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

const send = (to, subject, text, html) =>
  transport.sendMail({ from: `"SLTMobitel IDC Portal" <${cfg.mail.from}>`, to, subject, text, html });

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

export const sendVerification = (to, token) => {
  const link = cfg.frontendUrl + "/verify?token=" + token;
  const text = `Welcome to SLTMobitel IDC Customer Portal!\n\nClick the link below to verify your email address (valid for ${cfg.tokenHours} hours):\n\n${link}\n\nIf you did not create an account, you can safely ignore this email.`;
  const html = htmlWrap("Verify Your Account", `
    <h2 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#1e293b;">Verify Your Email Address</h2>
    <p style="margin:0 0 20px;font-size:14px;color:#64748b;">Welcome to the SLTMobitel IDC Customer Portal. Please click the button below to verify your email address and activate your account.</p>
    <div style="background:#f0f7ff;border:1px solid #bfdbfe;border-radius:8px;padding:16px 20px;margin:0 0 24px;">
      <p style="margin:0;font-size:13px;color:#1e3a5f;font-weight:600;">⏱ This link expires in <strong>${cfg.tokenHours} hours</strong></p>
    </div>
    <div style="text-align:center;margin:0 0 28px;">
      <a href="${link}" style="display:inline-block;background:linear-gradient(135deg,#004b9e,#003580);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:15px;font-weight:700;letter-spacing:0.02em;">Verify My Account</a>
    </div>
    <p style="margin:0;font-size:12px;color:#94a3b8;text-align:center;">If the button doesn't work, copy and paste this link into your browser:<br><span style="color:#004b9e;word-break:break-all;">${link}</span></p>
  `);
  return send(to, "Verify your SLTMobitel IDC Portal account", text, html);
};

export const sendReset = (to, token) => {
  const link = cfg.frontendUrl + "/reset?token=" + token;
  const text = `SLTMobitel IDC Portal — Password Reset\n\nClick the link below to reset your password (valid for ${cfg.tokenHours} hours):\n\n${link}\n\nIf you did not request this, please ignore this email. Your password will not be changed.`;
  const html = htmlWrap("Reset Your Password", `
    <h2 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#1e293b;">Reset Your Password</h2>
    <p style="margin:0 0 20px;font-size:14px;color:#64748b;">We received a request to reset the password for your SLTMobitel IDC Portal account. Click the button below to choose a new password.</p>
    <div style="background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:16px 20px;margin:0 0 24px;">
      <p style="margin:0;font-size:13px;color:#9a3412;font-weight:600;">⏱ This link expires in <strong>${cfg.tokenHours} hours</strong></p>
    </div>
    <div style="text-align:center;margin:0 0 28px;">
      <a href="${link}" style="display:inline-block;background:linear-gradient(135deg,#004b9e,#003580);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:15px;font-weight:700;letter-spacing:0.02em;">Reset My Password</a>
    </div>
    <p style="margin:0 0 12px;font-size:13px;color:#64748b;text-align:center;">If you did not request a password reset, you can safely ignore this email.<br>Your account remains secure.</p>
    <p style="margin:0;font-size:12px;color:#94a3b8;text-align:center;">If the button doesn't work, copy and paste this link:<br><span style="color:#004b9e;word-break:break-all;">${link}</span></p>
  `);
  return send(to, "Reset your SLTMobitel IDC Portal password", text, html);
};

export const sendCustomerApprovalRequest = (to, customer) => {
  const link = cfg.frontendUrl + "/approvals";
  const text = [
    "A new customer record is waiting for review in the SLTMobitel IDC Customer Portal.",
    "",
    `Customer: ${customer.customerName}`,
    `Organization: ${customer.organization}`,
    `Submitted by: ${customer.ownerName} (${customer.ownerEmail})`,
    "",
    `Review the request in the portal: ${link}`,
  ].join("\n");
  const html = htmlWrap("Customer Approval Requested", `
    <h2 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#1e293b;">Customer Record Needs Review</h2>
    <p style="margin:0 0 20px;font-size:14px;color:#64748b;">A new customer profile is waiting for your decision. It will appear in the customer directory after approval.</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 24px;">
      <tr><td style="padding:9px 0;color:#64748b;font-size:13px;border-bottom:1px solid #e2e8f0;">Customer</td><td style="padding:9px 0;color:#1e293b;font-size:13px;font-weight:700;border-bottom:1px solid #e2e8f0;">${escapeHtml(customer.customerName)}</td></tr>
      <tr><td style="padding:9px 0;color:#64748b;font-size:13px;border-bottom:1px solid #e2e8f0;">Organization</td><td style="padding:9px 0;color:#1e293b;font-size:13px;border-bottom:1px solid #e2e8f0;">${escapeHtml(customer.organization)}</td></tr>
      <tr><td style="padding:9px 0;color:#64748b;font-size:13px;">Submitted by</td><td style="padding:9px 0;color:#1e293b;font-size:13px;">${escapeHtml(customer.ownerName)} (${escapeHtml(customer.ownerEmail)})</td></tr>
    </table>
    <div style="text-align:center;margin:0 0 8px;">
      <a href="${escapeHtml(link)}" style="display:inline-block;background:linear-gradient(135deg,#004b9e,#003580);color:#ffffff;text-decoration:none;padding:14px 36px;border-radius:8px;font-size:15px;font-weight:700;">Review in Portal</a>
    </div>
  `);
  return send(to, "Customer record awaiting approval", text, html);
};

export const sendCustomerApprovalOutcome = (to, customer, decision, reason) => {
  const approved = decision === "APPROVED";
  const subject = approved ? "Customer record approved" : "Customer record not approved";
  const text = approved
    ? `Your customer record "${customer.customerName}" has been approved and is now available in the customer directory.`
    : `Your customer record "${customer.customerName}" was not approved.\n\nReviewer note: ${reason}`;
  const html = htmlWrap(subject, `
    <h2 style="margin:0 0 8px;font-size:22px;font-weight:800;color:#1e293b;">${approved ? "Customer Record Approved" : "Customer Record Not Approved"}</h2>
    <p style="margin:0 0 16px;font-size:14px;color:#64748b;">${approved
      ? `Your customer record <strong>${escapeHtml(customer.customerName)}</strong> has been approved and is now available in the customer directory.`
      : `Your customer record <strong>${escapeHtml(customer.customerName)}</strong> was not approved.`}</p>
    ${approved ? "" : `<div style="background:#f0f7ff;border:1px solid #bfdbfe;border-radius:8px;padding:16px 20px;"><p style="margin:0;font-size:13px;color:#1e3a5f;"><strong>Reviewer note:</strong> ${escapeHtml(reason)}</p></div>`}
  `);
  return send(to, subject, text, html);
};
