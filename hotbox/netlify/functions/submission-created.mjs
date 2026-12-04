// Runs automatically after every verified (non-spam) Netlify Forms submission
// (the "submission-created" event) and sends branded emails through Resend.
// Ported from site/netlify/functions/submission-created.mjs -- same shape, two
// forms instead of three.
//
//   contact    -> the team (reply goes to the sender)
//                 + a confirmation to the sender (reply goes to the team)
//   newsletter -> the team (there is no mailing list behind this form)
//
// Netlify environment variables, on the HOT BOX site -- it is a separate
// Netlify site from mikeandpattys.com, so it does NOT inherit M&P's variables.
// RESEND_API_KEY has to be added there too or nothing is sent.
//
//   RESEND_API_KEY  required. From resend.com -> API Keys. Without it this
//                   function logs a warning and returns; submissions are still
//                   saved in Netlify -> Forms.
//   MAIL_FROM       optional. Default: Hot Box <team@mikeandpattys.com>
//                   The default deliberately uses the M&P domain because that
//                   is the one already verified in Resend. Resend will refuse
//                   to send from eathotbox.com until that domain is verified
//                   there -- once it is, set this to
//                   Hot Box <hello@eathotbox.com>. Reply-to is the sender
//                   either way, so this only affects the From line.
//   CONTACT_TO      optional. Default: hello@mabrands.co,hello@eathotbox.com
//   NEWSLETTER_TO   optional. Falls back to CONTACT_TO.
//   BCC             optional. Blind-copied on every email (QA; commas for
//                   several). Remove when done.
//
// A failed email is logged (Netlify -> Logs -> Functions) but never blocks the
// submission: it is still saved in Netlify -> Forms either way.
import { contactTeam, contactCustomer, newsletterTeam } from './lib/emails.mjs';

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

  // Both hello addresses, per Seena 2026-12-04. hello@eathotbox.com is printed
  // on the matchboxes but the mailbox itself is unverified -- if it bounces,
  // Resend logs it and hello@mabrands.co still receives the copy.
  const origin = (process.env.URL || 'https://www.eathotbox.com').replace(/\/$/, '');
  const from = process.env.MAIL_FROM || 'Hot Box <team@mikeandpattys.com>';
  const contactTo = list(process.env.CONTACT_TO || 'hello@mabrands.co,hello@eathotbox.com');
  const newsletterTo = list(process.env.NEWSLETTER_TO || '') .length
    ? list(process.env.NEWSLETTER_TO)
    : contactTo;
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || '');

  const jobs = [];
  if (form === 'contact') {
    jobs.push(['contact team', { from, to: contactTo, reply_to: validEmail ? d.email : undefined, ...contactTeam(d, origin) }]);
    if (validEmail) {
      jobs.push(['contact customer', { from, to: [d.email], reply_to: contactTo[0], ...contactCustomer(d, origin) }]);
    }
  } else if (form === 'newsletter') {
    jobs.push(['newsletter team', { from, to: newsletterTo, reply_to: validEmail ? d.email : undefined, ...newsletterTeam(d, origin) }]);
  } else {
    console.log('No emails set up for form', form);
  }

  for (const [label, msg] of jobs) {
    try { await send(msg); console.log('Sent', label, 'email for', form); }
    catch (e) { console.error('Failed', label, 'email for', form, '-', e.message); }
  }
  return { statusCode: 200 };
}
