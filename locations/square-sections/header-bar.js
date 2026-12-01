/* Mike & Patty's — scroll-up header bar
 * ---------------------------------------------------------------------------
 * Served from locations.mikeandpattys.com, loaded by a one-line tag in
 * Square -> Website settings -> Tracking tools -> Add custom header code:
 *
 *   <script src="https://locations.mikeandpattys.com/square-sections/header-bar.js" defer></script>
 *
 * Edit, commit, push. Pages picks it up (~10 min cache). Never re-pasted.
 *
 * LAYOUT
 * Three columns: links | pennant | Order Online. The grid is 1fr auto 1fr so
 * the pennant is optically centred in the BAR, not merely placed after the
 * links — the side columns can be wildly different widths and the flag stays
 * put. Below MOBILE_MAX the left column swaps to a hamburger that drops the
 * same links in a panel; the centre and right columns do not move.
 *
 * WHY IT EXISTS (re-verified live 2026-11-14)
 * <header> is position:static, so it scrolls away and nothing is pinned. The
 * banner logo is forced visibility:hidden at any scrollY > 0, so scrolling up
 * never brings the brand back.
 *
 * Square's own .w-block-background.bg-sticky DOES pin at top:0 — on desktop
 * as well as on touch. An earlier note here claimed it was parked at
 * top:-189px and that the gate was touch-only; both readings were taken
 * before Vue had mounted the bar and were wrong. Measure it after a settle.
 * This script now hides that bar outright and owns the top of the screen,
 * forwarding search to Square's own control so nothing is lost.
 */
