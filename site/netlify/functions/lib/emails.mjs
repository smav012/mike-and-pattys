// Branded emails for the site's forms (catering, contact), sent by
// submission-created.mjs through Resend. Plain table layout with inline
// styles, which is what email apps (Gmail, Outlook, Apple Mail) render.
// Images are PNGs from site/static/email/, because Gmail won't show SVG.

const GREEN = '#074E44', MINT = '#C3E5DD', PAPER = '#E1F2ED', MUSTARD = '#E3B23A', MUTED = '#42655D';
const HEAD = "'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
const BODY = "'Helvetica Neue', Helvetica, Arial, sans-serif";

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// "2026-12-11" -> "Friday, December 11"
export function niceDate(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
  if (!m) return v || '';
  return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
}
// "07:30" -> "7:30 AM"
export function niceTime(v) {
  const m = /^(\d{1,2}):(\d{2})/.exec(v || '');
  if (!m) return v || '';
  const h = +m[1];
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`;
}
const firstName = n => String(n || '').trim().split(/\s+/)[0] || 'there';

// Label / value rows; empty values are left out.
function rows(pairs) {
  return pairs.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '').map(([k, v], i) => `
    <tr>
      <td style="padding:10px 0;${i ? 'border-top:1px solid #D5E7E1;' : ''}font:700 13px/1.4 ${HEAD};color:${MUTED};text-transform:uppercase;letter-spacing:.04em;width:38%;vertical-align:top">${esc(k)}</td>
      <td style="padding:10px 0;${i ? 'border-top:1px solid #D5E7E1;' : ''}font:400 15px/1.45 ${BODY};color:${GREEN};vertical-align:top">${v}</td>
    </tr>`).join('');
}
// "12 × Fancy, 6 × Classic" -> one line per item
function orderList(order) {
  const items = String(order || '').split(/,\s*/).filter(Boolean);
  if (!items.length) return '';
  return items.map(it => esc(it)).join('<br>');
}

function layout({ origin, preheader, title, intro, body, art }) {
  const img = p => `${origin}/email/${p}`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${PAPER}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}">
  <tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
      <tr><td style="background:${GREEN};padding:28px 28px 28px;border-radius:18px 18px 0 0">
        <img src="${img('pennant-mint.png')}" width="150" alt="Mike &amp; Patty's" style="display:block;border:0;width:150px;height:auto;margin:0 auto 36px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          <td style="vertical-align:middle">
            <h1 style="margin:0;font:700 26px/1.15 ${HEAD};color:${MINT};text-transform:uppercase;letter-spacing:.02em">${title}</h1>
            ${intro ? `<p style="margin:12px 0 0;font:400 16px/1.5 ${BODY};color:${MINT}">${intro}</p>` : ''}
          </td>
          ${art ? `<td width="84" style="width:84px;padding-left:16px;vertical-align:middle"><img src="${img(art)}" width="84" alt="" style="display:block;border:0;width:84px;height:auto"></td>` : ''}
        </tr></table>
      </td></tr>
      <tr><td style="background:#ffffff;padding:24px 28px 8px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}</table>
      </td></tr>
      <tr><td style="background:#ffffff;padding:20px 28px 26px;border-radius:0 0 18px 18px">
        <p style="margin:0;font:400 13px/1.5 ${BODY};color:${MUTED}"><strong style="color:${GREEN}">Mike &amp; Patty's</strong> · Breakfast &amp; Lunch since 2008 · <a href="${origin}/" style="color:${GREEN}">mikeandpattys.com</a></p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

// Catering request -> the catering team. Reply goes straight to the customer.
export function cateringTeam(d, origin) {
  const delivery = /deliver/i.test(d.fulfillment || '');
  const subject = d.subject && d.subject !== 'Catering request' ? d.subject
    : `Catering request: ${[d.name, niceDate(d.date_needed), d.location].filter(Boolean).join(', ')}`;
  const html = layout({
    origin, title: 'New catering request',
    preheader: `${d.name || 'Someone'} needs ${d.headcount ? d.headcount + ' people fed' : 'catering'} on ${niceDate(d.date_needed)}`,
    intro: `From ${esc(d.name)}${d.company ? ` at ${esc(d.company)}` : ''}. Reply to this email to answer them directly.`,
    body: rows([
      ['Date needed', esc(niceDate(d.date_needed))],
      ['Ready by', esc(niceTime(d.ready_by))],
      ['Pickup or delivery', esc(d.fulfillment)],
      ['Location', esc(d.location)],
      ['Delivery address', delivery ? esc(d.address) : ''],
      ['Headcount', esc(d.headcount)],
      ['Order', orderList(d.order)],
      ['Notes', esc(d.details).replace(/\n/g, '<br>')],
      ['Name', esc(d.name)],
      ['Company', esc(d.company)],
      ['Email', d.email ? `<a href="mailto:${esc(d.email)}" style="color:${GREEN}">${esc(d.email)}</a>` : ''],
      ['Phone', d.phone ? `<a href="tel:${esc(d.phone)}" style="color:${GREEN}">${esc(d.phone)}</a>` : ''],
    ]),
  });
  const text = [`New catering request from ${d.name || ''}${d.company ? ' (' + d.company + ')' : ''}`, '',
    `Date needed: ${niceDate(d.date_needed)}`, `Ready by: ${niceTime(d.ready_by)}`, `Pickup or delivery: ${d.fulfillment || ''}`,
    `Location: ${d.location || ''}`, delivery ? `Delivery address: ${d.address || ''}` : '', `Headcount: ${d.headcount || ''}`,
    `Order: ${d.order || ''}`, `Notes: ${d.details || ''}`, '', `Email: ${d.email || ''}`, `Phone: ${d.phone || ''}`].filter(l => l !== '').join('\n');
  return { subject, html, text };
}

// Catering request -> confirmation to the customer. Reply goes to the catering team.
export function cateringCustomer(d, origin) {
  const delivery = /deliver/i.test(d.fulfillment || '');
  const subject = "We got your catering request";
  const html = layout({
    origin, title: `Thanks, ${esc(firstName(d.name))}!`,
    preheader: `Your catering request for ${niceDate(d.date_needed)} is in. We'll confirm by email.`,
    intro: "Bring the crew, we'll bring the food. Your request is in and the team will confirm by email. Here's what you sent:",
    body: rows([
      ['Date needed', esc(niceDate(d.date_needed))],
      ['Ready by', esc(niceTime(d.ready_by))],
      [delivery ? 'Delivery' : 'Pickup', delivery ? `From ${esc(d.location)} to ${esc(d.address)}` : esc(d.location)],
      ['Headcount', esc(d.headcount)],
      ['Order', orderList(d.order)],
      ['Notes', esc(d.details).replace(/\n/g, '<br>')],
    ]) + `
    <tr><td colspan="2" style="padding:18px 0 4px;font:400 14px/1.5 ${BODY};color:${MUTED}">Need to change something? Just reply to this email. Changes and cancellations need 48 hours' notice.</td></tr>`,
  });
  const text = [`Thanks, ${firstName(d.name)}! Your catering request is in and the team will confirm by email.`, '',
    `Date needed: ${niceDate(d.date_needed)}`, `Ready by: ${niceTime(d.ready_by)}`,
    delivery ? `Delivery from ${d.location || ''} to ${d.address || ''}` : `Pickup at ${d.location || ''}`,
    `Headcount: ${d.headcount || ''}`, `Order: ${d.order || ''}`, d.details ? `Notes: ${d.details}` : '', '',
    "Need to change something? Reply to this email. Changes and cancellations need 48 hours' notice."].filter(l => l !== '').join('\n');
  return { subject, html, text };
}

