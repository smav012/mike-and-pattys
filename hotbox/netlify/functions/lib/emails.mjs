// Branded emails for Hot Box's forms (contact, newsletter), sent by
// submission-created.mjs through Resend. Same shape as the M&P pair in
// site/netlify/functions/lib/emails.mjs -- plain table layout with inline
// styles, which is what Gmail, Outlook and Apple Mail actually render.
//
// The header art is a PNG, not the SVG the site uses: Gmail will not display
// SVG. hotbox/static/email/grill-white.png is rendered from
// static/brand/grill-white.svg at 2x (600x164, served at 300px).
//
// CONTRAST. White on Hot Box red measures 4.30:1, which is AA for LARGE text
// only (18.66px at bold weight). So the red header carries the logo and the
// title (26px/700) and nothing else -- the intro line lives in the white body
// as ink, 14.2:1. Do not move body copy onto the red, and never use Pink on
// Red: that is 2.79:1, under the floor at any size.

const RED = '#ee202e', INK = '#231f20', GREY = '#67686b', PAPER = '#fdedeb', RULE = '#f3d9d7';
// Lato is the site face but is not a mail-safe font; most clients fall through
// to Helvetica/Arial, which is the intended second choice.
const HEAD = "'Lato', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const BODY = "'Lato', 'Helvetica Neue', Helvetica, Arial, sans-serif";

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const firstName = n => String(n || '').trim().split(/\s+/)[0] || 'there';

// Label / value rows; empty values are left out.
function rows(pairs) {
  return pairs.filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '').map(([k, v], i) => `
    <tr>
      <td style="padding:10px 0;${i ? `border-top:1px solid ${RULE};` : ''}font:700 13px/1.4 ${HEAD};color:${GREY};text-transform:uppercase;letter-spacing:.06em;width:34%;vertical-align:top">${esc(k)}</td>
      <td style="padding:10px 0;${i ? `border-top:1px solid ${RULE};` : ''}font:400 15px/1.45 ${BODY};color:${INK};vertical-align:top">${v}</td>
    </tr>`).join('');
}

function layout({ origin, preheader, title, intro, body }) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:${PAPER}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}">
  <tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px">
      <tr><td style="background:${RED};padding:30px 28px 26px">
        <img src="${origin}/email/grill-white.png" width="300" alt="Hot Box" style="display:block;border:0;width:300px;max-width:100%;height:auto;margin:0 0 26px">
        <h1 style="margin:0;font:700 26px/1.15 ${HEAD};color:#ffffff;text-transform:uppercase;letter-spacing:.02em">${title}</h1>
      </td></tr>
      <tr><td style="background:#ffffff;padding:24px 28px 8px">
        ${intro ? `<p style="margin:0 0 18px;font:400 16px/1.5 ${BODY};color:${INK}">${intro}</p>` : ''}
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}</table>
      </td></tr>
      <tr><td style="background:#ffffff;padding:20px 28px 26px;border-top:1px solid ${RULE}">
        <p style="margin:0;font:400 13px/1.5 ${BODY};color:${GREY}"><strong style="color:${INK}">Hot Box</strong> &middot; South Shore bar pizza, Bow Market &middot; <a href="${origin}/" style="color:${RED}">eathotbox.com</a></p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

// Contact form -> the team. Reply goes straight to the sender.
export function contactTeam(d, origin) {
  const subject = `Message from ${d.name || 'the website'}`;
  const html = layout({
    origin, title: 'New message from the website',
    preheader: String(d.message || '').slice(0, 90),
    intro: 'Reply to this email to answer them directly.',
    body: rows([
      ['Name', esc(d.name)],
      ['Email', d.email ? `<a href="mailto:${esc(d.email)}" style="color:${RED}">${esc(d.email)}</a>` : ''],
      ['Message', esc(d.message).replace(/\n/g, '<br>')],
    ]),
  });
  const text = [`Message from ${d.name || ''} <${d.email || ''}>`, '', d.message || ''].join('\n');
  return { subject, html, text };
}

// Newsletter signup -> the team. There is no mailing list behind this form:
// the address lives in Netlify -> Forms and in this email, nowhere else. If a
// list is ever connected, this notification becomes redundant.
export function newsletterTeam(d, origin) {
  const subject = `Newsletter signup: ${d.email || 'unknown address'}`;
  const html = layout({
    origin, title: 'New newsletter signup',
    preheader: `${d.email || 'Someone'} signed up from the website`,
    intro: 'Someone signed up from the contact page. Add them wherever the list lives.',
    body: rows([
      ['Email', d.email ? `<a href="mailto:${esc(d.email)}" style="color:${RED}">${esc(d.email)}</a>` : ''],
    ]),
  });
  const text = `New newsletter signup: ${d.email || ''}`;
  return { subject, html, text };
}

// Contact form -> confirmation to the sender. Reply goes to the team.
export function contactCustomer(d, origin) {
  const subject = 'We got your message';
  const html = layout({
    origin, title: `Thanks, ${esc(firstName(d.name))}!`,
    preheader: 'Your message is in. Someone will get back to you.',
    intro: "Your message is in and someone will get back to you. Here's what you sent:",
    body: rows([
      ['Message', esc(d.message).replace(/\n/g, '<br>')],
    ]) + `
    <tr><td colspan="2" style="padding:18px 0 4px;font:400 14px/1.5 ${BODY};color:${GREY}">Need to add something? Just reply to this email.</td></tr>`,
  });
  const text = [`Thanks, ${firstName(d.name)}! Your message is in and someone will get back to you.`, '',
    d.message || '', '', 'Need to add something? Reply to this email.'].filter(l => l !== '').join('\n');
  return { subject, html, text };
}