(function () {
  'use strict';

  var SHOW_AFTER = 300;   // px down the page before the bar may appear
  var UP_TRIGGER = 40;    // px of upward scroll to bring it in
  var DOWN_HIDE  = 110;   // px of deliberate downward scroll to dismiss
  // Square's own header CTA reads "ORDER ONLINE NOW" and the editor gives no
  // way to shorten it. Set to '' to leave Square's wording alone.
  var SQUARE_CTA_TEXT = 'Order Online';
  var CTA_LABEL = 'Order Online';          // the label on OUR bar's button
  var CTA_SHORT = 'Order';                 // narrow phones - see NARROW_MAX

  // Below this the row cannot hold burger + flag + two icons + a long CTA
  // without the pieces touching. Measured at 320px: the full set needs ~398px
  // of a 320px row. Search moves into the panel and the CTA shortens.
  var NARROW_MAX = 420;

  // How many links sit in the bar on desktop. The rest go under "More".
  var MAX_VISIBLE = 3;

  // These three are PINNED by name, so adding or reordering items in Square's
  // nav cannot silently change what the bar shows. Anything not listed falls
  // to More in nav order. Matched case-insensitively on the whole label.
  var PRIORITY = ['Menu', 'Locations', 'About'];

  var MOBILE_MAX = 1024;

  // Image pass: lazy-load below-fold images and stop requesting them at many
  // times their display size. Set false to disable entirely.
  var OPTIMISE_IMAGES = true;

  // Square ships its own sticky header, .w-block-background.bg-sticky, and as
  // of 2026-11-14 it pins at top:0 on DESKTOP as well as on touch devices —
  // the earlier "touch only" reading of it was wrong. Two bars cannot both own
  // the top of the screen, so this one suppresses Square's and takes over.
  //
  // IT IS HIDDEN, NOT REMOVED, AND THAT IS DELIBERATE. Square's search UI is
  // rendered INSIDE that bar (.search__wrap > .search-bar__wrap > input), so
  // deleting it or leaving it display:none forever would take search with it.
  // Our search button un-hides the bar, clicks Square's own button, and hides
  // it again once the field goes away. Square keeps owning its own behaviour.
  var SQ_STICKY = '.w-block-background.bg-sticky';

  function squareSticky() { return document.querySelector(SQ_STICKY); }

  // at or below this, links collapse to the hamburger.
                        // 7 links + a centred pennant + CTA needs ~1100px before
                        // the row starts truncating, so tablets get the burger.

  function build(flag, nav) {
    if (document.getElementById('mp-hb')) return;
    var doc = document;

    var style = doc.createElement('style');
    style.textContent = [
      '#mp-hb{position:fixed;top:0;left:0;right:0;z-index:99999;background:#074E44;',
        'transform:translateY(-100%);transition:transform .3s ease;',
        'box-shadow:0 2px 12px rgba(0,0,0,.2)}',
      '#mp-hb.is-in{transform:none}',

      // 1fr auto 1fr keeps the pennant centred on the BAR regardless of how
      // wide the links or the CTA happen to be.
      '#mp-hb .wrap{display:grid;grid-template-columns:1fr auto 1fr;',
        'align-items:center;gap:16px;max-width:1280px;margin:0 auto;padding:9px 20px}',

      '#mp-hb .left{display:flex;align-items:center;gap:14px;min-width:0}',
      // .links is its own flex row — the anchors are its children, not
      // .left's, so the gap has to live here or they render butted together.
      // min-width:0 lets it shrink inside the grid column; it scrolls rather
      // than clips, because a half-cut word reads as a bug.
      '#mp-hb .links{display:flex;align-items:center;gap:20px;min-width:0;',
        'overflow-x:auto;scrollbar-width:none;-ms-overflow-style:none}',
      '#mp-hb .links::-webkit-scrollbar{display:none}',
      '#mp-hb .mid{justify-self:center;line-height:0}',
      '#mp-hb .right{justify-self:end;display:flex;align-items:center;gap:18px}',

      // Explicit width, not auto: with width:auto the flag's min-content width
      // is effectively nil, so a tight grid shrank the track and stretched the
      // artwork (97px -> 63px at an unchanged 34px tall). Native is 873x306,
      // so these pairs hold 2.853:1.
      '#mp-hb .mid img{height:40px;width:114px;display:block}',
      '#mp-hb .mid{flex:0 0 auto}',

      // Square registers the face as "BentonSans Cond Black"; our own pages
      // declare it as "BentonSans Cond". Name both — asking for only the
      // short one on mikeandpattys.com silently falls back to system sans.
      '#mp-hb a{font:900 12.5px/1 "BentonSans Cond Black","BentonSans Cond","Arial Narrow",sans-serif;',
        'text-transform:uppercase;letter-spacing:.06em;color:#C3E5DD;',
        'text-decoration:none;white-space:nowrap}',
      '#mp-hb .links a:hover,#mp-hb .links a:focus-visible{color:#E3B23A}',
      '#mp-hb .cta{background:#E3B23A;color:#074E44;padding:11px 16px}',
      // Square's bar stands down so ours can own the top. The .mp-sq-show
      // escape hatch is what lets search still work — see squareSticky().
      'html:not(.mp-sq-show) ' + SQ_STICKY + '{display:none!important}',
      '#mp-hb .icon{background:none;border:0;padding:6px;cursor:pointer;',
        'color:#C3E5DD;display:flex;align-items:center;line-height:0}',
      '#mp-hb .icon:hover{color:#E3B23A}',
      '#mp-hb .icon svg{width:19px;height:19px;display:block}',
      '#mp-hb a:focus-visible,#mp-hb button:focus-visible{outline:2px solid #fff;outline-offset:2px}',

      // Hamburger — three bars drawn in CSS so there is no icon to host.
      // 44px square: the minimum comfortable touch target.
      // flex:0 0 44px is load-bearing. .left is a flex row, so the default
      // flex-shrink:1 let this box collapse to 10px at 320px wide while the
      // bars (absolutely positioned, left:11px, width:22px) kept painting at
      // full size OUTSIDE it. The grid then measured the 10px box and parked
      // the pennant under the bars. Rect-vs-rect overlap checks cannot see
      // this, because the ink is not in the rectangle.
      '#mp-hb .burger{display:none;flex:0 0 44px;width:44px;height:44px;padding:0;margin:-6px 0 -6px -10px;',
        'background:none;border:0;cursor:pointer;position:relative}',
      '#mp-hb .burger span,#mp-hb .burger:before,#mp-hb .burger:after{content:"";position:absolute;',
        'left:11px;width:22px;height:2px;background:#C3E5DD;transition:.2s}',
      '#mp-hb .burger:before{top:15px}',
      '#mp-hb .burger span{top:21px}',
      '#mp-hb .burger:after{top:27px}',
      // Open state: top and bottom rotate into an X, middle fades out.
      '#mp-hb .burger[aria-expanded="true"]:before{top:21px;transform:rotate(45deg)}',
      '#mp-hb .burger[aria-expanded="true"]:after{top:21px;transform:rotate(-45deg)}',
      '#mp-hb .burger[aria-expanded="true"] span{opacity:0}',

      // display:flex, not block: an inline-level <button> inside a block
      // generates a line box with descender leading, which pushed MORE 2.5px
      // below the neighbouring <a>s.
      '#mp-hb .more{position:relative;display:flex;align-items:center}',
      '#mp-hb .more-btn{font:900 12.5px/1 "BentonSans Cond Black","BentonSans Cond","Arial Narrow",sans-serif;',
        'text-transform:uppercase;letter-spacing:.06em;color:#C3E5DD;background:none;',
        'border:0;cursor:pointer;padding:0;white-space:nowrap}',
      '#mp-hb .more-btn:hover,#mp-hb .more-btn[aria-expanded="true"]{color:#E3B23A}',
      // Hangs from the button's left edge now that More sits on the left.
      '#mp-hb .more-menu{display:none;position:absolute;top:calc(100% + 11px);left:0;',
        'min-width:210px;background:#074E44;padding:4px 0;',
        'box-shadow:0 6px 18px rgba(0,0,0,.28)}',
      '#mp-hb .more-menu.open{display:block}',
      '#mp-hb .more-menu a{display:block;padding:11px 16px}',
      '#mp-hb .more-menu a:hover,#mp-hb .more-menu a:focus-visible{color:#E3B23A}',
      '@media(max-width:' + MOBILE_MAX + 'px){#mp-hb .more{display:none}}',
      '#mp-hb .panel{display:none;border-top:1px solid rgba(195,229,221,.22);',
        'background:#074E44;max-height:70vh;overflow-y:auto}',
      '#mp-hb .panel.open{display:block}',
      '#mp-hb .panel a{display:block;padding:15px 20px;font-size:14px;',
        'border-bottom:1px solid rgba(195,229,221,.12)}',
      '#mp-hb .panel a:last-child{border-bottom:0}',

      '@media(max-width:' + MOBILE_MAX + 'px){',
        '#mp-hb .burger{display:block}',
        '#mp-hb .links{display:none}',
        '#mp-hb .mid img{height:34px;width:97px}',
        '#mp-hb .wrap{padding:7px 14px;gap:10px}',
        '#mp-hb .cta{padding:10px 13px;font-size:11.5px}}',
      '#mp-hb .cta-short{display:none}',
      '@media(max-width:' + NARROW_MAX + 'px){',
        '#mp-hb .icon.search{display:none}',
        '#mp-hb .cta-long{display:none}',
        '#mp-hb .cta-short{display:inline}',
        '#mp-hb .mid img{height:30px;width:86px}',
        '#mp-hb .right{gap:12px}}',
      '#mp-hb .panel .panel-search{display:none;width:100%;text-align:left;',
        'background:none;border:0;border-bottom:1px solid rgba(195,229,221,.12);',
        'padding:15px 20px;cursor:pointer;color:#C3E5DD;',
        'font:900 14px/1 "BentonSans Cond Black","BentonSans Cond","Arial Narrow",sans-serif;',
        'text-transform:uppercase;letter-spacing:.04em}',
      '@media(max-width:' + NARROW_MAX + 'px){#mp-hb .panel .panel-search{display:block}}',
      '@media(prefers-reduced-motion:reduce){#mp-hb,#mp-hb .burger span,',
        '#mp-hb .burger:before,#mp-hb .burger:after{transition:none}}'
    ].join('');
    doc.head.appendChild(style);

    var bar = doc.createElement('div');
    bar.id = 'mp-hb';
    // flag.src verbatim: the footer already requested that exact URL, so it is
    // cache-warm. Rewriting the width param would cost a second fetch.
    bar.innerHTML =
      '<div class="wrap">' +
        '<div class="left">' +
          '<button class="burger" type="button" aria-expanded="false" ' +
            'aria-controls="mp-hb-panel" aria-label="Menu"><span></span></button>' +
          '<div class="links"></div>' +
          '<div class="more"><button class="more-btn" type="button" ' +
            'aria-expanded="false" aria-controls="mp-hb-more">More</button>' +
            '<div class="more-menu" id="mp-hb-more"></div></div>' +
        '</div>' +
        '<a class="mid" href="/" aria-label="Mike &amp; Patty&#39;s — home">' +
          '<img src="' + flag.src + '" alt="Mike &amp; Patty&#39;s"></a>' +
        '<div class="right">' +
          '<button class="icon search" type="button" aria-label="Search">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg></button>' +
          '<a class="icon cart" href="/s/cart" aria-label="Cart">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M3 4h2.2l2.3 11.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.55L21 8H6.3"/><circle cx="10" cy="20" r="1.4" fill="currentColor" stroke="none"/><circle cx="18" cy="20" r="1.4" fill="currentColor" stroke="none"/></svg></a>' +
          '<a class="cta" href="/s/order">' +
            '<span class="cta-long"></span><span class="cta-short"></span>' +
          '</a></div>' +
      '</div>' +
      '<nav class="panel" id="mp-hb-panel" aria-label="Menu"></nav>';

    bar.querySelector('.cta-long').textContent = CTA_LABEL;
    bar.querySelector('.cta-short').textContent = CTA_SHORT;

    // Mirror the live nav so Square edits land here on the next load. Depth
    // from the nav root: 3 = top level, 5 = the submenu parent ("Locations"),
    // 6 = submenu children (individual stores) — dropped, so Locations stays
    // one link instead of eight.
    var panel = bar.querySelector('.panel');
    var seen = {}, items = [];
    [].forEach.call(nav.querySelectorAll('a'), function (a) {
      var depth = 0, n = a;
      while (n && n !== nav) { depth++; n = n.parentElement; }
      var label = (a.textContent || '').trim().replace(/\s+/g, ' ');
      var href = a.getAttribute('href');
      if (depth > 5 || !label || !href || seen[label]) return;
      if (/^home$/i.test(label)) return;            // the pennant links home
      seen[label] = 1;
      items.push({ label: label, href: href });
    });

    // Left-aligned, matching the site's own header: links then More on the
    // left, pennant centred, CTA right. Only MAX_VISIBLE show — the full list
    // overflowed even at 1400px once the pennant took the middle.
    if (PRIORITY.length) {
      var rank = function (it) {
        for (var i = 0; i < PRIORITY.length; i++) {
          if (PRIORITY[i].toLowerCase() === it.label.toLowerCase()) return i;
        }
        return PRIORITY.length;           // everything else keeps nav order
      };
      // Stable: equal ranks fall back to the index they already had.
      items = items.map(function (it, i) { return { it: it, i: i, r: rank(it) }; })
                   .sort(function (a, b) { return a.r - b.r || a.i - b.i; })
                   .map(function (x) { return x.it; });
    }
    var visible = items.slice(0, MAX_VISIBLE);
    var overflow = items.slice(MAX_VISIBLE);
    function add(host, it) {
      var c = doc.createElement('a');
      c.href = it.href;
      c.textContent = it.label;
      host.appendChild(c);
      return c;
    }
    var row = bar.querySelector('.links');
    visible.forEach(function (it) { add(row, it); });

    var moreWrap = bar.querySelector('.more');
    var moreMenu = bar.querySelector('.more-menu');
    overflow.forEach(function (it) { add(moreMenu, it); });
    // Nothing left over means no button — an empty "More" is worse than none.
    if (!overflow.length) moreWrap.style.display = 'none';

    // The mobile panel always carries EVERY link: there is no "More" there,
    // the panel scrolls instead.
    items.forEach(function (it) { add(panel, it); });

    doc.body.appendChild(bar);

    // --- hamburger ---------------------------------------------------------
    var burger = bar.querySelector('.burger');
    function setOpen(open) {
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.classList.toggle('open', open);
    }
    burger.addEventListener('click', function () {
      setOpen(burger.getAttribute('aria-expanded') !== 'true');
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setOpen(false); setMore(false); }
    });
    // A tap outside should close it; a tap on a link navigates and closes.
    doc.addEventListener('click', function (e) {
      if (!bar.contains(e.target)) { setOpen(false); setMore(false); }
    });
    panel.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') setOpen(false);
    });

    // --- More dropdown -----------------------------------------------------
    var moreBtn = bar.querySelector('.more-btn');
    function setMore(open) {
      moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      moreMenu.classList.toggle('open', open);
    }
    moreBtn.addEventListener('click', function (e) {
      e.stopPropagation();                 // the document handler closes it
      setMore(moreBtn.getAttribute('aria-expanded') !== 'true');
    });
    moreMenu.addEventListener('click', function () { setMore(false); });

    // --- search: hand off to Square's own search -------------------------
    // Square's search field lives inside the sticky bar we just hid, and it is
    // a Vue component with no URL to link to. So: un-hide the bar, click
    // Square's button, and re-hide once the field is gone. Polling beats a
    // MutationObserver here — the bar is a Vue subtree that re-renders often,
    // and all we need to know is whether an input is still on screen.
    var searchTimer = null;
    function releaseSquare() {
      doc.documentElement.classList.remove('mp-sq-show');
      if (searchTimer) { clearInterval(searchTimer); searchTimer = null; }
    }
    // Square flags its open search by adding "visible" to .search__wrap
    // (verified live 2026-11-14: "search__wrap search__bar visible" while open).
    //
    // NOTHING'S MERE PRESENCE IS A SIGNAL HERE. Two attempts failed this way:
    // the <input> keeps full height after the panel closes, and so does the
    // "Close search" button. Both left Square's bar stuck visible. Only the
    // class actually flips. If Square ever renames it, squareSearchOpen()
    // returns false and the bar re-hides a beat early — an easily spotted
    // failure, rather than a bar wedged open forever.
    function squareSearchOpen() {
      var sq = squareSticky();
      return !!(sq && sq.querySelector('.search__wrap.visible'));
    }

    function openSquareSearch() {
      var sq = squareSticky();
      if (!sq) { location.href = '/s/order'; return; }   // nothing to hand to
      doc.documentElement.classList.add('mp-sq-show');
      var btn = null, all = sq.querySelectorAll('button'), k;
      for (k = 0; k < all.length; k++) {
        if (all[k].getAttribute('aria-label') === 'Search') { btn = all[k]; break; }
      }
      if (!btn) { releaseSquare(); location.href = '/s/order'; return; }
      btn.click();
      // Give Vue a beat to mount the field, then watch for it closing.
      setTimeout(function () {
        if (!squareSearchOpen()) { releaseSquare(); return; }
        var waited = 0;
        searchTimer = setInterval(function () {
          waited += 250;
          // 90s backstop: whatever else goes wrong, the bar does not stay up.
          if (!squareSearchOpen() || waited > 90000) releaseSquare();
        }, 250);
      }, 350);
    }
    bar.querySelector('.icon.search').addEventListener('click', openSquareSearch);
    // Narrow phones have no room for the icon, so the panel carries it instead.
    var panelSearch = doc.createElement('button');
    panelSearch.type = 'button';
    panelSearch.className = 'panel-search';
    panelSearch.textContent = 'Search';
    panelSearch.addEventListener('click', function () {
      setOpen(false);          // close the panel first or it covers the field
      openSquareSearch();
    });
    bar.querySelector('.panel').appendChild(panelSearch);
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && searchTimer) releaseSquare();
    });

    // --- scroll ------------------------------------------------------------
    // Direction alone is too twitchy — a trackpad bounce flips it. Accumulate
    // distance per direction and require a real downward move to dismiss.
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
          setOpen(false); setMore(false); // never leave a menu orphaned
          up = down = 0;
          return;
        }
        if (up > UP_TRIGGER) bar.classList.add('is-in');
        else if (down > DOWN_HIDE) {
          bar.classList.remove('is-in'); setOpen(false); setMore(false);
        }
      });
    }, { passive: true });
  }

  // --- Square's own "ORDER ONLINE NOW" button -----------------------------
  // The label is not editable in the Square editor. The text sits several
  // obfuscated Vue spans deep and the class names (📚19-10-3…) are generated,
  // so they change on every Square rebuild — match on the text itself, and
  // rewrite the TEXT NODE rather than innerHTML so no Vue bindings are
  // clobbered. Two instances exist: the desktop header and .mobile-nav__button.
  function retextSquareCTA() {
    if (!SQUARE_CTA_TEXT) return;
    var targets = document.querySelectorAll('a,button');
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      if (!/^\s*order online now\s*$/i.test(el.textContent || '')) continue;
      // Walk to the deepest node that actually holds the words.
      var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
      var node;
      while ((node = walker.nextNode())) {
        if (/order online now/i.test(node.nodeValue)) {
          node.nodeValue = node.nodeValue.replace(/order online now/i, SQUARE_CTA_TEXT);
        }
      }
    }
  }

  // Vue re-renders on route changes and would restore the old wording, so
  // re-apply on DOM churn. Debounced, and the regex no longer matches once
  // the text is ours, so this cannot feed itself into a loop.
  function watchSquareCTA() {
    if (!SQUARE_CTA_TEXT || !window.MutationObserver) return;
    retextSquareCTA();
    var pending = false;
    new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; retextSquareCTA(); }, 120);
    }).observe(document.body, { childList: true, subtree: true });
  }


  // ---------------------------------------------------------------------
  // IMAGE PASS
  //
  // The home page ships 26 visible images, none lazy, on a 14,368px page,
  // and asks for them at absurd sizes — the header logo is fetched at
  // 2400x867 and painted at 314x113.
  //
  // This is only possible because the server HTML contains ZERO <img> tags:
  // Square's Vue app creates every one at runtime, after this script has
  // already run. So we can watch them appear and fix them on the way in.
  //
  // Two rules keep it safe:
  //   1. Never touch an image that has already finished loading. Rewriting a
  //      completed image's src throws away a good download and issues a new
  //      request — strictly worse.
  //   2. Never lazy-load anything in the first viewport. Lazy on an LCP image
  //      delays the one paint that actually matters.
  // ---------------------------------------------------------------------
  function optimiseImages() {
    if (!OPTIMISE_IMAGES) return;

    // Round up to a step so we do not fragment Square's CDN cache with a
    // different width for every viewport.
    function stepped(px) { return Math.min(2400, Math.ceil(px / 200) * 200); }

    function pass() {
      var vh = window.innerHeight || 800;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      [].forEach.call(document.images, function (img) {
        var r = img.getBoundingClientRect();
        if (!r.width) return;                       // not laid out yet

        var belowFold = r.top > vh;
        if (belowFold && img.loading !== 'lazy') img.loading = 'lazy';
        if (!img.decoding) img.decoding = 'async';

        // Rule 1: leave finished downloads alone.
        if (img.complete) return;

        var src = img.currentSrc || img.src || '';
        var m = src.match(/[?&]width=(\d+)/);
        if (!m) return;
        var asked = +m[1];
        var need = stepped(r.width * dpr);
        // Only intervene when the saving is real — a 20% trim is not worth
        // cancelling an in-flight request for.
        if (asked <= need * 1.5) return;
        img.src = src.replace(/([?&]width=)\d+/, '$1' + need);
      });
    }

    // Catch images as Vue inserts them: set lazy before layout, then let the
    // debounced pass handle sizing once they have a box.
    var queued = false;
    function schedule() {
      if (queued) return;
      queued = true;
      setTimeout(function () { queued = false; pass(); }, 200);
    }
    // Act on each <img> SYNCHRONOUSLY as it is inserted. The debounced pass
    // runs 200ms later, by which point a fast connection has already finished
    // the download and it is too late to matter — measured on the live home
    // page: 26 of 26 images were already complete. Marking it here, in the
    // same tick as insertion, is what actually gets ahead of the request.
    function tag(img) {
      if (img.dataset && img.dataset.mpSeen) return;
      if (img.dataset) img.dataset.mpSeen = '1';
      if (!img.decoding) img.decoding = 'async';
      var r = img.getBoundingClientRect();
      // r.top is 0 for a not-yet-laid-out image; only claim "below the fold"
      // when we actually have a box, so the LCP image is never lazied.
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

  // Loads in <head>, so <body> does not exist yet, and Square's header is
  // Vue-rendered so the nav and footer logo arrive later still. Poll for all
  // three, then give up quietly rather than shipping a broken bar.
  var tries = 0;
  (function waitForPage() {
    var nav = document.querySelector('.nav--desktop, nav.w-nav');
    var flag = [].slice.call(document.images).filter(function (i) {
      return /flag/i.test(i.src);
    })[0];
    if (document.body && nav && flag) {
      build(flag, nav); optimiseImages(); return watchSquareCTA();
    }
    if (tries++ > 60) return;             // ~9s
    setTimeout(waitForPage, 150);
  })();
})();
