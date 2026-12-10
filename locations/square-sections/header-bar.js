/* Mike & Patty's — scroll-up header bar for the Square ordering site
 * ---------------------------------------------------------------------------
 * Served from locations.mikeandpattys.com, loaded by a one-line tag in
 * Square -> Website settings -> Tracking tools -> Add custom header code:
 *
 *   <script src="https://locations.mikeandpattys.com/square-sections/header-bar.js" defer></script>
 *
 * Edit, commit, push. Pages picks it up (~10 min cache). Never re-pasted.
 *
 * WHAT IT IS (since the 2026-12-03 domain switch)
 * Square only runs ordering now, at order.mikeandpattys.com; everything else
 * is the new site, www.mikeandpattys.com. This bar is a copy of the new site's
 * header (site/templates/base.html and the "Header" rules in
 * site/static/css/site.css): mint wordmark on the left, the same six links,
 * line icons and the Order online button, the same sizes and the same 1140px
 * phone breakpoint (hamburger | wordmark | bag). Keep the two in step.
 * The links are hard-coded to the new site, so editing or deleting pages in
 * Square cannot change what this bar shows.
 *
 * Differences from the site's header, all because this is the ordering site:
 *  - the pickup strip shows Square's own pickup/delivery choice. Its shop
 *    name opens our own list of shops (like the site's), which switches shop
 *    with Square's ?location=<id>; the pickup time, and "Delivery or a later
 *    time" at the foot of the list, open Square's own picker (restyled).
 *    On a first visit Square forces its "Select location" popup; we hide it
 *    and open our list instead (PICKER below);
 *  - the bag icon is the cart (/s/cart);
 *  - Order online goes to / (on both Square sites the homepage is the
 *    ordering page);
 *  - the phone menu adds Search, handed to Square's own search. That button
 *    lives in Square's phone header (hidden below); on desktop Square has no
 *    search there, which is why the desktop row has no search icon
 *    (checked live 2026-12-03).
 * All sizes are in px: Square's root font size is not the site's 16px, so
 * the site's rem values are converted here (1rem = 16px).
 *
 * WHY IT EXISTS
 * Square's <header> is position:static and its banner logo is hidden at any
 * scrollY > 0, so scrolling up never brings the brand back. Square also ships
 * a sticky header, .w-block-background.bg-sticky, pinned at top:0 on desktop
 * and touch. Two bars cannot both own the top of the screen, so this script
 * hides Square's and takes over. IT IS HIDDEN, NOT REMOVED: Square's search
 * field is rendered inside it, so our search button un-hides it, clicks
 * Square's own button, and hides it again once the field goes away.
 */
