// Uploads supabase/email-templates/*.html as the project's Auth email templates.
// Usage (PowerShell):
//   $env:SUPABASE_ACCESS_TOKEN="sbp_..."; node scripts/apply-email-templates.mjs lbkfqklrlvydvupeqycz
// Token: https://supabase.com/dashboard/account/tokens (delete it afterwards).
import { readFileSync } from 'node:fs';

const ref = process.argv[2];
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!ref || !token) {
  console.error('Usage: SUPABASE_ACCESS_TOKEN=... node scripts/apply-email-templates.mjs <project-ref>');
  process.exit(1);
}

// file -> Supabase template key
const MAP = {
  'confirm-signup': 'confirmation',
  invite: 'invite',
  'magic-link': 'magic_link',
  'email-change': 'email_change',
  'reset-password': 'recovery',
  reauthentication: 'reauthentication',
};

const body = {};
for (const [file, key] of Object.entries(MAP)) {
  const html = readFileSync(new URL(`../supabase/email-templates/${file}.html`, import.meta.url), 'utf8');
  const subject = html.match(/<!-- Subject: (.*?) -->/)?.[1];
  if (!subject) throw new Error(`${file}.html has no Subject comment`);
  body[`mailer_subjects_${key}`] = subject;
  body[`mailer_templates_${key}_content`] = html.replace(/^<!-- Subject: .*? -->\n/, '');
}

const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/config/auth`, {
  method: 'PATCH',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
console.log(res.ok ? `Updated ${Object.keys(MAP).length} email templates.` : `Failed: ${res.status} ${await res.text()}`);
process.exit(res.ok ? 0 : 1);