// Wholesale inquiry -> the bakery/wholesale inbox. Reply goes to the sender.
export function wholesaleTeam(d, origin) {
  const subject = `Wholesale inquiry: ${d.company || d.name || 'the website'}`;
  const html = layout({
    origin, title: 'New wholesale inquiry',
    preheader: `${d.company || d.name || 'Someone'} is asking about wholesale`,
    intro: `From ${esc(d.name)}${d.company ? ` at ${esc(d.company)}` : ''}. Reply to this email to answer them directly.`,
    body: rows([
      ['Business', esc(d.company)],
      ['Name', esc(d.name)],
      ['Email', d.email ? `<a href="mailto:${esc(d.email)}" style="color:${GREEN}">${esc(d.email)}</a>` : ''],
      ['Phone', d.phone ? `<a href="tel:${esc(d.phone)}" style="color:${GREEN}">${esc(d.phone)}</a>` : ''],
      ['What they need', esc(d.details).replace(/\n/g, '<br>')],
      ['How often', esc(d.frequency)],
      ['Pickup or delivery', esc(d.fulfillment)],
    ]),
  });
  const text = [`New wholesale inquiry from ${d.name || ''}${d.company ? ' (' + d.company + ')' : ''}`, '',
    `Business: ${d.company || ''}`, `Email: ${d.email || ''}`, `Phone: ${d.phone || ''}`,
    `What they need: ${d.details || ''}`, `How often: ${d.frequency || ''}`,
    `Pickup or delivery: ${d.fulfillment || ''}`].filter(l => l !== '').join('\n');
  return { subject, html, text };
}

// Wholesale inquiry -> confirmation to the sender. Reply goes to the team.
export function wholesaleCustomer(d, origin) {
  const subject = 'We got your wholesale inquiry';
  const html = layout({
    origin, title: `Thanks, ${esc(firstName(d.name))}!`,
    preheader: "Your wholesale inquiry is in. The team will come back with pricing.",
    intro: "Your inquiry is in. The team will come back to you with pricing and what's possible at your volume. Here's what you sent:",
    body: rows([
      ['Business', esc(d.company)],
      ['What you need', esc(d.details).replace(/\n/g, '<br>')],
      ['How often', esc(d.frequency)],
      ['Pickup or delivery', esc(d.fulfillment)],
    ]) + `
    <tr><td colspan="2" style="padding:18px 0 4px;font:400 14px/1.5 ${BODY};color:${MUTED}">Need to add something? Just reply to this email.</td></tr>`,
  });
  const text = [`Thanks, ${firstName(d.name)}! Your wholesale inquiry is in.`, '',
    `Business: ${d.company || ''}`, `What you need: ${d.details || ''}`, `How often: ${d.frequency || ''}`,
    `Pickup or delivery: ${d.fulfillment || ''}`, '', 'Need to add something? Reply to this email.'].filter(l => l !== '').join('\n');
  return { subject, html, text };
}

// Contact form -> the team. Reply goes straight to the sender.
export function contactTeam(d, origin) {
  const subject = `${d.topic || 'Message'} from ${d.name || 'the website'}`;
  const html = layout({
    origin, title: 'New message from the website',
    preheader: String(d.message || '').slice(0, 90),
    intro: 'Reply to this email to answer them directly.',
    body: rows([
      ['Topic', esc(d.topic)],
      ['Name', esc(d.name)],
      ['Email', d.email ? `<a href="mailto:${esc(d.email)}" style="color:${GREEN}">${esc(d.email)}</a>` : ''],
      ['Message', esc(d.message).replace(/\n/g, '<br>')],
    ]),
  });
  const text = [`${d.topic || 'Message'} from ${d.name || ''} <${d.email || ''}>`, '', d.message || ''].join('\n');
  return { subject, html, text };
}
