/* Hot Box -- header bar + footer for the Square ordering site
 * ---------------------------------------------------------------------------
 * Served from the Hot Box Netlify site, loaded by a one-line tag in
 * Square -> Website settings -> Tracking tools -> Add custom header code:
 *
 *   <script src="https://www.eathotbox.com/square/header-bar.js" defer></script>
 *
 * Edit, commit, push. Netlify picks it up on deploy. Never re-pasted.
 * The custom header field only accepts <script>, <noscript> and <meta> as root
 * tags -- a <style> block is rejected with "Invalid HTML detected" -- and the
 * 2,000-character cap applies to the whole field. So all CSS is injected here.
 *
 * WHAT IT IS
 * Square runs ordering only, at order.eathotbox.com; everything else is the
 * Netlify site, www.eathotbox.com. This bar is a copy of that site's header
 * (hotbox/templates/base.html and the "Header" rules in
 * hotbox/static/css/site.css): red bar, ink underline, white wordmark on the
 * left, the same four links at 19px, the same ink "Order now" button, the same
 * 860px phone breakpoint. Keep the two in step.
 *
 * The links are hard-coded to the Netlify site, so editing or deleting pages
 * in Square cannot change what this bar shows. That also fixes a live problem:
 * Square's own nav still points at /s/order, /south-shore-bar-pizza,
 * /about-us and /faq, which exist only as redirects on www -- not on this
 * host, where they 404. Hiding Square's header retires those links.
 *
 * All sizes are in px: Square's root font size is not the site's 16px, so the
 * site's rem values are converted here (1rem = 16px).
 *
 * HOW THIS DIFFERS FROM MIKE & PATTY'S header-bar.js
 * That file is the parent of this one, but three of its biggest pieces are
 * deliberately absent, each for a reason checked live on 2026-12-04:
 *
 *  1. NO SHOP LIST. Hot Box is one location (Bow Market), so M&P's picker,
 *     its veil and PICK_SHOPS are all gone: there is nothing to choose
 *     between. The STRIP is ported (M&P's .strip), because fulfilment state
 *     still has to be said in the site's own voice -- Square's own
 *     "Pickup from ... Change" row is hidden and ours stands in.
 *     Square's first-visit "Select location" popup IS intercepted, but by
 *     auto-confirming the single shop rather than by standing in front of it.
 *     It is never suppressed: its Delivery tab is the only way to order
 *     delivery on this site (checked live -- it opens a real address form),
 *     so the strip carries a Pickup | Delivery switch that reopens it.
 *  2. NO SEARCH HANDOFF. On M&P's Square site the search field is rendered
 *     inside the sticky bar, so hiding that bar hides search, and the button
 *     needs an un-hide / click / re-hide dance. Here the search button is
 *     button[aria-label="Search"] inside the ordering grid
 *     (.grid-content.has-search), OUTSIDE both <header> and the sticky bar --
 *     verified at 1214px and at 375px with touch emulation. Hiding Square's
 *     header leaves it visible and clickable, so there is nothing to hand off.
 *     If a future Square theme moves it into the sticky bar, port M&P's
 *     openSquareSearch() back; do not guess that it is already broken.
 *  3. NO SCROLL-UP MODE. The site's own header is position:sticky, so this bar
 *     is simply pinned. M&P's SHOW_AFTER / UP_TRIGGER / DOWN_HIDE accumulator
 *     has no counterpart here.
 *
 * WHY IT EXISTS
 * Square's <header> is position:static, so scrolling never brings the brand
 * back, and Square also ships .w-block-background.bg-sticky -- a 60px category
 * bar pinned at top:0. Measured on 2026-12-04 it is present at 1214px on a
 * non-touch desktop AND at 375px with touch emulation, parked at
 * top:calc(-60px - 12px - var(--space-x2)) (= -88px) and sliding to 0 on
 * scroll up. Two bars cannot both own the top of the screen, so it is hidden.
 * Unlike M&P's, hiding it costs nothing: nothing we need lives inside it.
 */
