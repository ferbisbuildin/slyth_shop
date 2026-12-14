import 'server-only';

import nodemailer from 'nodemailer';

/**
 * Transactional email over plain SMTP -- free with a Gmail account and an App
 * Password (Google Account → Security → 2-Step Verification → App passwords).
 * Gmail allows ~500 messages/day, plenty for a small store.
 *
 * Optional: with SMTP_USER / SMTP_PASS unset, sends are skipped with a log
 * line. Never throws -- an email failure must not fail the order behind it.
 */
let transport;
function getTransport() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return transport;
}

export async function sendEmail({ to, subject, text, replyTo }) {
  const t = getTransport();
  if (!t || !to) {
    console.info(`[email] skipped (not configured): ${subject}`);
    return false;
  }
  try {
    await t.sendMail({
      from: process.env.EMAIL_FROM || `Slyth <${process.env.SMTP_USER}>`,
      to,
      subject,
      text,
      ...(replyTo ? { replyTo } : {}),
    });
    return true;
  } catch (err) {
    console.error('[email] send failed:', err?.message ?? err);
    return false;
  }
}

/** Where store notifications go; defaults to the sending Gmail account. */
export function adminEmail() {
  return process.env.ADMIN_NOTIFY_EMAIL || process.env.SMTP_USER || null;
}
