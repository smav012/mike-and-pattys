// Runs automatically after every verified (non-spam) Netlify Forms submission
// (the "submission-created" event) and sends branded emails through Resend.
//
//   catering -> the catering team (reply goes to the customer)
//               + a confirmation to the customer (reply goes to the team)
//   contact  -> the team (reply goes to the sender)
//
// Netlify environment variables (Site configuration -> Environment variables):
//   RESEND_API_KEY  required. From resend.com -> API Keys.
//   MAIL_FROM       optional, catering emails. Default: Mike & Patty's <catering@mikeandpattys.com>
//   CONTACT_FROM    optional, contact emails. Default: Mike & Patty's <team@mikeandpattys.com>
//                   (works once mikeandpattys.com is verified in Resend; before
//                   that, use: Mike & Patty's <onboarding@resend.dev>, which can
//                   only send to the Resend account's own address)
//   CATERING_TO     optional. Default: catering@mikeandpattys.com (commas for several)
//   CONTACT_TO      optional. Default: team@mikeandpattys.com
//   WHOLESALE_TO    optional. Falls back to CONTACT_TO. Set this once the
//                   bakery's wholesale inbox is confirmed.
//   BCC             optional. Blind-copied on every email the site sends (for
//                   testing/QA; commas for several). Remove when done.
//
// A failed email is logged (Netlify -> Logs -> Functions) but never blocks the
// submission: it is still saved in Netlify -> Forms either way.
import { cateringTeam, cateringCustomer, contactTeam, wholesaleTeam, wholesaleCustomer } from './lib/emails.mjs';

const list = v => String(v || '').split(',').map(s => s.trim()).filter(Boolean);

async function send(msg) {
  const bcc = list(process.env.BCC);
  if (bcc.length) msg = { ...msg, bcc };
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(msg),
  });
  const body = await r.text();
  if (!r.ok) throw new Error(`Resend ${r.status}: ${body}`);
  return body;
}

export async function handler(event) {
  const { payload } = JSON.parse(event.body || '{}');
  const form = payload?.form_name, d = payload?.data || {};
  if (!process.env.RESEND_API_KEY) { console.warn('RESEND_API_KEY not set: no emails sent for', form); return { statusCode: 200 }; }

  const origin = (process.env.URL || 'https://www.mikeandpattys.com').replace(/\/$/, '');
  const from = process.env.MAIL_FROM || "Mike & Patty's <catering@mikeandpattys.com>";
  const contactFrom = process.env.CONTACT_FROM || process.env.MAIL_FROM || "Mike & Patty's <team@mikeandpattys.com>";
  const cateringTo = list(process.env.CATERING_TO || 'catering@mikeandpattys.com');
  const contactTo = list(process.env.CONTACT_TO || 'team@mikeandpattys.com');
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || '');

  const jobs = [];
  if (form === 'catering') {
    const team = cateringTeam(d, origin);
    jobs.push(['catering team', { from, to: cateringTo, reply_to: validEmail ? d.email : undefined, ...team }]);
    if (validEmail) {
      const cust = cateringCustomer(d, origin);
      jobs.push(['catering customer', { from, to: [d.email], reply_to: cateringTo[0], ...cust }]);
    }
  } else if (form === 'wholesale') {
    // WHOLESALE_TO is unset until the bakery's inbox is confirmed; until then
    // these land in the team inbox, where someone will see them.
    const wholesaleTo = list(process.env.WHOLESALE_TO || process.env.CONTACT_TO || 'team@mikeandpattys.com');
    jobs.push(['wholesale team', { from: contactFrom, to: wholesaleTo, reply_to: validEmail ? d.email : undefined, ...wholesaleTeam(d, origin) }]);
    if (validEmail) {
      jobs.push(['wholesale customer', { from: contactFrom, to: [d.email], reply_to: wholesaleTo[0], ...wholesaleCustomer(d, origin) }]);
    }
  } else if (form === 'contact') {
    jobs.push(['contact team', { from: contactFrom, to: contactTo, reply_to: validEmail ? d.email : undefined, ...contactTeam(d, origin) }]);
  } else {
    console.log('No emails set up for form', form);
  }

  for (const [label, msg] of jobs) {
    try { await send(msg); console.log('Sent', label, 'email for', form); }
    catch (e) { console.error('Failed', label, 'email for', form, '-', e.message); }
  }
  return { statusCode: 200 };
}