(function () {
  'use strict';

  var SITE = 'https://www.mikeandpattys.com';

  // Gift cards live on the site now. Square's own /s/gift-cards is a bare 404
  // that runs no header code, so old links to it can only reach this if a
  // Square page answers at that address (Square -> Website -> SEO -> URL
  // redirects, pointed at any page). Any gift card page that does load here
  // goes straight to the site's.
  if (/^\/(s\/)?(e-?)?gift-?cards?(\/|$)/i.test(location.pathname)) {
    location.replace(SITE + '/gift-cards/' + location.search);
    return;
  }

  // FULL-TIME MODE. A site's header code turns it on by adding "mp-full" to
  // <html> (and the early CSS that hides Square's logo/nav row before Square
  // draws it). Then the bar is always at the top and replaces Square's header;
  // Square's "Pickup from ... Change" row stays, right under the bar. Without
  // the class the bar is the scroll-up bar it always was.
  // The three ordering sites are always full-time, snippet or not (the
  // snippet only saves a blink of Square's header before this runs).
  if (/^(order\.mikeandpattys\.com|mike-pattys-bow-market\.square\.site|(www\.)?flourhousebakery\.com)$/.test(location.hostname)) {
    document.documentElement.classList.add('mp-full');
  }
  var FULL = document.documentElement.classList.contains('mp-full');

  // ANALYTICS on Bow's own Square site, whose analytics field is empty
  // (docs/HOTBOX-GA.md). Same property as www and order.mikeandpattys.com.
  // Skipped if the page already loads this id, so pasting the tag into
  // Square later cannot double-count.
  var GA_ID = 'G-8YPWVHZ04H';
  if (location.hostname === 'mike-pattys-bow-market.square.site' &&
      !document.querySelector('script[src*="' + GA_ID + '"]')) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID);
    var ga = document.createElement('script');
    ga.async = true;
    ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(ga);
  }
  var BAR_H = 104, BAR_H_SM = 72;   // .bar min-height, desktop / phones
  // Partner shops order on their own Square sites, so the bar there shows
  // that shop's lockup instead of the wordmark. h / hSm: logo height in px on
  // desktop / phones (the bar is 104 / 72 tall). Files live in
  // locations/assets/branding/.
  var BRAND = 'https://locations.mikeandpattys.com/assets/branding/';
  var SHOP = null, host = location.hostname;
  // The Flourhouse block is gone (2026-12-04): flourhousebakery.com stopped
  // being a Square site and now 301s to /locations/newton/, so this bar never
  // loads on that host again. Newton orders on the main order site instead.
  if (host === 'mike-pattys-bow-market.square.site') {
    SHOP = { src: BRAND + 'MP-x-Hotbox_Lockup.svg', w: 1437, h: 533, show: 70, showSm: 50, foot: { h_px: 92 },
      href: SITE + '/locations/bow-market/', label: 'Mike &amp; Patty&#39;s and Hotbox, Bow Market' };
  }
  // Where Order online goes: on both Square sites that load this bar
  // (order.mikeandpattys.com and mike-pattys-bow-market.square.site) the
  // homepage is the ordering page; each site's header code adds the shop.
  var ORDER = '/';
  // Same links, same order as the site's header (base.html: nav).
  var LINKS = [
    ['Menu', '/menu/'],
    ['Locations', '/locations/'],
    ['Catering', '/catering/'],
    ['Rewards', '/rewards/'],
    ['Gift cards', '/gift-cards/'],
    ['About', '/about/']
  ];
  // Same as the site's account icon (site.json: links.rewards_check).
  var REWARDS_ACCOUNT = 'https://profile.squareup.com/signin?variant=LOYALTY';

  var SHOW_AFTER = 300;   // px down the page before the bar may appear
  var UP_TRIGGER = 40;    // px of upward scroll to bring it in
  var DOWN_HIDE  = 110;   // px of deliberate downward scroll to dismiss
  var MOBILE_MAX = 1140;  // the site's header breakpoint (site.css)

  // Square's own header CTA reads "ORDER ONLINE NOW" and the editor gives no
  // way to shorten it. Set to '' to leave Square's wording alone.
  var SQUARE_CTA_TEXT = 'Order Online';

  // Image pass: lazy-load below-fold images and stop requesting them at many
  // times their display size. Set false to disable entirely.
  var OPTIMISE_IMAGES = true;

  var SQ_STICKY = '.w-block-background.bg-sticky';
  function squareSticky() { return document.querySelector(SQ_STICKY); }
  // Square's pickup/delivery popup: the location view or the time view.
  // Neither stays in the page once closed (checked live 2026-12-03).
  var SQ_DLG = '[role=dialog]:has(.select-location-modal,.modal__fixed-height,.fulfillment-modal__header)';

  // Fonts: the same files the site loads (Square's CDN), declared under names
  // of our own. Square registers these faces under longer names, and asking
  // for a name the page doesn't have silently falls back to system sans
  // (locations/CLAUDE.md), so the stacks list Square's names too.
  var FONT_DIR = 'https://e73c79618ff1da015b84.cdn6.editmysite.com/uploads/b/' +
    'e73c79618ff1da015b842ba2db40f8f7f27c3bbc172f2b63b8b5d1561d835e69/';
  var COND = '"MP Cond","BentonSans Cond Black","BentonSans Cond","Arial Narrow",sans-serif';
  var DISPLAY = '"MP ExtraComp","BentonSans ExtraComp Bold","BentonSans ExtraComp","Arial Black",sans-serif';

  // The site's line icons (base.html sprite).
  var ICONS = {
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    bag: '<path d="M6 7h12l1 14H5L6 7Z"/><path d="M9 7a3 3 0 0 1 6 0"/>'
  };
  function icon(name) {
    return '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>';
  }
  // site/static/brand/wordmark-mint.svg, inlined (no extra request) and drawn
  // in currentColor so it follows the bar's mint.
  var WORDMARK = '<svg viewBox="0 0 608.06 106.42" aria-hidden="true"><g fill="currentColor">' +
    '<path d="M0,1.13h21.56l8.32,64.7h.14L38.34,1.13h21.57v104.3h-17.2v-46.79c0-7.47.14-14.8.14-20.3h-.28c-.56,7.61-1.55,16.07-2.26,21.71l-6.77,45.39h-9.44l-6.91-45.24c-.85-6.2-1.41-11.98-2.25-21.71h-.28c.14,2.96.14,12.54.14,20.16v46.79H0V1.13Z"/><path d="M69.63,1.13h18.18v104.3h-18.18V1.13Z"/><path d="M96.35,1.13h17.76v44.12c1.83-8.03,3.81-15.36,6.06-22.27l7.05-21.85h15.65l-14.09,40.59,16.21,63.71h-18.18l-10.15-43.55-2.54,7.89v35.66h-17.76V1.13Z"/><path d="M148.7,1.13h37.35v15.93h-19.17v25.51h13.39v14.94h-13.39v32.56h19.87v15.36h-38.06V1.13Z"/><path d="M208.64,81.33c0-13.95,7.05-24.24,14.38-31.71-3.52-8.74-5.78-15.64-5.78-24.81,0-18.89,11.98-24.81,21.14-24.81,14.24,0,18.75,9.16,18.75,20.86,0,14.24-8.74,24.24-16.49,31.29.85,2.11,1.83,3.81,2.96,6.2,2.54,5.07,5.22,9.44,7.75,13.25,1.41-6.06,2.11-13.25,2.54-21.14h14.52c-.85,12.4-2.68,23.82-5.78,32.98,2.82,3.24,5.5,5.07,7.89,5.64v16.63c-5.92-.42-11.42-3.1-16.63-7.75-4.93,5.36-11.42,8.32-20.16,8.32-15.93,0-25.09-9.3-25.09-24.95ZM243.73,88.09c-3.81-4.93-7.47-10.85-10.99-17.34-.99-1.83-2.25-3.95-3.1-6.34-2.25,4.37-3.95,10.15-3.95,15.79s2.26,11.98,9.87,11.98c3.52,0,6.06-1.55,8.17-4.09ZM242.32,22.27c0-4.79-1.41-7.61-4.23-7.61-3.38,0-5.07,3.66-5.07,9.16,0,5.92,1.13,11.13,2.82,16.35,3.81-5.22,6.48-11.7,6.48-17.9Z"/><path d="M292.39,1.13h21.14c12.97,0,25.93,5.36,25.93,33.69,0,32-13.95,35.1-26.5,35.1h-2.68v35.52h-17.9V1.13ZM313.25,54.55c4.93,0,8.32-2.4,8.32-19.45,0-16.07-3.38-18.04-8.46-18.04h-2.82v37.49h2.96Z"/><path d="M352.29.7h18.89l17.05,104.72h-18.46l-2.96-23.4h-11.56l-2.96,23.4h-17.2L352.29.7ZM365.83,69.49c-.7-6.34-2.82-22.97-3.38-28.05-.56-3.81-.85-7.47-1.27-11.56h-.14c-.42,4.23-.85,7.75-1.27,11.56-.56,5.22-2.68,21.71-3.52,28.05h9.58Z"/><path d="M396.55,17.05h-13.67V1.13h45.53v15.93h-13.53v88.37h-18.32V17.05Z"/><path d="M446.87,17.05h-13.67V1.13h45.53v15.93h-13.53v88.37h-18.32V17.05Z"/><path d="M498.12,71.04L481.91,1.13h18.32l5.36,27.91c.99,6.2,2.26,13.39,2.82,18.61h.28c.42-5.36,1.83-12.4,2.96-18.61l5.07-27.91h16.07l-16.35,69.91v34.39h-18.32v-34.39Z"/><path d="M544.91,21.85h-8.6V1.13h19.45v18.75l-8.46,20.86h-7.33l4.93-18.89Z"/><path d="M558.73,73.43l16.91-1.27c1.41,14.8,2.96,19.03,8.17,19.03,4.09,0,6.34-2.96,6.34-9.3,0-8.88-6.34-14.8-13.39-22.69-7.75-8.74-16.35-17.9-16.35-33.4S568.31.14,582.97.14c17.62,0,22.83,10.99,24.1,30.87l-17.05,1.55c-.85-14.94-2.96-16.63-6.77-16.63-3.38,0-4.79,3.24-4.79,8.03,0,10.29,6.06,16.21,12.83,23.54,8.03,8.6,16.77,16.77,16.77,33.4s-8.74,25.51-24.38,25.51c-20.01,0-23.54-13.81-24.95-32.98Z"/>' +
    '</g></svg>';

  // Square shop names for the pickup strip (Square's own row only shows
  // the street address). Location id first, street as a fallback.
  var SHOP_NAMES = {
    L90YWXKZSV29C: 'Jamaica Plain', LFX8SKYCCVBZT: 'Bay Village', L7YN27ECN5BZ7: 'Lexington',
    L53XBTN4HEKNC: 'Bow Market', LCTZGX9FFMH5Y: 'Newton'
  };
  var STREET_NAMES = [
    [/388 Centre/i, 'Jamaica Plain'], [/12 Church/i, 'Bay Village'], [/100 High/i, 'High Street Place'],
    [/Bow Market/i, 'Bow Market'], [/Woburn/i, 'Lexington'], [/Adams/i, 'Newton']
  ];
  // Our shop list (PICKER below), per Square site, same order and wording as
  // the site's pickup list (site/data). Square only loads its own list of
  // shops when its popup opens, so ours is written out here: a new shop, or
  // one that closes, needs a line here too. [Square location id, name, street,
  // and the ordering page when it is another Square site]
  var PICK_SHOPS = {
    'order.mikeandpattys.com': [
      ['L90YWXKZSV29C', 'Jamaica Plain', '388 Centre Street'],
      ['LFX8SKYCCVBZT', 'Bay Village', '12 Church Street'],
      // Bow stays on this site (2026-12-03). Its own Square site reads the same
      // Square location record -- same pickup hours, same category times -- so
      // sending people off-site bought nothing and lost the GA tag.
      ['L53XBTN4HEKNC', 'Bow Market', '5 Bow Market Way'],
      ['L7YN27ECN5BZ7', 'Lexington', '317 Woburn Street'],
      ['LCTZGX9FFMH5Y', 'Newton', '140R Adams Street']
    ]
    // Bow's and Flourhouse's Square sites are one shop each, so no list: the
    // strip opens Square's picker. (Bow's Square site also has Newton turned
    // on as a pickup location, 2026-12-03; that is a Square setting.)
  }[location.hostname] || null;
  var STRIP_H = 40;
  var DLV_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.75"/><circle cx="17.5" cy="17.5" r="1.75"/></svg>';
  var CHEV = '<svg class="chev" width="10" height="7" viewBox="0 0 10 7" aria-hidden="true">' +
    '<path d="M1 1.5 5 5.5 9 1.5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';

  var bar = null;

  function build() {
    if (document.getElementById('mp-nav')) return;
    var doc = document;

    var style = doc.createElement('style');
    style.textContent = [
      '@font-face{font-family:"MP Cond";src:url("' + FONT_DIR + 'BentonSans%20Cond%20Black_1723575496.otf") format("opentype");font-weight:900;font-display:swap}',
      '@font-face{font-family:"MP ExtraComp";src:url("' + FONT_DIR + 'BentonSans%20ExtraComp%20Bold_1723575496.otf") format("opentype");font-weight:700;font-display:swap}',

      // Hidden (and out of the tab order) until it slides in.
      '#mp-nav{position:fixed;top:0;left:0;right:0;z-index:99999;margin:0;background:#074E44;color:#C3E5DD;',
        'border-bottom:1px solid rgba(195,229,221,.18);box-shadow:0 2px 12px rgba(0,0,0,.2);text-align:left;',
        'transform:translateY(-100%);visibility:hidden;transition:transform .3s ease,visibility 0s linear .3s}',
      '#mp-nav.is-in{transform:none;visibility:visible;transition:transform .3s ease,visibility 0s}',
      '#mp-nav,#mp-nav *{box-sizing:border-box}',
      // While Square's search is open, its bar is on top and ours steps aside.
      'html.mp-sq-show #mp-nav{visibility:hidden}',

      // site.css: .wrap, .bar, .logo, .nav (desktop, min-width 1141px)
      '#mp-nav .wrap{max-width:1344px;margin:0 auto;padding:0 clamp(24px,5vw,64px)}',
      '#mp-nav .bar{display:grid;grid-template-columns:auto 1fr auto;align-items:center;',
        'gap:clamp(32px,4vw,64px);min-height:104px}',
      '#mp-nav .logo{order:-1;display:block;min-width:0;color:#C3E5DD;line-height:0;text-decoration:none}',
      '#mp-nav .logo svg{display:block;width:216px;max-width:100%;height:auto}',
      '#mp-nav .nav{display:flex;gap:clamp(24px,2.6vw,40px);margin:0;padding:0}',
      '#mp-nav .nav a{font:900 16px/1.5 ' + COND + ';letter-spacing:normal;text-transform:none;',
        'color:#C3E5DD;text-decoration:none;padding:6px 0;border-bottom:2px solid transparent;white-space:nowrap}',
      '#mp-nav .nav a:hover{color:#C3E5DD;border-bottom-color:#E3B23A}',

      // .actions, .icon-btn, .icon, .actions .btn / .btn-primary on green
      '#mp-nav .actions{display:flex;align-items:center;justify-content:flex-end;gap:8px}',
      '#mp-nav .icon-btn{display:inline-grid;place-items:center;width:44px;height:44px;margin:0;padding:0;',
        'background:none;border:0;border-radius:0;color:#C3E5DD;cursor:pointer;text-decoration:none}',
      '#mp-nav .icon-btn:hover{color:#E3B23A}',
      '#mp-nav .icon{display:block;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.75;',
        'stroke-linecap:round;stroke-linejoin:round}',
      '#mp-nav .btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;',
        'padding:10px 16px;margin:0 0 0 8px;border:2px solid #C3E5DD;border-radius:0;background:#C3E5DD;color:#074E44;',
        'font:900 16px/1 ' + COND + ';letter-spacing:.01em;text-transform:none;text-decoration:none;white-space:nowrap;',
        'transition:background-color .12s ease,color .12s ease,border-color .12s ease}',
      '#mp-nav .btn:hover,#mp-nav .btn:focus-visible{background:#E3B23A;border-color:#E3B23A;color:#074E44}',
      '#mp-nav a:focus-visible,#mp-nav button:focus-visible{outline:3px solid #E3B23A;outline-offset:3px}',

      // .menu-toggle and .menu-panel (phones)
      '#mp-nav .menu-btn{display:none}',
      '#mp-nav .panel{display:none;position:absolute;left:0;right:0;top:100%;margin:0;background:#074E44;',
        'border-top:1px solid rgba(195,229,221,.18);padding:16px clamp(24px,5vw,64px) 24px;gap:4px;',
        'max-height:calc(100vh - 72px);overflow-y:auto}',
      '#mp-nav .panel.open{display:grid}',
      '#mp-nav .panel a:not(.btn),#mp-nav .panel .p-search{display:block;margin:0;padding:2px 0;',
        'font:700 32px/1.25 ' + DISPLAY + ';letter-spacing:.03em;text-transform:uppercase;text-align:left;',
        'color:#C3E5DD;text-decoration:none;background:none;border:0;border-radius:0;cursor:pointer}',
      '#mp-nav .panel a:not(.btn):hover,#mp-nav .panel .p-search:hover{color:#E3B23A}',
      '#mp-nav .panel .btn{margin:12px 0 0}',

      'html:not(.mp-sq-show) ' + SQ_STICKY + '{display:none!important}',

      // A partner shop's lockup is an image, not the wordmark.
      '#mp-nav .logo img{display:block;height:var(--lh);width:auto;max-width:none}',
      // Cart count, copied from Square's cart button.
      '#mp-nav .cart{position:relative}',
      '#mp-nav .cart .count{position:absolute;top:3px;right:0;min-width:18px;height:18px;padding:0 5px;',
        'border-radius:9px;background:#E3B23A;color:#074E44;font:900 11px/18px ' + COND + ';text-align:center}',
      '#mp-nav .cart .count:empty{display:none}',

      // Full-time mode (the header code repeats the first three rules so
      // there is no flash before this script runs).
      'html.mp-full header .header-content{display:none!important}',
      'html.mp-full body{padding-top:' + BAR_H + 'px!important}',
      'html.mp-full #mp-nav,html.mp-full #mp-nav.is-in{transform:none;visibility:visible;transition:none}',
      // Square's popups live low in the page's stacking order; while one is
      // open the bar steps behind it so it never covers a close button.
      'html.mp-dlg #mp-nav{z-index:0}',
      // Pickup strip: the site's .pickup bar (site.css), on top of the bar.
      // It shows Square's own pickup/delivery row and opens Square's picker.
      '#mp-nav .strip{display:none;background:#053c34}',
      'html.mp-full.mp-strip #mp-nav .strip{display:block}',
      'html.mp-full.mp-strip header .header__fulfillment{display:none!important}',
      'html.mp-full.mp-strip body{padding-top:' + (STRIP_H + BAR_H) + 'px!important}',
      '#mp-nav .strip .wrap{display:flex;align-items:center;gap:16px;min-height:' + STRIP_H + 'px;font:400 14px/1.4 "BentonSans","BentonSans-Regular",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif}',
      '#mp-nav .strip .where{all:unset;display:flex;align-items:center;gap:12px;min-width:0;cursor:pointer;color:#C3E5DD;font:inherit}',
      '#mp-nav .strip .where:hover .lbl,#mp-nav .strip .where:focus-visible .lbl{text-decoration:underline;text-underline-offset:.2em}',
      '#mp-nav .strip .where:focus-visible{outline:3px solid #E3B23A;outline-offset:3px}',
      '#mp-nav .strip strong{font:900 14px/1.4 ' + COND + '}',
      '#mp-nav .strip .when{all:unset;color:#A8C4BD;white-space:nowrap;cursor:pointer;font:inherit}',
      '#mp-nav .strip .when:hover,#mp-nav .strip .when:focus-visible{color:#C3E5DD;text-decoration:underline;text-underline-offset:.2em}',
      '#mp-nav .strip .when:focus-visible{outline:3px solid #E3B23A;outline-offset:3px}',
      '#mp-nav .strip .chev{flex-shrink:0;transition:transform .15s ease}',
      '#mp-nav .strip .where[aria-expanded=true] .chev{transform:rotate(180deg)}',
      '#mp-nav .strip .lbl{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '@media(max-width:600px){#mp-nav .strip .when{display:none}#mp-nav .strip .where{font-size:13px;max-width:100%}#mp-nav .strip .wrap{gap:10px}}',
      // Our shop list: the site's .pickup-list (site.css), under the strip.
      '#mp-nav .strip .wrap{position:relative}',
      '#mp-nav .picks{display:none;position:absolute;left:clamp(24px,5vw,64px);top:100%;z-index:2;',
        'width:min(544px,calc(100% - 2 * clamp(24px,5vw,64px)));padding:8px;margin:0;text-align:left;',
        'background:#E1F2ED;color:#074E44;border:1px solid rgba(7,78,68,.2);box-shadow:0 12px 32px rgba(0,0,0,.18);',
        'max-height:calc(100vh - ' + (STRIP_H + 24) + 'px);overflow-y:auto}',
      '#mp-nav .picks.open{display:grid}',
      '#mp-nav .picks .hd{display:none;margin:0;padding:10px 12px 6px;font:700 28px/1 ' + DISPLAY + ';',
        'letter-spacing:.02em;text-transform:uppercase;color:#074E44}',
      'html.mp-choose #mp-nav .picks .hd{display:block}',
      '#mp-nav .picks .pick{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:208px 1fr;',
        'align-items:baseline;gap:2px 24px;padding:12px}',
      '#mp-nav .picks .pick+.pick{border-top:1px solid rgba(7,78,68,.12)}',
      '#mp-nav .picks .pick:hover,#mp-nav .picks .pick:focus-visible,#mp-nav .picks .pick[aria-current=true]{background:rgba(7,78,68,.07)}',
      '#mp-nav .picks .pick:focus-visible{outline:3px solid #E3B23A;outline-offset:-3px}',
      '#mp-nav .picks .n{font:900 16px/1.3 ' + COND + ';color:#074E44}',
      '#mp-nav .picks .pick[aria-current=true] .n:after{content:"";display:inline-block;width:8px;height:8px;margin-left:8px;',
        'border-radius:50%;background:#E3B23A;vertical-align:2px}',
      '#mp-nav .picks .a{font:400 14px/1.4 "BentonSans","BentonSans-Regular",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif;color:#47665F}',
      '#mp-nav .picks .more{all:unset;box-sizing:border-box;cursor:pointer;margin-top:4px;padding:12px;',
        'border-top:1px solid rgba(7,78,68,.2);font:900 14px/1.3 ' + COND + ';color:#074E44;text-decoration:underline;text-underline-offset:.2em}',
      '#mp-nav .picks .more:hover,#mp-nav .picks .more:focus-visible{background:rgba(7,78,68,.07)}',
      // Delivery, offered outright (guests read the pickup default as "no
      // delivery", 2026-12-08): a button in the strip and one in the list.
      '#mp-nav .picks .alt{display:flex;align-items:center;gap:8px;margin-top:4px;padding:12px;border-top:1px solid rgba(7,78,68,.2)}',
      '#mp-nav .picks .alt .more{margin:0;border:0;padding:12px}',
      '#mp-nav .picks .dlv-go{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 16px;',
        'border:1.5px solid rgba(7,78,68,.35);color:rgba(7,78,68,.7);font:900 15px/1 ' + COND + '}',
      '#mp-nav .picks .dlv-go:hover,#mp-nav .picks .dlv-go:focus-visible{border-color:#074E44;color:#074E44;background:rgba(7,78,68,.07)}',
      '#mp-nav .picks .dlv-go:focus-visible{outline:3px solid #074E44;outline-offset:2px}',
      // Pickup | Delivery switch (the site's .pickup .mode, site.css): the
      // one in use filled, the other greyed until hovered.
      '#mp-nav .strip .mode{margin-left:auto;display:inline-flex;flex-shrink:0;border:1px solid rgba(195,229,221,.35)}',
      '#mp-nav .strip .mode button{all:unset;box-sizing:border-box;cursor:pointer;min-height:26px;padding:0 11px;display:inline-flex;align-items:center;',
        'white-space:nowrap;font:900 12.5px/1 ' + COND + ';color:rgba(195,229,221,.55)}',
      '#mp-nav .strip .mode button:hover{color:#C3E5DD;background:rgba(195,229,221,.1)}',
      '#mp-nav .strip .mode button[aria-pressed=true]{background:#C3E5DD;color:#074E44;cursor:default}',
      '#mp-nav .strip .mode button:focus-visible{outline:3px solid #E3B23A;outline-offset:1px}',
      '@media(max-width:600px){#mp-nav .picks{left:16px;width:calc(100% - 32px)}#mp-nav .picks .pick{grid-template-columns:1fr}}',
      // First visit: Square's forced popup is hidden and our list stands in,
      // over a veil, until a shop is picked.
      '#mp-veil{display:none;position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.32)}',
      'html.mp-choose #mp-veil{display:block}',
      'html.mp-sqhide div:has(> div > [role=dialog] .select-location-modal),',
      'html.mp-sqhide div:has(+ div > div > [role=dialog] .select-location-modal){display:none!important}',
      'html.mp-sqhide body{overflow:auto!important}',

      // Square's own picker (pickup time, delivery), in the site's colours:
      // light paper, green type, square corners, no faint logo up top.
      // Its selected date/time keep Square's teal: those colours are baked
      // into generated class names with nothing stable to hook.
      SQ_DLG + ' .fulfillment-modal__header{display:none!important}',
      SQ_DLG + ' :is(.modal__max-height,.modal__fixed-height,.select-location-modal,.w-block-background,section,.carousel__arrow-icon){background-color:#E1F2ED!important}',
      SQ_DLG + '{background:#E1F2ED!important;border-radius:0!important}',
      SQ_DLG + ' :is(h1,h2,h3,h4,p,label,.location-finder__label):not(button *){color:#074E44!important}',
      SQ_DLG + ' :is(h1,h2,.location-info__title){font-family:' + DISPLAY + '!important;font-weight:700!important;text-transform:uppercase;letter-spacing:.02em}',
      SQ_DLG + ' .location-details__left-col p:first-child{font-family:' + COND + '!important;font-weight:900!important}',
      SQ_DLG + ' :is(button,label,input,.select-location-tile,.segmented-control){border-radius:0!important}',
      SQ_DLG + ' button{--color-main:#074E44!important;--color-contrast:#C3E5DD!important;--color-hover:#E3B23A!important;',
        '--color-active:#E3B23A!important;--color-focus:#E3B23A80!important}',
      SQ_DLG + ' input[type=radio]{accent-color:#074E44}',
      // "Pickup at 388 Centre St" at the top: Square paints its text black, so
      // it goes outlined on paper instead of a green fill.
      SQ_DLG + ' .fulfillment-location-button{background:transparent!important;border:1.5px solid #074E44!important}',
      SQ_DLG + ' .fulfillment-location-button:hover{background:rgba(7,78,68,.07)!important}',
      SQ_DLG + ' .fulfillment-location-button *{color:#074E44!important}',
      SQ_DLG + ' .fulfillment-location-button path{fill:#074E44!important}',
      SQ_DLG + ' .fulfillment-location-button p{font-family:' + COND + '!important;font-weight:900!important}',
      // The footer waits for Square's page, or it shows up alone while
      // Square's loading screen is still up.
      'html:not(.mp-ready) #mp-foot{display:none}',
      // Square's cart page has its own "Continue Shopping / Mike & Patty's"
      // row; under the bar it is a second header. (The slide-in cart keeps it.)
      'html.mp-full .cko:not(.cko--flyover) .cko__header{display:none}',

      // Cart (the /s/cart page and the slide-in cart): the site's light paper
      // field with green type, instead of Square's all-green theme. Square's
      // cart keeps readable class names (cart-item, tip-option, cart-cta...);
      // its buttons take their colours from --color-* variables.
      '.cko,.cko .cko-app,.cko .cko__body,.cko .cko__footer{background:#E1F2ED!important;color:#074E44!important}',
      '.cko .cko-app *:not(svg):not(path):not(img){color:#074E44!important;border-color:rgba(7,78,68,.18)!important}',
      '.cko button{--color-main:#074E44!important;--color-contrast:#C3E5DD!important;--color-hover:#E3B23A!important;',
        '--color-active:#E3B23A!important;--color-focus:#E3B23A80!important}',
      '.cko .cko-app h1{font-family:' + DISPLAY + '!important;text-transform:uppercase;letter-spacing:.01em}',
      '.cko .checkout-section-header-text{font:900 1.0625rem/1.2 ' + COND + '!important;text-transform:none!important}',
      '.cko .cart-item__image{background:#F4FAF8!important}',
      '.cko .tip-option,.cko .cart-add-more-items-button{background:transparent!important;border:1.5px solid #074E44!important;border-radius:0!important}',
      '.cko .tip-option[aria-pressed=true]{background:#074E44!important}',
      '.cko .cko-app .tip-option[aria-pressed=true] *{color:#C3E5DD!important}',
      '.cko .cart-item__actions button{background:transparent!important;border:1.5px solid rgba(7,78,68,.35)!important;border-radius:0!important}',
      '.cko .cart-item__actions button svg,.cko .cart-item__actions button svg *{fill:#074E44!important;color:#074E44!important}',
      '.cko .continue-to-checkout-button{background:#074E44!important;border-radius:0!important;font-family:' + COND + '!important}',
      '.cko .continue-to-checkout-button:hover{background:#E3B23A!important}',
      '.cko .cko-app .continue-to-checkout-button span:not(svg){color:#C3E5DD!important}',
      '.cko .cko-app .continue-to-checkout-button:hover span:not(svg){color:#074E44!important}',
      '.cko .cart--warning,.cko .order-discount-add-input,.cko .order-discount-add-input *{background:#F4FAF8!important}',

      '@media(max-width:' + MOBILE_MAX + 'px){',
        '#mp-nav .bar{grid-template-columns:44px 1fr 44px;gap:12px;min-height:72px}',
        '#mp-nav .nav,#mp-nav .actions .btn,#mp-nav .hide-sm{display:none}',
        '#mp-nav .menu-btn{display:inline-grid}',
        '#mp-nav .logo{order:0;justify-self:center}',
        '#mp-nav .logo svg{width:176px}',
        '#mp-nav .logo img{height:var(--lh-sm)}',
        'html.mp-full body{padding-top:' + BAR_H_SM + 'px!important}',
        'html.mp-full.mp-strip body{padding-top:' + (STRIP_H + BAR_H_SM) + 'px!important}}',
      '@media(min-width:' + (MOBILE_MAX + 1) + 'px){#mp-nav .panel.open{display:none}}',
      '@media(min-width:' + (MOBILE_MAX + 1) + 'px) and (max-width:1260px){#mp-nav .bar{gap:32px}#mp-nav .nav{gap:20px}}',
      '@media(prefers-reduced-motion:reduce){#mp-nav,#mp-nav.is-in,#mp-nav .btn{transition:none}}'
    ].join('');
    doc.head.appendChild(style);

    var links = LINKS.map(function (l) {
      return '<a href="' + SITE + l[1] + '">' + l[0] + '</a>';
    }).join('');

    bar = doc.createElement('div');
    bar.id = 'mp-nav';
    bar.innerHTML =
      '<div class="strip"><div class="wrap">' +
        '<button type="button" class="where" aria-controls="mp-picks" aria-expanded="false">' + icon('pin') + '<span class="lbl"></span>' + CHEV + '</button>' +
        '<button type="button" class="when"></button>' +
        '<div class="mode" role="group" aria-label="How to get it">' +
          '<button type="button" data-mode="pickup" aria-pressed="true">Pickup</button>' +
          '<button type="button" data-mode="delivery" aria-pressed="false">Delivery</button></div>' +
        '<div class="picks" id="mp-picks" role="group" aria-label="Pickup location"></div>' +
      '</div></div>' +
      '<div class="wrap bar">' +
        '<nav class="nav" aria-label="Main">' + links + '</nav>' +
        '<button type="button" class="icon-btn menu-btn" aria-expanded="false" ' +
          'aria-controls="mp-nav-panel" aria-label="Open navigation">' + icon('menu') + '</button>' +
        (SHOP
          ? '<a class="logo" href="' + SHOP.href + '" aria-label="' + SHOP.label + '">' +
              '<img src="' + SHOP.src + '" alt="" width="' + SHOP.w + '" height="' + SHOP.h + '" ' +
              'style="--lh:' + SHOP.show + 'px;--lh-sm:' + SHOP.showSm + 'px"></a>'
          : '<a class="logo" href="' + SITE + '/" aria-label="Mike &amp; Patty&#39;s home">' + WORDMARK + '</a>') +
        '<div class="actions">' +
          '<a class="icon-btn hide-sm" href="' + SITE + '/locations/" aria-label="Locations">' + icon('pin') + '</a>' +
          '<a class="icon-btn hide-sm" href="' + REWARDS_ACCOUNT + '" aria-label="Rewards account">' + icon('user') + '</a>' +
          '<a class="icon-btn cart" href="/s/cart" aria-label="Cart">' + icon('bag') + '<span class="count"></span></a>' +
          '<a class="btn" href="' + ORDER + '">Order online</a>' +
        '</div>' +
      '</div>' +
      '<nav class="panel" id="mp-nav-panel" aria-label="Menu">' + links +
        '<button type="button" class="p-search">Search</button>' +
        '<a class="btn" href="' + ORDER + '">Order online</a>' +
      '</nav>';
    doc.body.appendChild(bar);
    var veil = doc.createElement('div');
    veil.id = 'mp-veil';
    doc.body.appendChild(veil);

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
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
    // A tap outside closes it; a tap on a link navigates and closes.
    doc.addEventListener('click', function (e) {
      if (!bar.contains(e.target)) setOpen(false);
    });
    panel.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('a')) setOpen(false);
    });

    // --- search: hand off to Square's own search -------------------------
    // Square's search field lives inside the sticky bar we hid, and it is a
    // Vue component with no URL to link to. So: un-hide the bar, click
    // Square's button, and re-hide once the field is gone. Polling beats a
    // MutationObserver here: the bar is a Vue subtree that re-renders often,
    // and all we need to know is whether search is still open.
    var searchTimer = null;
    function releaseSquare() {
      doc.documentElement.classList.remove('mp-sq-show');
      if (searchTimer) { clearInterval(searchTimer); searchTimer = null; }
    }
    // Square flags its open search by adding "visible" to .search__wrap
    // (verified live 2026-11-14). The <input> and the "Close search" button
    // both keep full height after it closes, so only the class is a signal.
    function squareSearchOpen() {
      var sq = squareSticky();
      return !!(sq && sq.querySelector('.search__wrap.visible'));
    }
    function openSquareSearch() {
      var sq = squareSticky();
      if (!sq) { location.href = ORDER; return; }   // nothing to hand to
      doc.documentElement.classList.add('mp-sq-show');
      var btn = null, all = sq.querySelectorAll('button'), k;
      for (k = 0; k < all.length; k++) {
        if (all[k].getAttribute('aria-label') === 'Search') { btn = all[k]; break; }
      }
      if (!btn) { releaseSquare(); location.href = ORDER; return; }
      btn.click();
      // Give Vue a beat to mount the field, then watch for it closing.
      setTimeout(function () {
        if (!squareSearchOpen()) { releaseSquare(); return; }
        var waited = 0;
        searchTimer = setInterval(function () {
          waited += 250;
          // 90s backstop: whatever else goes wrong, Square's bar does not stay up.
          if (!squareSearchOpen() || waited > 90000) releaseSquare();
        }, 250);
      }, 350);
    }
    bar.querySelector('.p-search').addEventListener('click', function () {
      setOpen(false);          // close the panel first or it covers the field
      openSquareSearch();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && searchTimer) releaseSquare();
    });

    // --- scroll ------------------------------------------------------------
    if (FULL) { bar.classList.add('is-in'); return; }   // always shown
    // Direction alone is too twitchy (a trackpad bounce flips it), so
    // accumulate distance per direction and require a real move to dismiss.
    var last = window.scrollY, up = 0, down = 0, ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        ticking = false;
        var y = window.scrollY, delta = y - last;
        last = y;
        if (delta < 0) { up -= delta; down = 0; } else { down += delta; up = 0; }
        if (y <= SHOW_AFTER) {
          bar.classList.remove('is-in');
          setOpen(false);              // never leave the menu orphaned
          up = down = 0;
          return;
        }
        if (up > UP_TRIGGER) bar.classList.add('is-in');
        else if (down > DOWN_HIDE) { bar.classList.remove('is-in'); setOpen(false); }
      });
    }, { passive: true });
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

  // Vue re-renders on route changes and would restore Square's wording, so
  // re-apply on DOM churn (debounced; the regex stops matching once the text
  // is ours, so this cannot feed itself). The same pass puts our bar back if
  // anything ever detaches it.
  // Is one of Square's popups open? Their dialogs stay in the DOM when
  // closed, so check for a visible one; .cko is the slide-in cart.
  function syncDialogs() {
    syncPicker();
    // Only the slide-in cart: on /s/cart the .cko is the page itself.
    var open = false, ds = document.querySelectorAll('[role=dialog], .cko--flyover:not(.cko--close)');
    for (var i = 0; i < ds.length && !open; i++) {
      var r = ds[i].getBoundingClientRect();
      if (r.width && r.height && getComputedStyle(ds[i]).visibility !== 'hidden') open = true;
    }
    document.documentElement.classList.toggle('mp-dlg', open);
  }
  // Square's cart button reads "1 items"; show that number on our bag.
  function syncCart() {
    if (!bar) return;
    var sq = document.querySelector('button.mini-cart-icon, button[aria-label="Cart icon"]');
    var n = sq ? parseInt((sq.textContent || '').replace(/^\D+/, ''), 10) : 0;
    var el = bar.querySelector('.cart .count'), txt = n > 0 ? String(n) : '';
    if (el && el.textContent !== txt) el.textContent = txt;
    var a = bar.querySelector('.cart');
    if (a) a.setAttribute('aria-label', n > 0 ? 'Cart, ' + n + (n === 1 ? ' item' : ' items') : 'Cart');
  }

  // ---------------------------------------------------------------------
  // PICKER: our shop list in place of Square's location popup.
  // Square's popup is a Vue dialog whose class names are regenerated on
  // every Square release, so we don't restyle it into shape: the strip's shop
  // name opens our list (the site's), and picking a shop reloads the page
  // with ?location=<id>, Square's own switch (no popup, remembered, checked
  // live 2026-12-03 from a first visit). Square's popup is still used for
  // the pickup time and for delivery: the strip's time and the list's last
  // line open it on purpose (sqAllowed). Any time Square opens its location
  // view by itself (the forced "Select location" on a first visit), we hide
  // it and show our list instead, held open over a veil until a shop is
  // picked. Sites without a list in PICK_SHOPS (Bow Market, Flourhouse)
  // skip all this and the strip opens Square's popup as before.
  // ---------------------------------------------------------------------
  var sqAllowed = false, choosing = false;
  function currentId() {
    var id = (location.search.match(/[?&]location=(L[A-Z0-9]+)/) || [])[1];
    if (!id) { try { id = JSON.parse(localStorage.getItem('order-online:selected-location')).locationID; } catch (e) {} }
    return id || '';
  }
  function shopList() {
    return PICK_SHOPS && PICK_SHOPS.map(function (s) { return { id: s[0], name: s[1], street: s[2], url: s[3] || '' }; });
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function picksOpen() { return !!bar && bar.querySelector('.picks').classList.contains('open'); }
  // Open (fills it fresh from Square's store) or close our list. Returns
  // false when there is no list to show.
  function setPicks(open) {
    if (!bar) return false;
    var p = bar.querySelector('.picks');
    if (open) {
      var list = shopList();
      if (!list) return false;
      var cur = choosing ? '' : currentId();
      p.innerHTML = '<p class="hd">Choose a pickup location</p>' + list.map(function (s) {
        return '<button type="button" class="pick" data-id="' + s.id + '"' + (s.url ? ' data-url="' + esc(s.url) + '"' : '') + (s.id === cur ? ' aria-current="true"' : '') + '>' +
          '<span class="n">' + esc(s.name) + '</span><span class="a">' + esc(s.street) + '</span></button>';
      }).join('') + '<div class="alt"><button type="button" class="dlv-go">' + DLV_ICON + '<span>Switch to delivery</span></button>' +
        '<button type="button" class="more">Pick up later</button></div>';
    }
    p.classList.toggle('open', open);
    bar.querySelector('.strip .where').setAttribute('aria-expanded', open ? 'true' : 'false');
    return true;
  }
  function pickShop(id) {
    if (!choosing && id === currentId()) { setPicks(false); return; }
    var q = location.search.replace(/^\?/, '').split('&').filter(function (kv) { return kv && !/^location=/.test(kv); });
    q.push('location=' + id);
    location.href = location.pathname + '?' + q.join('&');
  }
  // Square's popup, on purpose: the pickup time, or delivery.
  function openSquarePicker() {
    sqAllowed = true;
    var wasChoosing = choosing;
    setChoosing(false);
    setPicks(false);
    if (wasChoosing) return;          // Square's popup is already open behind ours
    clickSquareEdit();
  }
  // Square's "change pickup" button, which opens its popup. On phones Square
  // only renders its header row while the page is scrolled to the very top
  // (checked live 2026-12-10: gone at scrollY 100+, back at 0), so after any
  // scroll the strip's Pickup | Delivery switch had nothing to click. When
  // it's missing: jump to the top, wait for Vue to mount it, click, and put
  // the scroll back. The popup is its own dialog and stays open.
  function clickSquareEdit() {
    var sel = 'header .site-wide-fulfillment__edit';
    var b = document.querySelector(sel);
    if (b) { b.click(); return; }
    var y = window.scrollY, t0 = Date.now();
    window.scrollTo({ top: 0, behavior: 'instant' });
    (function wait() {
      var b2 = document.querySelector(sel);
      if (b2) { b2.click(); window.scrollTo({ top: y, behavior: 'instant' }); return; }
      if (Date.now() - t0 < 2000) setTimeout(wait, 40);
      else window.scrollTo({ top: y, behavior: 'instant' });
    })();
  }
  // Square's popup, straight to its Delivery tab: time view -> "Pickup at
  // ..." -> location view -> Delivery. m-segment--delivery is Square's own
  // stable class (the rest are regenerated per release).
  function openSquareDelivery() { openSquareMode('delivery'); }
  function openSquareMode(mode) {
    openSquarePicker();
    var t0 = Date.now();
    (function step() {
      var seg = document.querySelector('[role=dialog] .m-segment--' + mode);
      if (seg) { seg.click(); return; }
      var loc = document.querySelector('[role=dialog] .fulfillment-location-button');
      if (loc && !loc.mpClicked) { loc.mpClicked = true; loc.click(); }
      if (Date.now() - t0 < 6000) setTimeout(step, 120);
    })();
  }
  function setChoosing(on) {
    choosing = on;
    var html = document.documentElement;
    html.classList.toggle('mp-sqhide', on);
    html.classList.toggle('mp-choose', on);
    syncStrip();
  }
  function syncPicker() {
    if (!FULL || !bar) return;
    var sqOpen = document.querySelector('[role=dialog] .select-location-modal, [role=dialog] .modal__fixed-height');
    if (!sqOpen) sqAllowed = false;   // Square's popup has closed
    // Square's time view is open: the customer is in Square's own popup (the
    // strip's time, or the cart's "How to get it · Edit"). Its "Pickup at ..."
    // button leads to the location view, where pickup/delivery is switched;
    // that is theirs, not the forced first-visit popup. Before 2026-12-08 we
    // hid it and showed our list in a strip the cart page doesn't have, which
    // left a blank page (reported from the cart's Edit -> switch to delivery).
    if (document.querySelector('[role=dialog] .modal__fixed-height')) sqAllowed = true;
    var stripShown = document.documentElement.classList.contains('mp-strip') && !/^\/s\//.test(location.pathname);
    var forced = !sqAllowed && stripShown && !!document.querySelector('[role=dialog] .select-location-modal');
    if (forced && !choosing && setPicks(true)) setChoosing(true);
    else if (!forced && choosing) { setChoosing(false); setPicks(false); }
  }

  // Copy Square's pickup row into our strip ("Pickup from 388 Centre St" /
  // "Tomorrow at 8:15 AM" -> "Pickup from Jamaica Plain"). Full mode only.
  function shopName(street) {
    var id = currentId();
    if (id && SHOP_NAMES[id]) return SHOP_NAMES[id];
    for (var i = 0; i < STREET_NAMES.length; i++) if (STREET_NAMES[i][0].test(street)) return STREET_NAMES[i][1];
    return street;
  }
  function syncStrip() {
    if (!FULL || !bar) return;
    var row = document.querySelector('header .site-wide-fulfillment__text');
    var ps = row ? row.querySelectorAll('p') : [];
    var main = ps[0] ? ps[0].textContent.replace(/\s+/g, ' ').trim() : '';
    var m = main.match(/^(Pickup from|Deliver(?:y)? to|Shipping to|Dine in at)\s+(.+)$/i);
    var html = document.documentElement;
    // No row: on the cart page that means no strip. Elsewhere Square drops
    // the row once the page scrolls (and re-renders it while its picker is
    // open), so keep what we had.
    if (!document.querySelector('header .header__fulfillment')) {
      if (/^\/s\/(cart|checkout)/.test(location.pathname) || !bar.querySelector('.strip .lbl').innerHTML) html.classList.remove('mp-strip');
      return;
    }
    if (!main && !choosing) return;
    // While our list stands in for Square's first-visit popup, Square's row
    // already names the shop it preselected; nothing is chosen yet.
    var lbl = choosing ? 'Choose a pickup location'
      : m ? m[1] + ' <strong>' + (/^pickup/i.test(m[1]) ? shopName(m[2]) : m[2]) + '</strong>' : main;
    var el = bar.querySelector('.strip .lbl');
    if (el.innerHTML !== lbl) el.innerHTML = lbl;
    var when = choosing ? '' : ps[1] ? ps[1].textContent.replace(/\s+/g, ' ').trim() : '';
    var w = bar.querySelector('.strip .when');
    if (w.textContent !== when) w.textContent = when;
    html.classList.add('mp-strip');
    var dlv = !!m && /^deliver/i.test(m[1]);   // Square writes "Deliver to ..."
    html.classList.toggle('mp-delivery', dlv);
    [].forEach.call(bar.querySelectorAll('.strip .mode button'), function (b) {
      var on = (b.getAttribute('data-mode') === 'delivery') === dlv ? 'true' : 'false';
      if (b.getAttribute('aria-pressed') !== on) b.setAttribute('aria-pressed', on);
    });
  }
  function syncReady() {
    var html = document.documentElement;
    if (html.classList.contains('mp-ready')) return;
    if (!document.querySelector('body > .loading-view') && document.querySelector('body > .app-container')) html.classList.add('mp-ready');
  }

  function watchBody() {
    retextSquareCTA();
    syncCart();
    syncStrip();
    syncReady();
    setTimeout(function () { document.documentElement.classList.add('mp-ready'); }, 10000);   // never hide it for good
    syncDialogs();
    if (bar) {
      // Shop name: our list (or Square's popup where there is no list).
      bar.querySelector('.strip .where').addEventListener('click', function () {
        if (choosing) return;
        if (setPicks(!picksOpen())) return;
        clickSquareEdit();
      });
      bar.querySelector('.strip .when').addEventListener('click', openSquarePicker);
      bar.querySelector('.strip .mode').addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button') : null;
        if (b && b.getAttribute('aria-pressed') !== 'true') openSquareMode(b.getAttribute('data-mode'));
      });
      // Arriving from the site's "Delivery" switch (?mp=delivery): open
      // Square's delivery form once its row is there, then drop the flag.
      if (/[?&]mp=delivery(&|$)/.test(location.search)) {
        var q = location.search.replace(/^\?/, '').split('&').filter(function (kv) { return kv && kv !== 'mp=delivery'; }).join('&');
        try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash); } catch (e) {}
        var t1 = Date.now();
        (function wait() {
          if (document.querySelector('header .site-wide-fulfillment__edit') || choosing) openSquareDelivery();
          else if (Date.now() - t1 < 15000) setTimeout(wait, 200);
        })();
      }
      bar.querySelector('.picks').addEventListener('click', function (e) {
        var t = e.target.closest ? e.target.closest('button') : null;
        if (!t) return;
        if (t.classList.contains('more')) openSquarePicker();
        else if (t.classList.contains('dlv-go')) openSquareDelivery();
        else if (t.getAttribute('data-url')) location.href = t.getAttribute('data-url');
        else if (t.getAttribute('data-id')) pickShop(t.getAttribute('data-id'));
      });
      // Outside click or Escape closes it (not while it stands in for
      // Square's first-visit popup: a shop has to be picked).
      document.addEventListener('click', function (e) {
        if (picksOpen() && !choosing && !e.target.closest('#mp-nav .strip')) setPicks(false);
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && picksOpen() && !choosing) setPicks(false);
      });
    }
    if (!window.MutationObserver) { document.documentElement.classList.add('mp-ready'); return; }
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
        syncReady();
        if (bar && !bar.isConnected) document.body.appendChild(bar);
        placeFooter();
      }, 120);
    }).observe(document.body, { childList: true, subtree: true });
    // Closing the cart only flips a class, which the observer above skips:
    // look again shortly after any click or key.
    function later() { setTimeout(syncDialogs, 60); setTimeout(syncDialogs, 450); }
    document.addEventListener('click', later, true);
    document.addEventListener('keyup', later, true);
  }

  // ---------------------------------------------------------------------
  // IMAGE PASS
  //
  // Square's pages ship many images, none lazy, and ask for them at absurd
  // sizes (the header logo was fetched at 2400x867 and painted at 314x113).
  // The server HTML contains no <img> tags: Square's Vue app creates every one
  // at runtime, after this script has run, so we can fix them on the way in.
  //
  // Two rules keep it safe:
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
        var r = img.getBoundingClientRect();
        if (!r.width) return;                       // not laid out yet
        if (r.top > vh && img.loading !== 'lazy') img.loading = 'lazy';
        if (!img.decoding) img.decoding = 'async';
        if (img.complete) return;                   // rule 1
        var src = img.currentSrc || img.src || '';
        var m = src.match(/[?&]width=(\d+)/);
        if (!m) return;
        var need = stepped(r.width * dpr);
        // Only intervene when the saving is real.
        if (+m[1] <= need * 1.5) return;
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
      if (img.dataset && img.dataset.mpSeen) return;
      if (img.dataset) img.dataset.mpSeen = '1';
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
  // FOOTER: the site's footer (site/templates/base.html), in place of
  // Square's. Same on every Square site; only the logo changes (SHOP).
  // ---------------------------------------------------------------------
  var foot;
  var FOOT_LINKS = [
    [['Menu', SITE + '/menu/'], ['Locations', SITE + '/locations/'], ['Catering', SITE + '/catering/'], ['Rewards', SITE + '/rewards/']],
    [['Gift cards', SITE + '/gift-cards/'], ['Merch', 'https://order.mikeandpattys.com/shop/merch/57'], ['Instagram', 'https://www.instagram.com/mikeandpattys']],
    [['About', SITE + '/about/'], ['Press', SITE + '/press/'], ['FAQ', SITE + '/faq/'], ['Contact', SITE + '/contact/'],
      ['Careers', 'https://gotlanded.com/jobs/c/jdam-llc-m-a-brands']]
  ];
  function buildFooter() {
    var doc = document;
    if (doc.getElementById('mp-foot')) return;
    var F = '#mp-foot';
    var BODY = '"BentonSans","BentonSans Regular",system-ui,-apple-system,"Helvetica Neue",Arial,sans-serif';
    var style = doc.createElement('style');
    style.textContent = [
      // Square's own footer goes; the slide-in cart's "Secure checkout" stays.
      '.main-container>footer,footer.site-footer:not(' + F + '){display:none!important}',
      F + '{position:relative;z-index:1;background:#074E44;color:#C3E5DD;padding:40px 0 28px;font:400 1rem/1.5 ' + BODY + ';text-align:left}',
      F + ' *{box-sizing:border-box}',
      F + ' .wrap{max-width:1344px;margin:0 auto;padding:0 clamp(24px,5vw,64px);display:grid;grid-template-columns:auto auto;justify-content:space-between;gap:24px 64px;align-items:start}',
      F + ' a{color:inherit}',
      F + ' .brand{display:grid;gap:32px;justify-items:start}',
      F + ' .mark{display:block;line-height:0}',
      F + ' .mark img{display:block;width:auto;height:var(--fh);max-width:100%}',
      F + ' .mark .flag{width:11rem;height:auto;transform:rotate(-6.9deg);margin-top:4px}',
      F + ' .email{display:grid;gap:6px;justify-items:start;width:min(100%,24rem);margin:0}',
      F + ' .email p{margin:0;font-size:.9375rem;color:#A8C4BD}',
      F + ' .email .t{font:900 1.5rem/1 ' + DISPLAY + ';text-transform:uppercase;color:#C3E5DD}',
      F + ' .row{display:flex;gap:8px;width:100%;max-width:26rem;margin-top:10px}',
      F + ' input[type=email]{flex:1;min-width:0;min-height:44px;padding:10px 14px;font:inherit;font-size:1rem;background:#053c34;color:#C3E5DD;border:1px solid rgba(195,229,221,.35);border-radius:0;margin:0}',
      F + ' input::placeholder{color:#A8C4BD;opacity:1}',
      F + ' input:focus{outline:3px solid #E3B23A;outline-offset:0}',
      F + ' button{min-height:44px;padding:0 20px;border:0;border-radius:0;background:#C3E5DD;color:#074E44;font:900 .9375rem/1 ' + COND + ';cursor:pointer;flex-shrink:0}',
      F + ' button:hover,' + F + ' button:focus-visible{background:#E3B23A}',
      F + ' .vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',
      F + ' nav{display:grid;grid-template-columns:repeat(3,max-content);gap:0 clamp(48px,7vw,112px)}',
      F + ' ul{margin:0;padding:0;list-style:none}',
      F + ' nav a{font:900 .9375rem/1.2 ' + COND + ';text-decoration:none;display:inline-flex;min-height:34px;align-items:center}',
      F + ' nav a:hover,' + F + ' .legal a:hover{color:#E3B23A}',
      F + ' .legal{grid-column:1/-1;margin:8px 0 0;padding-top:16px;border-top:1px solid rgba(195,229,221,.18);display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 24px;font-size:.875rem;color:#C3E5DD}',
      F + ' .legal a{text-underline-offset:.2em}',
      '@media(max-width:600px){' + F + ' .wrap{grid-template-columns:1fr;justify-content:stretch}' +
        F + ' nav{grid-template-columns:repeat(3,1fr);column-gap:16px}' +
        F + ' .mark img{height:calc(var(--fh) * .85)}}'
    ].join('');
    doc.head.appendChild(style);

    var mark = SHOP
      ? '<a class="mark" href="' + SHOP.href + '" aria-label="' + SHOP.label + '"><img src="' + (SHOP.foot.src || SHOP.src) +
          '" alt="" width="' + (SHOP.foot.w || SHOP.w) + '" height="' + (SHOP.foot.h || SHOP.h) + '" loading="lazy" style="--fh:' +
          SHOP.foot.h_px + 'px"></a>'
      : '<a class="mark" href="' + SITE + '/" aria-label="Mike &amp; Patty&#39;s home"><img class="flag" src="' + BRAND +
          'M%26P%20Flag_Mint.svg" alt="" width="436" height="153" loading="lazy"></a>';
    var nav = FOOT_LINKS.map(function (col) {
      return '<ul>' + col.map(function (l) { return '<li><a href="' + l[1] + '">' + l[0] + '</a></li>'; }).join('') + '</ul>';
    }).join('');
    foot = doc.createElement('footer');
    foot.id = 'mp-foot';
    foot.innerHTML =
      '<div class="wrap">' +
        '<div class="brand">' + mark +
          // The email list lives in Square Marketing: Join opens Square's sign-up.
          '<form class="email" action="https://squareup.com/outreach/ng8WhH/subscribe" method="POST" target="_blank">' +
            '<p class="t">Get the M&amp;P email</p><p>New sandos, openings and deals.</p>' +
            '<div class="row"><label class="vh" for="mp-foot-email">Email address</label>' +
              '<input id="mp-foot-email" type="email" name="email_address" placeholder="Your email address" autocomplete="email" required>' +
              '<input type="hidden" name="embed" value="true"><button type="submit">Join</button></div>' +
          '</form>' +
        '</div>' +
        '<nav aria-label="Footer">' + nav + '</nav>' +
        '<p class="legal"><span>© ' + new Date().getFullYear() + ' Mike &amp; Patty&#39;s · Breakfast &amp; lunch since 2008</span> ' +
          '<span>Branding &amp; design by <a href="https://seena.design">Seena</a></span></p>' +
      '</div>';
    placeFooter();
  }
  // Right after Square's app, so it sits at the bottom of every page. When
  // this runs Square's page is still <div class="loading-view"> + <div
  // id="app">, and Vue swaps #app for .app-container once it mounts, so
  // the body observer calls this again until the footer follows the app.
  function placeFooter() {
    if (!foot) return;
    var app = document.querySelector('body > .app-container') || document.querySelector('body > #app');
    if (app) { if (app.nextElementSibling !== foot) app.insertAdjacentElement('afterend', foot); }
    else if (!foot.isConnected) document.body.appendChild(foot);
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
