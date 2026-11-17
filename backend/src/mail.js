import nodemailer from "nodemailer";
import { cfg } from "./config.js";

const transport = nodemailer.createTransport({
  host: cfg.mail.host, port: cfg.mail.port, secure: cfg.mail.secure,
  auth: cfg.mail.user ? { user: cfg.mail.user, pass: cfg.mail.pass } : undefined,
});

const send = (to, subject, text) => transport.sendMail({ from: cfg.mail.from, to, subject, text });

export const sendVerification = (to, token) =>
  send(to, "Verify your account", "Welcome! Click the link to verify your email (valid " + cfg.tokenHours + " hours):\n\n" + cfg.frontendUrl + "/verify?token=" + token);

export const sendReset = (to, token) =>
  send(to, "Reset your password", "Click the link to reset your password (valid " + cfg.tokenHours + " hours):\n\n" + cfg.frontendUrl + "/reset?token=" + token + "\n\nIgnore this email if you did not request it.");