(function () {
  'use strict';

  var SITE  = 'https://www.eathotbox.com';
  // On this Square site the homepage IS the ordering page, so "Order now"
  // points at the current host's root, not at SITE.
  var ORDER = '/';

  // Same links, same order as the site's header (content/site.json: nav).
  var LINKS = [
    ['Menu',       '/menu/'],
    ['About',      '/about/'],
    ['Rewards',    '/rewards/'],
    ['Gift cards', '/gift-cards/']
  ];

  var BAR_H = 80, BAR_H_SM = 72;   // site.css --header-h is 5rem = 80px
  var STRIP_H = 44;                // the pickup strip under the bar
  var MOBILE_MAX = 860;            // the site's header breakpoint (site.css)

  // Square's own header CTA reads "ORDER ONLINE NOW" and the editor gives no
  // way to shorten it. Set to '' to leave Square's wording alone.
  var SQUARE_CTA_TEXT = 'Order Online';
  var OPTIMISE_IMAGES = true;

  var SQ_STICKY = '.w-block-background.bg-sticky';
  // Square's pickup/delivery popup. We restyle it AND open it on demand from
  // the strip's "Pickup / Delivery" switcher (openFulfilment below). It is the
  // only route to delivery on this site -- checked on the live site, the
  // Delivery tab opens a real "Enter delivery address" form -- so it must not
  // simply be suppressed, however pointless a LOCATION picker is for one shop.
  var SQ_DLG = '[role=dialog]:has(.select-location-modal,.modal__fixed-height,.fulfillment-modal__header)';

  // Brand palette (hotbox/static/css/site.css :root).
  var RED = '#ee202e', INK = '#231f20', PAPER = '#fce2e0';
  var FOOT_DIM = '#cfcdce', FOOT_LINK = '#e6e4e5', FOOT_LEGAL = '#b9b7b8';

  // CONTRAST, measured against Hot Box red:
  //   white 4.30:1  -- AA for LARGE text only (>=18.66px bold / 24px regular)
  //   ink   3.79:1  -- never for text; fine as a button FIELD (UI is 3:1)
  //   pink  2.79:1  -- never, at any size
  // So: the nav links are 19px/900 (large, compliant) and the "Order now"
  // button is an INK field with white type on it (white on ink is 14.6:1).
  // Do not shrink the nav links and do not make them pink.
  var DISPLAY = '"Lato","Helvetica Neue",Arial,sans-serif';
  var BODY    = '"Lato",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif';

  // hotbox/static/brand/wordmark-white.svg, inlined (no extra request, no
  // Square upload -- Square rejects .svg uploads) and drawn in currentColor so
  // it follows the bar. Illustrator gives every export the same .cls-N names,
  // so the classes are stripped rather than carried in and collided with.
  var WORDMARK = '<svg viewBox="0 0 610.41 113.55" aria-hidden="true" focusable="false">' +
    '<g fill="currentColor"><g><path d="M365.77,56.57c-.24-.12-.24-.45,0-.57,7.67-3.93,11.01-10.32,11.01-19.39,0-17.67-13.62-24.4-31.55-24.4h-35.22c-1.55,0-2.8,1.25-2.8,2.8V102.23c0,1.36,1.1,2.47,2.47,2.47h40.27c17.93,0,29.8-9.71,29.8-26.16,0-11.07-5.41-17.76-13.97-21.97Zm-29.31-22.69c0-.36,.29-.65,.65-.65h2.86c5.39,0,7.55,2.56,7.55,7.15s-2.16,7.28-7.55,7.28h-2.55c-.53,0-.95-.43-.95-.95v-12.83Zm3.64,49.24h-2.69c-.52,0-.95-.42-.95-.95v-14.57c0-.36,.3-.66,.66-.66h2.98c5.8,0,9.17,2.43,9.17,8.09s-3.37,8.09-9.17,8.09Z"/><path d="M483.07,58.45c0,23.6-16.85,48.41-49.62,48.41s-49.62-24.81-49.62-48.41,16.85-48.4,49.62-48.4,49.62,24.81,49.62,48.4Zm-69.98,0c0,10.79,7.55,21.17,20.36,21.17s20.36-10.38,20.36-21.17-7.55-21.17-20.36-21.17-20.36,10.38-20.36,21.17Z"/><path d="M497.82,56.05l-20.64-41.4c-.56-1.12,.15-2.46,1.39-2.63h0c2.87-.39,5.75-.61,8.64-.66l1.18-.02c11.71-.16,21.13,5.72,25.07,15.97l3.3,8.6c.11,.29,.52,.29,.63,0l3.91-10.47c3.41-9.13,11.61-14.45,22.15-14.23h.94c2.96,.04,5.92,.25,8.85,.63l1.21,.16c1.41,.1,2.27,1.59,1.65,2.86l-20.07,41.38c-.23,.46-.22,1.01,.01,1.47l22.49,44.47c.57,1.12-.09,2.47-1.32,2.71h0c-3.04,.6-6.14,.89-9.24,.88h-1.41c-2.22-.01-4.45-.16-6.63-.57-8.13-1.55-15.03-5.94-18.05-13.73l-5.16-13.3c-.11-.29-.52-.29-.63,0l-4.1,11.24c-3.78,10.34-13.84,16.42-24.91,16.17h0c-3.18-.07-6.36-.29-9.53-.66l-.17-.02c-1.39-.16-2.2-1.65-1.58-2.91l22.01-44.91c.16-.33,.16-.71,0-1.04Z"/></g><g><path d="M43.35,104.51V39.2c0-15.22,11.74-27.86,26.92-28.98h0c1.26-.09,2.34,.91,2.34,2.17v30.56c0,.44,.36,.8,.8,.8h15.94c.44,0,.8-.36,.8-.8v-8c0-12.83,9.9-23.48,22.69-24.42l4.23-.31c1.26-.09,2.34,.91,2.34,2.17V77.71c0,15.22-11.74,27.86-26.92,28.97h0c-1.26,.09-2.34-.91-2.34-2.17v-33.53c0-.44-.36-.8-.8-.8h-15.94c-.44,0-.8,.36-.8,.8v6.73c0,15.22-11.74,27.86-26.92,28.98h0c-1.26,.09-2.34-.91-2.34-2.17Z"/><path d="M224.29,58.45c0,23.6-16.85,48.41-49.62,48.41s-49.62-24.81-49.62-48.41,16.85-48.4,49.62-48.4,49.62,24.81,49.62,48.4Zm-69.98,0c0,10.79,7.55,21.17,20.36,21.17s20.36-10.38,20.36-21.17-7.55-21.17-20.36-21.17-20.36,10.38-20.36,21.17Z"/><path d="M293.64,11.2l-39.09,.23c-14.85,0-27.72,10.29-30.99,24.78-.3,1.33,.67,2.45,2.03,2.45l18.4-.23c.37,0,.67,.3,.67,.67V103.62c0,1.21,1.03,2.16,2.23,2.07h0c14.93,0,27.03-12.1,27.03-27.03V38.76c0-.18,.15-.32,.33-.33,12.76-.18,23.05-10.57,23.05-23.37v-.2c0-2.02-1.64-3.66-3.66-3.66Z"/></g></g></svg>';

  // The grill lettering is 118KB, far too big to inline; it is referenced from
  // the Netlify site instead. 626x170, sized by WIDTH (see site.css).
  var GRILL = SITE + '/brand/grill-white.svg';

  // Line icons, drawn in currentColor at stroke-width 1.75 like the site's.
  var ICONS = {
    bag: '<path d="M6 7h12l-1 13H7L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/>'
  };
  function icon(name) {
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + ICONS[name] + '</svg>';
  }

  var bar = null, foot = null;

  // Outbound tracking. order.eathotbox.com already carries GTM-NLG2FVX8, and
  // the container holds a Custom Event trigger on hb_link_click. So this
  // PUSHES TO THE EXISTING dataLayer and never loads a tag of its own --
  // a second gtag loader on a Square page double-counts pageviews.
  function track(name, url) {
    try {
      (window.dataLayer = window.dataLayer || []).push({
        event: 'hb_link_click', link_name: name, destination_url: url
      });
    } catch (e) {}
  }

  function build() {
    if (document.getElementById('hb-nav')) return;
    var doc = document;

    // Lato, the site's face. Square's theme does not load it.
    if (!doc.querySelector('link[href*="family=Lato"]')) {
      var pre = doc.createElement('link');
      pre.rel = 'preconnect'; pre.href = 'https://fonts.gstatic.com'; pre.crossOrigin = '';
      doc.head.appendChild(pre);
      var font = doc.createElement('link');
      font.rel = 'stylesheet';
      font.href = 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&display=swap';
      doc.head.appendChild(font);
    }

    var style = doc.createElement('style');
    style.textContent = [
      // ---- the bar ------------------------------------------------------
      '#hb-nav{position:fixed;top:0;left:0;right:0;z-index:99999;margin:0;background:' + RED + ';color:#fff;',
        'border-bottom:3px solid ' + INK + ';text-align:left}',
      '#hb-nav,#hb-nav *{box-sizing:border-box}',
      'body{padding-top:' + BAR_H + 'px!important}',

      // site.css: .wrap
      '#hb-nav .wrap{max-width:1344px;margin:0 auto;padding:0 clamp(24px,5vw,64px)}',
      '#hb-nav .bar{display:grid;grid-template-columns:auto 1fr auto;align-items:center;',
        'gap:clamp(16px,3vw,32px);min-height:' + BAR_H + 'px}',
      '#hb-nav .logo{order:-1;display:block;min-width:0;color:#fff;line-height:0;text-decoration:none}',
      '#hb-nav .logo svg{display:block;width:clamp(110px,13vw,156px);height:auto}',
      '#hb-nav a{text-decoration:none}',

      // .site-nav: 19px/900 uppercase, 3px underline on hover
      '#hb-nav .nav{display:flex;align-items:center;justify-self:end;flex-wrap:nowrap;',
        'gap:clamp(12px,1.6vw,24px);margin:0;padding:0}',
      '#hb-nav .nav a{font:900 19px/1.2 ' + DISPLAY + ';text-transform:uppercase;letter-spacing:.03em;',
        'color:#fff;padding:4px 0;border-bottom:3px solid transparent;white-space:nowrap}',
      '#hb-nav .nav a:hover{border-bottom-color:#fff}',

      // .actions, .btn-primary on the red bar (ink field, white type)
      '#hb-nav .actions{display:flex;align-items:center;justify-self:end;gap:4px}',
      '#hb-nav .icon-btn{display:inline-grid;place-items:center;width:44px;height:44px;margin:0;padding:0;',
        'background:none;border:0;border-radius:0;color:#fff;cursor:pointer}',
      '#hb-nav .icon-btn:hover{color:' + INK + '}',
      '#hb-nav .icon{display:block;width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.75;',
        'stroke-linecap:round;stroke-linejoin:round}',
      '#hb-nav .btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;',
        'margin:0 0 0 8px;padding:10px 18px;border:2px solid ' + INK + ';border-radius:0;background:' + INK + ';',
        'color:#fff;font:900 14px/1 ' + DISPLAY + ';text-transform:uppercase;letter-spacing:.04em;',
        'white-space:nowrap;transition:background .15s,color .15s,border-color .15s}',
      '#hb-nav .btn:hover,#hb-nav .btn:focus-visible{background:#fff;border-color:#fff;color:' + INK + '}',
      '#hb-nav a:focus-visible,#hb-nav button:focus-visible{outline:3px solid #fff;outline-offset:2px}',

      // Cart count, copied from Square's own cart button.
      '#hb-nav .cart{position:relative}',
      '#hb-nav .cart .count{position:absolute;top:2px;right:0;min-width:18px;height:18px;padding:0 5px;',
        'border-radius:9px;background:' + INK + ';color:#fff;font:900 11px/18px ' + DISPLAY + ';text-align:center}',
      '#hb-nav .cart .count:empty{display:none}',

      // ---- phone menu (site.css: .burger / .site-nav panel) --------------
      // The burger is pinned with flex:0 0 44px. Its bars are absolutely
      // positioned inside it, so letting the box shrink would keep them
      // painting at full size OUTSIDE it -- the bug that put M&P's pennant
      // underneath the burger ink at 320px.
      '#hb-nav .menu-btn{display:none;position:relative;flex:0 0 44px}',
      '#hb-nav .menu-btn span,#hb-nav .menu-btn:before,#hb-nav .menu-btn:after{content:"";position:absolute;',
        'left:11px;width:22px;height:3px;background:#fff;border-radius:1px;transition:transform .2s,opacity .2s}',
      '#hb-nav .menu-btn:before{top:14px}#hb-nav .menu-btn span{top:21px}#hb-nav .menu-btn:after{top:28px}',
      '#hb-nav .menu-btn[aria-expanded=true]:before{transform:translateY(7px) rotate(45deg)}',
      '#hb-nav .menu-btn[aria-expanded=true] span{opacity:0}',
      '#hb-nav .menu-btn[aria-expanded=true]:after{transform:translateY(-7px) rotate(-45deg)}',
      '#hb-nav .panel{display:none;position:absolute;left:0;right:0;top:100%;margin:0;background:' + RED + ';',
        'border-top:3px solid ' + INK + ';padding:8px clamp(24px,5vw,64px) 20px;',
        'max-height:calc(100vh - ' + BAR_H_SM + 'px);overflow-y:auto}',
      '#hb-nav .panel.open{display:grid}',
      // In the panel the links are 19px again, so the open menu is compliant.
      '#hb-nav .panel a:not(.btn){display:flex;align-items:center;min-height:48px;padding:14px 2px;',
        'font:900 19px/1.2 ' + DISPLAY + ';text-transform:uppercase;letter-spacing:.03em;color:#fff;',
        'border-bottom:1px solid rgb(255 255 255 / .35)}',
      '#hb-nav .panel a:not(.btn):first-child{border-top:1px solid rgb(255 255 255 / .35)}',
      '#hb-nav .panel a:not(.btn):hover{text-decoration:underline;text-underline-offset:4px}',
      '#hb-nav .panel .btn{margin:16px 0 0}',

      // ---- Square's own chrome -------------------------------------------
      // The sticky category bar and the logo/nav row both go. Square's
      // "Pickup from ... Change" row is replaced by our own strip rather than
      // kept: we read its text and hide it (hidden text still reads back).
      SQ_STICKY + '{display:none!important}',
      // VISUALLY HIDDEN, NOT display:none. The switcher works by clicking
      // Square's own "Change" button inside this block, and Square's modal
      // does not survive being opened from a display:none trigger -- it
      // mounts and then tears itself down about 2s later. Measured live:
      // with display:none the dialog count went 0 -> 2 -> 0 on its own; with
      // this clip it goes 0 -> 2 and stays. The block also stays readable,
      // which syncStrip depends on.
      'html.hb-strip :is(header .header__fulfillment,.site-wide-fulfillment-block){',
        'position:absolute!important;width:1px!important;height:1px!important;',
        'margin:-1px!important;padding:0!important;border:0!important;',
        'overflow:hidden!important;clip-path:inset(50%)!important;white-space:nowrap!important}',
      'header .header-content{display:none!important}',
      // Square's cart page has its own "Continue Shopping" row; under the bar
      // it reads as a second header. (The slide-in cart keeps it.)
      '.cko:not(.cko--flyover) .cko__header{display:none}',
      // Square's popups sit low in the stacking order; while one is open the
      // bar steps behind it so it never covers a close button.
      'html.hb-dlg #hb-nav{z-index:0}',

      // ---- our pickup strip, under the bar --------------------------------
      // Square's own row is hidden and this stands in, so the fulfilment state
      // is in the site's own voice. Ink ground, as the footer uses: white on
      // ink is 14.6:1, where white on RED would be 4.30:1 and fail at 14px.
      '#hb-nav .strip{display:none;background:' + INK + '}',
      'html.hb-strip #hb-nav .strip{display:block}',
      'html.hb-strip body{padding-top:' + (BAR_H + STRIP_H) + 'px!important}',
      '#hb-nav .strip .wrap{display:flex;align-items:center;gap:14px;min-height:' + STRIP_H + 'px;',
        'font:400 14px/1.4 ' + BODY + ';color:#fff}',
      '#hb-nav .strip .lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}',
      '#hb-nav .strip strong{font-weight:900}',
      '#hb-nav .strip .when{all:unset;cursor:pointer;white-space:nowrap;color:' + FOOT_DIM + ';font:inherit}',
      '#hb-nav .strip .when:hover,#hb-nav .strip .when:focus-visible{color:#fff;text-decoration:underline;text-underline-offset:.2em}',
      // The switcher. Named for both states, because it is the only route to
      // delivery once Square's first-visit popup stops appearing.
      // Pickup | Delivery (the site's .pickup .mode): the one in use filled,
      // the other greyed until hovered.
      '#hb-nav .strip .mode{margin-left:auto;display:inline-flex;flex-shrink:0;border:1px solid rgb(255 255 255 / .35)}',
      '#hb-nav .strip .mode button{all:unset;box-sizing:border-box;cursor:pointer;min-height:26px;padding:0 11px;display:inline-flex;align-items:center;',
        'white-space:nowrap;font:900 12px/1 ' + DISPLAY + ';text-transform:uppercase;letter-spacing:.06em;color:rgb(255 255 255 / .55)}',
      '#hb-nav .strip .mode button:hover{color:#fff;background:rgb(255 255 255 / .1)}',
      '#hb-nav .strip .mode button[aria-pressed=true]{background:#fff;color:' + INK + ';cursor:default}',
      '#hb-nav .strip :is(.when,.mode button):focus-visible{outline:3px solid ' + RED + ';outline-offset:2px}',
      '@media(max-width:600px){#hb-nav .strip .when{display:none}}',

      // Footer waits for Square's own first paint, so it does not flash in
      // above a still-empty page. Released by syncReady (10s failsafe).
      'html:not(.hb-ready) #hb-foot{display:none}',

      // ---- Square's pickup popup, in the site's colours -------------------
      SQ_DLG + ' .fulfillment-modal__header{display:none!important}',
      SQ_DLG + ' :is(.modal__max-height,.modal__fixed-height,.select-location-modal,.w-block-background,section){background-color:' + PAPER + '!important}',
      SQ_DLG + '{background:' + PAPER + '!important;border-radius:0!important}',
      SQ_DLG + ' :is(h1,h2,h3,h4,p,label):not(button *){color:' + INK + '!important}',
      SQ_DLG + ' :is(h1,h2,.location-info__title){font-family:' + DISPLAY + '!important;font-weight:900!important;text-transform:uppercase;letter-spacing:.02em}',
      SQ_DLG + ' :is(button,label,input,.select-location-tile,.segmented-control){border-radius:0!important}',
      SQ_DLG + ' button{--color-main:' + INK + '!important;--color-contrast:#fff!important;--color-hover:' + RED + '!important;',
        '--color-active:' + RED + '!important;--color-focus:' + RED + '80!important}',
      SQ_DLG + ' input[type=radio]{accent-color:' + RED + '}',
      // The "Pickup at 5 Bow Market Way" row at the top of the schedule panel.
      // The generic button rule above gives it an INK FILL, and Square paints
      // its own label and its pin/pencil icons in a muted grey meant for a
      // light field -- grey on ink, which is what it looked like. M&P styles
      // the same button the same way out of the same problem: no fill, a
      // brand-coloured hairline, and the label and icons forced to match.
      // Ink on the dialog's paper ground is about 14:1.
      SQ_DLG + ' .fulfillment-location-button{background:transparent!important;border:1.5px solid ' + INK + '!important}',
      SQ_DLG + ' .fulfillment-location-button:hover{background:rgb(35 31 32 / .07)!important}',
      SQ_DLG + ' .fulfillment-location-button *{color:' + INK + '!important}',
      SQ_DLG + ' .fulfillment-location-button :is(path,svg){fill:' + INK + '!important;stroke:' + INK + '!important}',
      // Pickup / Delivery. Square marks the SELECTED segment with nothing but
      // an extra hashed class (measured: white fill vs transparent, 1.46:1 --
      // under the 3:1 WCAG 1.4.11 asks of a UI state, so you cannot tell which
      // tab is live). Those hashed names change on every Square rebuild, so
      // syncSegments() sets data-hb-seg from which PANEL is showing instead
      // and these style that. Ink vs paper is about 13:1.
      SQ_DLG + ' .segmented-control{background:' + PAPER + '!important;border:1.5px solid ' + INK + '!important;padding:3px!important}',
      SQ_DLG + ' .segmented-control button{background:transparent!important;color:' + INK + '!important;',
        'font:900 14px/1 ' + DISPLAY + '!important;text-transform:uppercase;letter-spacing:.04em;min-height:40px!important}',
      SQ_DLG + ' .segmented-control button[data-hb-seg=on]{background:' + INK + '!important;color:#fff!important}',

      // ---- the cart (/s/cart and the slide-in) ----------------------------
      // The site's paper field with ink type, instead of Square's theme.
      // Square's cart keeps readable class names; its buttons take colours
      // from --color-* variables.
      '.cko,.cko .cko-app,.cko .cko__body,.cko .cko__footer{background:' + PAPER + '!important;color:' + INK + '!important}',
      '.cko .cko-app *:not(svg):not(path):not(img){color:' + INK + '!important;border-color:rgb(35 31 32 / .18)!important}',
      '.cko button{--color-main:' + INK + '!important;--color-contrast:#fff!important;--color-hover:' + RED + '!important;',
        '--color-active:' + RED + '!important;--color-focus:' + RED + '80!important}',
      '.cko .cko-app h1{font-family:' + DISPLAY + '!important;font-weight:900!important;text-transform:uppercase;letter-spacing:.01em}',
      '.cko .checkout-section-header-text{font:900 17px/1.2 ' + DISPLAY + '!important;text-transform:uppercase!important}',
      '.cko .cart-item__image{background:#fff!important}',
      '.cko .tip-option,.cko .cart-add-more-items-button{background:transparent!important;border:2px solid ' + INK + '!important;border-radius:0!important}',
      '.cko .tip-option[aria-pressed=true]{background:' + INK + '!important}',
      '.cko .cko-app .tip-option[aria-pressed=true] *{color:#fff!important}',
      '.cko .cart-item__actions button{background:transparent!important;border:2px solid rgb(35 31 32 / .35)!important;border-radius:0!important}',
      '.cko .cart-item__actions button svg,.cko .cart-item__actions button svg *{fill:' + INK + '!important;color:' + INK + '!important}',
      '.cko .continue-to-checkout-button{background:' + INK + '!important;border-radius:0!important;font-family:' + DISPLAY + '!important;text-transform:uppercase}',
      '.cko .continue-to-checkout-button:hover{background:' + RED + '!important}',
      '.cko .cko-app .continue-to-checkout-button span:not(svg){color:#fff!important}',
      '.cko .cart--warning,.cko .order-discount-add-input,.cko .order-discount-add-input *{background:#fff!important}',

      // ---- breakpoint -----------------------------------------------------
      '@media(max-width:' + MOBILE_MAX + 'px){',
        '#hb-nav .bar{grid-template-columns:44px 1fr auto;gap:12px;min-height:' + BAR_H_SM + 'px}',
        '#hb-nav .nav,#hb-nav .actions .btn{display:none}',
        '#hb-nav .menu-btn{display:block}',
        '#hb-nav .logo{order:0;justify-self:center}',
        '#hb-nav .logo svg{width:120px}',
        'body{padding-top:' + BAR_H_SM + 'px!important}',
        // The strip rule must sit INSIDE this query and after the plain one,
        // or the desktop html.hb-strip rule above (higher specificity) wins
        // and the phone keeps an 80px gap under a 72px bar.
        'html.hb-strip body{padding-top:' + (BAR_H_SM + STRIP_H) + 'px!important}}',
      '@media(min-width:' + (MOBILE_MAX + 1) + 'px){#hb-nav .panel.open{display:none}}',
      '@media(prefers-reduced-motion:reduce){#hb-nav .btn,#hb-nav .menu-btn span,',
        '#hb-nav .menu-btn:before,#hb-nav .menu-btn:after{transition:none}}'
    ].join('');
    doc.head.appendChild(style);

    var links = LINKS.map(function (l) {
      return '<a href="' + SITE + l[1] + '" data-hb="' + l[0].toLowerCase().replace(/\s+/g, '_') + '_sq_nav">' + l[0] + '</a>';
    }).join('');

    bar = doc.createElement('div');
    bar.id = 'hb-nav';
    bar.innerHTML =
      // Strip FIRST: on M&P it is the slim utility bar above the nav row, on
      // the Square bar and on the site alike. Stays empty and hidden until
      // syncStrip has something from Square, so it never flashes blank.
      '<div class="strip"><div class="wrap">' +
        '<span class="lbl"></span>' +
        '<button type="button" class="when"></button>' +
        '<div class="mode" role="group" aria-label="How to get it">' +
          '<button type="button" data-mode="pickup" aria-pressed="true">Pickup</button>' +
          '<button type="button" data-mode="delivery" aria-pressed="false">Delivery</button></div>' +
      '</div></div>' +
      '<div class="wrap bar">' +
        '<nav class="nav" aria-label="Main">' + links + '</nav>' +
        '<button type="button" class="icon-btn menu-btn" aria-expanded="false" ' +
          'aria-controls="hb-nav-panel" aria-label="Open navigation"><span></span></button>' +
        '<a class="logo" href="' + SITE + '/" aria-label="Hot Box home" data-hb="logo_sq">' + WORDMARK + '</a>' +
        '<div class="actions">' +
          '<a class="icon-btn cart" href="/s/cart" aria-label="Cart">' + icon('bag') + '<span class="count"></span></a>' +
          '<a class="btn" href="' + ORDER + '">Order now</a>' +
        '</div>' +
      '</div>' +
      '<nav class="panel" id="hb-nav-panel" aria-label="Menu">' + links +
        '<a class="btn" href="' + ORDER + '">Order now</a>' +
      '</nav>';
    doc.body.appendChild(bar);

    // --- phone menu --------------------------------------------------------
    var menuBtn = bar.querySelector('.menu-btn');
    var panel = bar.querySelector('.panel');
    function setOpen(open) {
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
      panel.classList.toggle('open', open);
    }
    menuBtn.addEventListener('click', function () {
      setOpen(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    doc.addEventListener('keydown', function (e) { if (e.key === 'Escape') setOpen(false); });
    doc.addEventListener('click', function (e) { if (!bar.contains(e.target)) setOpen(false); });
    panel.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) setOpen(false);
    });

    // --- the pickup strip --------------------------------------------------
    // The time opens Square's schedule panel; the switcher goes one step
    // further into the location/delivery chooser. Both are Square's own
    // controls, clicked for the customer -- nothing here reimplements them.
    bar.querySelector('.strip .when').addEventListener('click', function () { openFulfilment(false); });
    bar.querySelector('.strip .mode').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (b && b.getAttribute('aria-pressed') !== 'true') openMode(b.getAttribute('data-mode'));
    });
    // Arriving from the site's "Delivery" switch (?hb=delivery): open
    // Square's delivery form once its row is there, then drop the flag.
    if (/[?&]hb=delivery(&|$)/.test(location.search)) {
      var q = location.search.replace(/^[?]/, '').split('&').filter(function (kv) { return kv && kv !== 'hb=delivery'; }).join('&');
      try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch (e) {}
      var t1 = Date.now();
      (function wait() {
        if (document.querySelector('.site-wide-fulfillment__edit') || sqOpen()) openMode('delivery');
        else if (Date.now() - t1 < 15000) setTimeout(wait, 200);
      })();
    }

    // --- outbound tracking -------------------------------------------------
    bar.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[data-hb]');
      if (a) track(a.getAttribute('data-hb'), a.href);
    }, true);
  }

  // --- fulfilment: Square's popup, on our terms ---------------------------
  // Square forces a "Select location" popup on the first visit. For a
  // one-shop business that is a dead end, so it is confirmed automatically and
  // the customer lands on the menu. It is NOT suppressed: the Delivery tab
  // inside it is the only way to order delivery on this site, so the strip's
  // switcher opens the same popup on demand.
  // askedEver, not a flag that gets cleared: openFulfilment opens the SCHEDULE
  // panel first and only then steps into the location modal, and for those few
  // hundred ms no .select-location-modal exists. A flag reset on "no modal
  // open" therefore went false mid-journey and autoConfirm dismissed the very
  // popup the customer had just asked for. Square forces its popup once, at
  // load; anything after a switcher click is deliberate, so one latch is
  // enough and it never needs to be cleared.
  var askedEver = false, autoTries = 0;

  function sqOpen() { return !!document.querySelector('[role=dialog] .select-location-modal'); }

  // Match the button by its TEXT. Square's class names here are hashed and
  // change on every rebuild (CLAUDE.md), so they are not usable as hooks.
  function byText(root, re) {
    var bs = root ? root.querySelectorAll('button') : [];
    for (var i = 0; i < bs.length; i++) {
      if (re.test((bs[i].textContent || '').replace(/\s+/g, ' ').trim())) return bs[i];
    }
    return null;
  }

  function openFulfilment(wantLocation) {
    askedEver = true;
    var edit = document.querySelector('.site-wide-fulfillment__edit') ||
               byText(document.querySelector('.site-wide-fulfillment-block'), /^change$/i);
    if (!edit) return;
    edit.click();
    if (!wantLocation) return;
    // The schedule panel opens first; its location button is the step into the
    // pickup/delivery chooser. Square mounts it a frame or two later.
    var n = 0;
    (function step() {
      var b = document.querySelector('.fulfillment-location-button');
      if (b) return b.click();
      if (n++ < 20) setTimeout(step, 100);
    })();
  }

  // Square's popup straight onto one tab: schedule -> location -> the
  // Pickup or Delivery segment (m-segment--* is Square's own stable class).
  // If Square's first-visit popup is already up, the segment is right there.
  function openMode(mode) {
    askedEver = true;
    if (!sqOpen()) openFulfilment(true);
    var n = 0;
    (function step() {
      var seg = document.querySelector('[role=dialog] .m-segment--' + mode);
      if (seg) return seg.click();
      if (n++ < 50) setTimeout(step, 120);
    })();
  }

  function autoConfirm() {
    if (askedEver || !sqOpen() || autoTries > 5) return;
    // Only when there is exactly one shop and we are on the PICKUP pane.
    // Never on delivery: that pane wants a real address from the customer.
    if (!document.querySelector('[role=dialog] .location-selector__wrapper')) return;
    if (document.querySelectorAll('[role=dialog] .select-location-tile').length !== 1) return;
    // TWO LABELS, same button. Square writes "Confirm location" when the
    // selection differs from the current shop and "View menu" when it already
    // matches -- which is the usual case here, there being one shop. Matching
    // only the first missed every real first visit (seen live, 2026-12-04).
    var b = byText(document.querySelector('[role=dialog]'), /^(confirm location|view menu)$/i);
    if (b) { autoTries++; b.click(); }
  }

  // Which segment is live. Square marks it with a hashed class only, so this
  // reads the PANEL instead: the location list exists on pickup and not on
  // delivery. Behaviour, not a class name -- the one thing that holds across
  // Square's rebuilds.
  function syncSegments() {
    var segs = document.querySelectorAll('[role=dialog] .segmented-control button');
    if (!segs.length) return;
    var pickup = !!document.querySelector('[role=dialog] .location-selector__wrapper');
    [].forEach.call(segs, function (b) {
      var isPickup = b.classList.contains('m-segment--pickup');
      var on = isPickup ? pickup : !pickup;
      var want = on ? 'on' : 'off';
      if (b.getAttribute('data-hb-seg') !== want) b.setAttribute('data-hb-seg', want);
    });
  }

  // Copy Square's "Pickup from 5 Bow Market Way" / "Today at 2:20 PM" into the
  // strip. Square drops the row on some routes (the cart) and re-renders it
  // constantly, so an absent row keeps whatever was last shown rather than
  // blanking the strip.
  function syncStrip() {
    if (!bar) return;
    var row = document.querySelector('.site-wide-fulfillment__text');
    var html = document.documentElement;
    if (!row) {
      if (!bar.querySelector('.strip .lbl').innerHTML) html.classList.remove('hb-strip');
      return;
    }
    var ps = row.querySelectorAll('p');
    var main = ps[0] ? ps[0].textContent.replace(/\s+/g, ' ').trim() : '';
    if (!main) return;
    var m = main.match(/^(Pickup from|Deliver(?:y)? to|Shipping to|Dine in at)\s+(.+)$/i);
    var lbl = m ? m[1] + ' <strong>' + m[2] + '</strong>' : main;
    var el = bar.querySelector('.strip .lbl');
    if (el.innerHTML !== lbl) el.innerHTML = lbl;
    var when = ps[1] ? ps[1].textContent.replace(/\s+/g, ' ').trim() : '';
    var w = bar.querySelector('.strip .when');
    if (w.textContent !== when) w.textContent = when;
    var dlv = !!m && /^deliver/i.test(m[1]);   // Square writes "Deliver to ..."
    [].forEach.call(bar.querySelectorAll('.strip .mode button'), function (b) {
      var on = (b.getAttribute('data-mode') === 'delivery') === dlv ? 'true' : 'false';
      if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on);
    });
    html.classList.add('hb-strip');
  }

  // Hold the footer until Square has painted, so it does not appear alone
  // above an empty page while .loading-view is still up.
  function syncReady() {
    var html = document.documentElement;
    if (html.classList.contains('hb-ready')) return;
    if (!document.querySelector('body > .loading-view') &&
        document.querySelector('body > .app-container')) html.classList.add('hb-ready');
  }

  // --- Square's own "ORDER ONLINE NOW" button -----------------------------
  // The label is not editable in the Square editor. The text sits several
  // obfuscated Vue spans deep and the class names are generated, so they
  // change on every Square rebuild: match on the text itself, and rewrite the
  // TEXT NODE rather than innerHTML so no Vue bindings are clobbered.
  function retextSquareCTA() {
    if (!SQUARE_CTA_TEXT) return;
    var targets = document.querySelectorAll('a,button');
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      if (!/^\s*order online now\s*$/i.test(el.textContent || '')) continue;
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var node;
      while ((node = walker.nextNode())) {
        if (/order online now/i.test(node.nodeValue)) {
          node.nodeValue = node.nodeValue.replace(/order online now/i, SQUARE_CTA_TEXT);
        }
      }
    }
  }

  // Is one of Square's popups open? Their dialogs stay in the DOM when closed,
  // so check for a visible one; .cko--flyover is the slide-in cart.
  function syncDialogs() {
    var open = false, ds = document.querySelectorAll('[role=dialog], .cko--flyover:not(.cko--close)');
    for (var i = 0; i < ds.length && !open; i++) {
      var r = ds[i].getBoundingClientRect();
      if (r.width && r.height && getComputedStyle(ds[i]).visibility !== 'hidden') open = true;
    }
    document.documentElement.classList.toggle('hb-dlg', open);
  }

  // Square's cart button reads "1 items"; show that number on our bag.
  function syncCart() {
    if (!bar) return;
    var sq = document.querySelector('button.mini-cart-icon, button[aria-label="Cart icon"]');
    var n = sq ? parseInt((sq.textContent || '').replace(/^\D+/, ''), 10) : 0;
    if (!(n > 0)) n = 0;
    var el = bar.querySelector('.cart .count'), txt = n > 0 ? String(n) : '';
    if (el && el.textContent !== txt) el.textContent = txt;
    var a = bar.querySelector('.cart');
    if (a) a.setAttribute('aria-label', n > 0 ? 'Cart, ' + n + (n === 1 ? ' item' : ' items') : 'Cart');
  }

  // ---------------------------------------------------------------------
  // IMAGE PASS (ported unchanged from M&P's header-bar.js)
  //
  // Square's pages ship many images, none lazy, and ask for them at absurd
  // sizes. The server HTML contains no <img> tags: Square's Vue app creates
  // every one at runtime, after this script has run, so we fix them on the
  // way in. Two rules keep it safe:
  //   1. Never touch an image that has already finished loading. Rewriting a
  //      completed image's src throws away a good download.
  //   2. Never lazy-load anything in the first viewport (the LCP image).
  // ---------------------------------------------------------------------
  function optimiseImages() {
    if (!OPTIMISE_IMAGES) return;

    // Round up to a step so we don't fragment Square's CDN cache with a
    // different width for every viewport.
    function stepped(px) { return Math.min(2400, Math.ceil(px / 200) * 200); }

    function pass() {
      var vh = window.innerHeight || 800;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      [].forEach.call(document.images, function (img) {
        if (bar && bar.contains(img)) return;
        var r = img.getBoundingClientRect();
        if (!r.width) return;                       // not laid out yet
        if (r.top > vh && img.loading !== 'lazy') img.loading = 'lazy';
        if (!img.decoding) img.decoding = 'async';
        if (img.complete) return;                   // rule 1
        var src = img.currentSrc || img.src || '';
        var m = src.match(/[?&]width=(\d+)/);
        if (!m) return;
        var need = stepped(r.width * dpr);
        if (+m[1] <= need * 1.5) return;            // only when the saving is real
        img.src = src.replace(/([?&]width=)\d+/, '$1' + need);
      });
    }

    var queued = false;
    function schedule() {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; pass(); }, 200);
    }
    // Mark each <img> in the same tick it is inserted: by the time a debounced
    // pass runs, a fast connection has already finished the download.
    function tag(img) {
      if (img.dataset && img.dataset.hbSeen) return;
      if (img.dataset) img.dataset.hbSeen = '1';
      if (!img.decoding) img.decoding = 'async';
      var r = img.getBoundingClientRect();
      // r.top is 0 before layout; only call it below the fold with a real box.
      if (r.height && r.top > (window.innerHeight || 800)) img.loading = 'lazy';
    }
    if (window.MutationObserver) {
      new MutationObserver(function (muts) {
        var touched = false;
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes;
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (n.nodeType !== 1) continue;
            if (n.tagName === 'IMG') { tag(n); touched = true; }
            else if (n.querySelectorAll) {
              var inner = n.querySelectorAll('img');
              for (var k = 0; k < inner.length; k++) { tag(inner[k]); touched = true; }
            }
          }
        }
        if (touched) schedule();
      }).observe(document.documentElement, { childList: true, subtree: true });
    }
    window.addEventListener('resize', schedule, { passive: true });
    schedule();
  }

  // ---------------------------------------------------------------------
  // FOOTER: the site's footer (hotbox/templates/base.html), in place of
  // Square's.
  // ---------------------------------------------------------------------
  var FOOT_LINKS = [
    [['Menu', SITE + '/menu/'], ['About', SITE + '/about/'],
     ['Rewards', SITE + '/rewards/'], ['Gift cards', SITE + '/gift-cards/']],
    [['FAQ', SITE + '/faq/'], ['Contact', SITE + '/contact/'],
     ['Order online', ORDER], ['Instagram', 'https://www.instagram.com/eathotbox/'],
     ['Mike & Patty\u2019s', 'https://www.mikeandpattys.com/'],
     // flourhousebakery.com now 301s to this page; link it directly.
     ['Flourhouse Bakery', 'https://www.mikeandpattys.com/locations/newton/']]
  ];

  function buildFooter() {
    var doc = document;
    if (doc.getElementById('hb-foot')) return;
    var F = '#hb-foot';
    var style = doc.createElement('style');
    style.textContent = [
      // Square's own footer goes; the slide-in cart's own chrome stays.
      '.main-container>footer,footer:not(' + F + '):not(.cko *){display:none!important}',
      F + '{position:relative;z-index:1;background:' + INK + ';color:#fff;padding:clamp(48px,6vw,80px) 0 32px;',
        'font:400 16px/1.55 ' + BODY + ';text-align:left}',
      F + ' *{box-sizing:border-box}',
      F + ' .wrap{max-width:1344px;margin:0 auto;padding:0 clamp(24px,5vw,64px)}',
      F + ' a{color:inherit;text-decoration:none}',
      F + ' a:hover{text-decoration:underline}',
      F + ' .top{display:grid;gap:clamp(32px,5vw,64px)}',
      '@media(min-width:' + (MOBILE_MAX + 1) + 'px){' + F + ' .top{grid-template-columns:1fr auto;align-items:start}}',
      // 626x170, sized by WIDTH: a height clamp would make it enormous.
      // Explicit width/height: an <img> with width:auto has an effectively nil
      // min-content width and a tight grid track will squash the artwork.
      F + ' .mark{display:block;line-height:0}',
      F + ' .mark img{display:block;width:min(320px,100%);height:auto}',
      F + ' .addr{margin-top:20px;max-width:40ch;font-size:15px;color:' + FOOT_DIM + '}',
      F + ' .addr a{color:inherit}',
      F + ' nav{display:grid;gap:24px clamp(32px,5vw,72px);align-items:start;',
        'grid-template-columns:repeat(2,minmax(110px,max-content))}',
      F + ' ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}',
      F + ' li{line-height:1.3}',
      F + ' nav a{font-size:15px;color:' + FOOT_LINK + '}',
      F + ' .legal{margin-top:clamp(40px,5vw,64px);padding-top:20px;',
        'border-top:1px solid rgb(255 255 255 / .18);display:flex;flex-wrap:wrap;gap:12px;',
        'justify-content:space-between;font-size:13px;color:' + FOOT_LEGAL + '}',
      F + ' :focus-visible{outline:3px solid #fff;outline-offset:2px}'
    ].join('');
    doc.head.appendChild(style);

    var nav = FOOT_LINKS.map(function (col) {
      return '<ul>' + col.map(function (l) {
        return '<li><a href="' + l[1] + '">' + l[0] + '</a></li>';
      }).join('') + '</ul>';
    }).join('');

    foot = doc.createElement('footer');
    foot.id = 'hb-foot';
    foot.innerHTML =
      '<div class="wrap">' +
        '<div class="top">' +
          '<div>' +
            '<a class="mark" href="' + SITE + '/" aria-label="Hot Box home">' +
              '<img src="' + GRILL + '" alt="Hot Box" width="626" height="170" loading="lazy"></a>' +
            '<p class="addr">5 Bow Market Way, Somerville MA 02143<br>' +
              // HOURS ARE DUPLICATED from hotbox/content/site.json (hours_lead and
              // hours_text). This file is plain JS served to Square and cannot read
              // that file, so the two must be changed together.
              'Closed Mon &amp; Tue<br>Wed\u2013Thu 11 AM\u20132 PM &amp; 5\u20139 PM \u00b7 Fri\u2013Sat 11 AM\u201310 PM \u00b7 Sun 11 AM\u20138 PM<br>' +
              '<a href="tel:+16172849600">(617) 284-9600</a></p>' +
          '</div>' +
          '<nav aria-label="Footer">' + nav + '</nav>' +
        '</div>' +
        '<p class="legal"><span>\u00a9 ' + new Date().getFullYear() + ' Hot Box \u00b7 From M&amp;A Brands</span>' +
          '<span>Web design by <a href="https://seena.design">Seena</a></span></p>' +
      '</div>';
    placeFooter();
  }

  // Right after Square's app, so it sits at the bottom of every page. When
  // this runs Square's page may still be <div class="loading-view"> + <div
  // id="app">, and Vue swaps #app for .app-container once it mounts, so the
  // body observer calls this again until the footer follows the app.
  function placeFooter() {
    if (!foot) return;
    var app = document.querySelector('body > .app-container') || document.querySelector('body > #app');
    if (app) { if (app.nextElementSibling !== foot) app.insertAdjacentElement('afterend', foot); }
    else if (!foot.isConnected) document.body.appendChild(foot);
  }

  // Vue re-renders on route changes and would restore Square's wording, so
  // re-apply on DOM churn (debounced; the regex stops matching once the text
  // is ours, so this cannot feed itself). The same pass puts our bar and
  // footer back if anything ever detaches them.
  function watchBody() {
    retextSquareCTA();
    syncCart();
    syncDialogs();
    syncStrip();
    syncSegments();
    autoConfirm();
    syncReady();
    // Never withhold the footer for good: if Square's loading view never
    // clears (a route that does not mount .app-container, an error state),
    // show it anyway rather than leaving the page with no footer at all.
    setTimeout(function () { document.documentElement.classList.add('hb-ready'); }, 10000);

    if (!window.MutationObserver) { document.documentElement.classList.add('hb-ready'); return; }
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () {
        pending = false;
        retextSquareCTA();
        syncDialogs();
        syncCart();
        syncStrip();
        syncSegments();
        autoConfirm();
        syncReady();
        if (bar && !bar.isConnected) document.body.appendChild(bar);
        placeFooter();
      }, 120);
    }).observe(document.body, { childList: true, subtree: true });

    // Closing the cart only flips a class, which the observer above skips:
    // look again shortly after any click or key.
    function later() {
      [60, 450].forEach(function (ms) {
        setTimeout(function () { syncDialogs(); syncSegments(); syncStrip(); }, ms);
      });
    }
    document.addEventListener('click', later, true);
    document.addEventListener('keyup', later, true);
  }

  // The tag is deferred, so <body> normally exists already. The bar doesn't
  // depend on anything Square renders, so it goes in straight away.
  var tries = 0;
  (function start() {
    if (document.body) { build(); buildFooter(); optimiseImages(); return watchBody(); }
    if (tries++ > 60) return;             // ~9s
    setTimeout(start, 150);
  })();
})();
