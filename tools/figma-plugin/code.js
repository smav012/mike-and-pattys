// M&P Screen Styles — one-shot dev plugin for the "Menus" file.
// 1. Saves a version-history checkpoint (roll back from File > Show version history).
// 2. Creates/updates the Screen/* text styles.
// 3. Normalizes every master on "** MASTER MENU ITEMS **": detaches nested instances,
//    links every text layer to a Screen style, sets title rows to a 32px gap with
//    baseline alignment, restacks description/modifier with 6px gaps, and trims height.
// 4. Styles the one-off text on "JMP SCREEN 1_11.2026 Draft".

const MASTER_PAGE = '928:3400';
const DRAFT_PAGE = '903:567';
const DRAFT_TEXT = {
  '3829:6216': 'Screen/Section',  // OUR FAVORITES
  '3829:5700': 'Screen/Callout',  // hash brown callout
  '3828:4772': 'Screen/Legal',    // allergen footnote
};

const DEFS = [
  { name: 'Screen/Section', family: 'BentonSans Cond Black', size: 56, lh: { unit: 'AUTO' } },
  { name: 'Screen/Item', family: 'BentonSans Cond Bold', size: 52, lh: { unit: 'AUTO' } },
  { name: 'Screen/Price', family: 'BentonSans Bold', size: 36, lh: { unit: 'PERCENT', value: 125 }, textCase: 'UPPER' },
  { name: 'Screen/Description', family: 'BentonSans Cond Regular', size: 24, lh: { unit: 'PERCENT', value: 127 } },
  { name: 'Screen/Modifier', family: 'BentonSans Comp Bold', size: 24, lh: { unit: 'PERCENT', value: 120 } },
  { name: 'Screen/Callout', family: 'BentonSans ExtraComp Black', size: 34, lh: { unit: 'PERCENT', value: 90 } },
  { name: 'Screen/Legal', family: 'BentonSans Bold', size: 11, lh: { unit: 'AUTO' } },
];

// Inside the masters, the font family tells us the role.
const ROLE_BY_FAMILY = {
  'BentonSans Cond Bold': 'Screen/Item',
  'BentonSans Bold': 'Screen/Price',
  'BentonSans Cond Regular': 'Screen/Description',
  'BentonSans Comp Bold': 'Screen/Modifier',
};

const GAP = 6;        // title -> description -> modifier
const TITLE_GAP = 32; // item name -> price

const report = { styles: [], masters: 0, texts: 0, detached: 0, ungrouped: 0, unmapped: [], errors: [] };

async function ensureStyles() {
  const existing = await figma.getLocalTextStylesAsync();
  const map = {};
  for (const d of DEFS) {
    const fontName = { family: d.family, style: 'Regular' };
    await figma.loadFontAsync(fontName);
    let s = existing.find(x => x.name === d.name);
    if (!s) { s = figma.createTextStyle(); s.name = d.name; report.styles.push('created ' + d.name); }
    else report.styles.push('updated ' + d.name);
    s.fontName = fontName;
    s.fontSize = d.size;
    s.lineHeight = d.lh;
    s.letterSpacing = { unit: 'PERCENT', value: 0 };
    s.textCase = d.textCase || 'ORIGINAL';
    map[d.name] = s;
  }
  const broken = existing.find(x => x.name === 'Modifier' && x.fontName.family === 'BentonSans ExtraComp Book');
  if (broken) broken.name = 'Modifier (old, broken font)';
  return map;
}

async function loadFonts(t) {
  if (t.characters.length === 0) return;
  for (const f of t.getRangeAllFontNames(0, t.characters.length)) await figma.loadFontAsync(f);
}

// Detach nested instances and dissolve wrapper groups/frames so every
// text layer and tag sits directly inside the master.
function flatten(comp) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const k of [...comp.children]) {
      if (k.type === 'INSTANCE') {
        const f = k.detachInstance();
        report.detached++;
        dissolveFrame(comp, f);
        changed = true;
      } else if (k.type === 'GROUP' && k.children.some(c => c.type === 'TEXT') && k.children.length > 1) {
        figma.ungroup(k);
        report.ungrouped++;
        changed = true;
      } else if (k.type === 'GROUP' && k.children.length > 1 && k.children.filter(c => hasText(c)).length > 1) {
        figma.ungroup(k);
        report.ungrouped++;
        changed = true;
      }
    }
  }
}
function hasText(n) { return n.type === 'TEXT' || ('findOne' in n && !!n.findOne(x => x.type === 'TEXT')); }
function dissolveFrame(comp, f) {
  const plain = (!f.fills || f.fills.length === 0 || f.fills.every(p => p.visible === false)) &&
                (!f.strokes || f.strokes.length === 0);
  if (!plain || /Title and/i.test(f.name)) return;
  const fx = f.x, fy = f.y, idx = comp.children.indexOf(f);
  const kids = [...f.children];
  kids.forEach((c, i) => { const x = c.x + fx, y = c.y + fy; comp.insertChild(idx + i, c); c.x = x; c.y = y; });
  f.remove();
}

const overlapY = (a, b) => Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

async function processMaster(comp, styles) {
  flatten(comp);

  // Top row = anything starting near the top (title row, NEW badge, logo).
  const kids = [...comp.children];
  const top = kids.filter(k => k.y < 20);
  const rest = kids.filter(k => k.y >= 20);
  const restTexts = rest.filter(k => k.type === 'TEXT').sort((a, b) => a.y - b.y);

  // Tags (yellow rectangles) ride along with the text they sit behind.
  const attach = new Map(); // textId -> [{node, dx, dy, w, h}]
  for (const o of rest.filter(k => k.type !== 'TEXT')) {
    let best = null, bestOv = 0;
    for (const t of restTexts) { const ov = overlapY(o, t); if (ov > bestOv) { bestOv = ov; best = t; } }
    if (!best) continue;
    if (!attach.has(best.id)) attach.set(best.id, []);
    attach.get(best.id).push({ node: o, dx: o.x - best.x, dy: o.y - best.y, w: o.width, h: o.height });
  }

  // Link every text layer to its Screen style; remember the size ratio per text.
  const ratio = new Map();
  for (const t of comp.findAllWithCriteria({ types: ['TEXT'] })) {
    await loadFonts(t);
    const segs = t.getStyledTextSegments(['fontName', 'fontSize']);
    let r = 1;
    for (const s of segs) {
      const name = ROLE_BY_FAMILY[s.fontName.family];
      if (!name) { report.unmapped.push(comp.name + ': ' + s.fontName.family + ' «' + s.characters.slice(0, 20) + '»'); continue; }
      if (s === segs[0]) r = styles[name].fontSize / s.fontSize;
      await t.setRangeTextStyleIdAsync(s.start, s.end, styles[name].id);
    }
    ratio.set(t.id, r);
    if (t.textAutoResize === 'NONE') t.textAutoResize = 'HEIGHT';
    report.texts++;
  }

  // Title rows: one gap, baseline-aligned price.
  for (const f of comp.findAll(n => n.type === 'FRAME' && /Title and/i.test(n.name))) {
    if (f.layoutMode === 'HORIZONTAL') { f.itemSpacing = TITLE_GAP; f.counterAxisAlignItems = 'BASELINE'; }
  }

  // Restack below the title row.
  let cursor = (top.length ? Math.max(...top.map(k => k.y + k.height)) : 0) + GAP;
  for (const t of restTexts) {
    t.y = cursor;
    let bottom = t.y + t.height;
    const r = ratio.get(t.id) || 1;
    for (const a of attach.get(t.id) || []) {
      a.node.x = t.x + a.dx * r;
      a.node.y = t.y + a.dy * r;
      if ('resize' in a.node && a.w * r > 0.01 && a.h * r > 0.01) a.node.resize(a.w * r, a.h * r);
      bottom = Math.max(bottom, a.node.y + a.node.height);
    }
    cursor = bottom + GAP;
  }
  const contentBottom = Math.max(...comp.children.map(k => k.y + k.height));
  comp.resizeWithoutConstraints(comp.width, Math.ceil(contentBottom));
  report.masters++;
}

async function run() {
  try { await figma.saveVersionHistoryAsync('Before M&P screen styles'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const styles = await ensureStyles();

  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  for (const comp of masterPage.findAllWithCriteria({ types: ['COMPONENT'] })) {
    try { await processMaster(comp, styles); }
    catch (e) { report.errors.push(comp.name + ': ' + e.message); }
  }

  const draftPage = await figma.getNodeByIdAsync(DRAFT_PAGE);
  await draftPage.loadAsync();
  for (const [id, name] of Object.entries(DRAFT_TEXT)) {
    const t = await figma.getNodeByIdAsync(id);
    if (!t || t.type !== 'TEXT') { report.errors.push('draft text missing: ' + id); continue; }
    await loadFonts(t);
    await t.setTextStyleIdAsync(styles[name].id);
  }

  console.log('M&P Screen Styles report', JSON.stringify(report, null, 2));
  const msg = `Styled ${report.texts} text layers in ${report.masters} masters` +
    (report.errors.length ? ` — ${report.errors.length} error(s), see console` : '') +
    (report.unmapped.length ? ` — ${report.unmapped.length} unmapped` : '');
  figma.closePlugin(msg);
}

// ---------- Command 2: text fixes ----------
const LEGAL_ID = '3828:4772';
const SAFE_BOTTOM = 1080 - 54;
const COPY_FIXES = [
  [/on toasted our in-house multigrain/g, 'on our toasted house-made multigrain'],
  [/\bhomemade\b/g, 'house-made'],
  [/\bHomemade\b/g, 'House-made'],
  [/\bin-house\b/g, 'house-made'],
  [/,  +/g, ', '],
  [/add EVEN MORE bacon/g, 'add even more bacon'],
];

// Re-flow a master after text length changes: title row stays, everything else
// stacks with GAP, tags ride along with their text, height trims to content.
function reflow(comp) {
  const kids = [...comp.children];
  const top = kids.filter(k => k.y < 20);
  const rest = kids.filter(k => k.y >= 20);
  const texts = rest.filter(k => k.type === 'TEXT').sort((a, b) => a.y - b.y);
  const attach = new Map();
  for (const o of rest.filter(k => k.type !== 'TEXT')) {
    let best = null, bestOv = 0;
    for (const t of texts) { const ov = overlapY(o, t); if (ov > bestOv) { bestOv = ov; best = t; } }
    if (!best) continue;
    if (!attach.has(best.id)) attach.set(best.id, []);
    attach.get(best.id).push({ node: o, dy: o.y - best.y });
  }
  let cursor = (top.length ? Math.max(...top.map(k => k.y + k.height)) : 0) + GAP;
  for (const t of texts) {
    t.y = cursor;
    let bottom = t.y + t.height;
    for (const a of attach.get(t.id) || []) { a.node.y = t.y + a.dy; bottom = Math.max(bottom, a.node.y + a.node.height); }
    cursor = bottom + GAP;
  }
  comp.resizeWithoutConstraints(comp.width, Math.ceil(Math.max(...comp.children.map(k => k.y + k.height))));
}

async function textFixes() {
  const changes = [];
  try { await figma.saveVersionHistoryAsync('Before M&P text fixes'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const styles = await figma.getLocalTextStylesAsync();
  const byName = n => styles.find(s => s.name === n);

  // 1. Section headings use ExtraComp Black (brand guide heading face).
  const section = byName('Screen/Section');
  if (section) {
    const f = { family: 'BentonSans ExtraComp Black', style: 'Regular' };
    await figma.loadFontAsync(f);
    section.fontName = f;
    changes.push('Screen/Section → ExtraComp Black');
  }

  // 2. Allergen note at 18px, wrapping, bottom-aligned to the safe area.
  const legalStyle = byName('Screen/Legal');
  if (legalStyle) { await figma.loadFontAsync(legalStyle.fontName); legalStyle.fontSize = 18; changes.push('Screen/Legal → 18px'); }
  const draftPage = await figma.getNodeByIdAsync(DRAFT_PAGE);
  await draftPage.loadAsync();
  const legal = await figma.getNodeByIdAsync(LEGAL_ID);
  if (legal && legal.type === 'TEXT') {
    await loadFonts(legal);
    // Fixed 690px column: clears the hash brown callout (x≈763) and wraps to ~3 lines.
    legal.textAutoResize = 'HEIGHT';
    legal.resize(690, legal.height);
    legal.textAutoResize = 'HEIGHT';
    legal.x = 49;
    legal.y = SAFE_BOTTOM - legal.height;
    changes.push('Allergen note: ' + Math.round(legal.height) + 'px tall, bottom at ' + SAFE_BOTTOM);
  } else report.errors.push('allergen note not found');

  // 3. Copy fixes + trailing line breaks, in description/modifier text of every master.
  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  const descId = byName('Screen/Description') && byName('Screen/Description').id;
  const modId = byName('Screen/Modifier') && byName('Screen/Modifier').id;
  for (const comp of masterPage.findAllWithCriteria({ types: ['COMPONENT'] })) {
    let touched = false;
    for (const t of comp.findAllWithCriteria({ types: ['TEXT'] })) {
      if (t.textStyleId !== descId && t.textStyleId !== modId) continue;
      let next = t.characters;
      for (const [re, rep] of COPY_FIXES) next = next.replace(re, rep);
      next = next.replace(/\s+$/, '');
      if (next !== t.characters) {
        await loadFonts(t);
        const styleId = t.textStyleId;
        changes.push(`${comp.name}: «${t.characters.slice(0, 50)}» → «${next.slice(0, 50)}»`);
        t.characters = next;
        await t.setTextStyleIdAsync(styleId);
        touched = true;
      }
    }
    if (touched) { try { reflow(comp); } catch (e) { report.errors.push(comp.name + ' reflow: ' + e.message); } }
  }

  console.log('M&P text fixes', JSON.stringify({ changes, errors: report.errors }, null, 2));
  figma.closePlugin(`${changes.length} fixes applied` + (report.errors.length ? ` — ${report.errors.length} error(s), see console` : ''));
}

// ---------- Command 3: make masters auto-layout, re-link and fix print menus ----------
// Frame ids ROT. Figma mints a new id whenever a frame is rebuilt, and on
// 2026-12-05 ten of the twelve ids hard-coded here had already gone dead --
// every A-frame, plus JMP, BAY and both FHB menus. A dead id is silent: the
// loop below just skipped those menus, so commands 3 and 5 had quietly stopped
// touching most of the file. Resolve by NAME instead; the names are stable and
// carry the location. Hot Box has its own menu and A-frame on shared pages --
// they are not M&P surfaces, so they stay out.
const PRINT_MENU_RE = /PRINT MENU/i;
const AFRAME_RE = /AFRAME/i;
const NOT_MP_RE = /^(HB|HOTBOX)\b/i;

async function mpFrames(re) {
  const out = [];
  for (const pg of figma.root.children) {
    if (pg.id === MASTER_PAGE || SKIP_PAGES.test(pg.name) || pg.name === 'ARCHIVE') continue;
    await pg.loadAsync();
    for (const f of pg.children) {
      if (f.type === 'FRAME' && re.test(f.name) && !NOT_MP_RE.test(f.name)) out.push(f);
    }
  }
  return out;
}

// The print menus and the A-frames, in one list, the way the old constant read.
async function printFrames() {
  return [...await mpFrames(PRINT_MENU_RE), ...await mpFrames(AFRAME_RE)];
}
const SKIP_PAGES = /^(ARCHIVE|M&P - CATERING|FHB - CATERING|HOTBOX - CATERING)$/;
const TEXT_FIELDS = new Set(['characters', 'styledTextSegments', 'fontName', 'fontSize', 'lineHeight',
  'letterSpacing', 'textStyleId', 'textCase', 'textDecoration', 'paragraphSpacing', 'paragraphIndent',
  'listSpacing', 'hangingPunctuation', 'hangingList', 'leadingTrim', 'openTypeFeatures']);
const KEEP_FIELDS = ['fills', 'strokes', 'visible', 'opacity', 'effects', 'fillStyleId', 'strokeStyleId'];

function overlapsX(a, b) { return a.x < b.x + b.width && b.x < a.x + a.width; }

// Plain Plugin API auto-layout frame (figma.createAutoLayout doesn't exist in real plugins).
function makeRow(name) {
  const f = figma.createFrame();
  f.name = name;
  f.layoutMode = 'HORIZONTAL';
  f.primaryAxisSizingMode = 'AUTO';
  f.counterAxisSizingMode = 'AUTO';
  f.fills = [];
  f.clipsContent = false;
  return f;
}

// Split a modifier whose yellow tag covers only its tail ("… chorizo 2.5   Vegan version: 15 total")
// into a wrapping row: [base text] [tag frame with the rectangle's fill].
async function buildModifierRow(comp, text, rects, fx) {
  await loadFonts(text);
  const rect = rects[0];
  const whole = rect.x - text.x < 12;
  let base = '', tag = text.characters.trim();
  if (!whole) {
    const k = text.characters.search(/(Vegan version|make it)/i);
    if (k > 0) { base = text.characters.slice(0, k).replace(/[\s•]+$/, ''); tag = text.characters.slice(k).trim(); }
  }
  const idx = comp.children.indexOf(text);
  const row = makeRow('Modifier Row');
  row.fills = [];
  row.layoutWrap = 'WRAP';
  row.itemSpacing = 12;
  row.counterAxisSpacing = 6;
  row.counterAxisAlignItems = 'CENTER';
  comp.insertChild(idx, row);
  const tagFrame = makeRow('Tag');
  tagFrame.fills = JSON.parse(JSON.stringify(rect.fills));
  tagFrame.paddingLeft = tagFrame.paddingRight = 8;
  tagFrame.paddingTop = tagFrame.paddingBottom = 2;
  if ('cornerRadius' in rect && typeof rect.cornerRadius === 'number') tagFrame.cornerRadius = rect.cornerRadius;
  const tagText = text.clone();
  tagText.characters = tag;
  tagText.textAutoResize = 'WIDTH_AND_HEIGHT';
  tagFrame.appendChild(tagText);
  if (base) {
    text.characters = base;
    text.textAutoResize = 'WIDTH_AND_HEIGHT';
    row.appendChild(text);
  } else text.remove();
  row.appendChild(tagFrame);
  rects.forEach(r => r.remove());
  fx.push(`${comp.name}: tag «${tag}»` + (base ? ` after «${base}»` : ''));
  return row;
}

async function masterToAutoLayout(comp, fx) {
  if (comp.layoutMode !== 'NONE') return;
  // Moving or re-parenting a node with text needs that text's fonts loaded.
  for (const t of comp.findAllWithCriteria({ types: ['TEXT'] })) await loadFonts(t);
  const kids = [...comp.children];
  const top = kids.filter(k => k.y < 20);
  const rest = kids.filter(k => k.y >= 20).sort((a, b) => a.y - b.y);

  // Title row: badges overlapping the title float; side-by-side pieces (logo + title) become a row.
  const textTop = top.filter(hasText);
  const badges = top.filter(k => !hasText(k) && textTop.some(t => t !== k && overlapsX(k, t)));
  const badgePos = badges.map(b => ({ b, x: b.x, y: b.y }));
  const flowTop = top.filter(k => !badges.includes(k)).sort((a, b) => a.x - b.x);
  let title = flowTop[0];
  if (flowTop.length > 1) {
    const gap = Math.max(0, Math.round(flowTop[1].x - (flowTop[0].x + flowTop[0].width)));
    title = makeRow('Title Row');
    title.fills = [];
    title.itemSpacing = gap;
    title.counterAxisAlignItems = 'CENTER';
    comp.insertChild(0, title);
    flowTop.forEach(k => title.appendChild(k));
  }

  // Body: text in y order; tag rectangles become real tag frames.
  const texts = rest.filter(k => k.type === 'TEXT');
  const attached = new Map();
  const loose = [];
  for (const o of rest.filter(k => k.type !== 'TEXT')) {
    let best = null, bestOv = 0;
    for (const t of texts) { const ov = overlapY(o, t); if (ov > bestOv) { bestOv = ov; best = t; } }
    if (best) { if (!attached.has(best)) attached.set(best, []); attached.get(best).push(o); }
    else loose.push(o);
  }
  const body = [];
  for (const t of texts) body.push(attached.has(t) ? await buildModifierRow(comp, t, attached.get(t), fx) : t);

  const order = [title, ...body, ...loose].filter(Boolean);
  order.forEach((n, i) => comp.insertChild(i, n));
  comp.layoutMode = 'VERTICAL';
  comp.itemSpacing = GAP;
  comp.paddingTop = comp.paddingBottom = comp.paddingLeft = comp.paddingRight = 0;
  comp.primaryAxisSizingMode = 'AUTO';
  comp.counterAxisSizingMode = 'FIXED';
  comp.counterAxisAlignItems = 'MIN';
  for (const { b, x, y } of badgePos) { comp.appendChild(b); b.layoutPositioning = 'ABSOLUTE'; b.x = x; b.y = y; }
  for (const n of body) {
    if (n.type === 'TEXT') { await loadFonts(n); n.textAutoResize = 'HEIGHT'; n.layoutSizingHorizontal = 'FILL'; }
    else n.layoutSizingHorizontal = 'FILL';
  }
  fx.push(`${comp.name}: auto-layout`);
}

async function resetTextOverrides(inst, fx) {
  const textOv = inst.overrides.filter(o => o.overriddenFields.some(f => TEXT_FIELDS.has(f)));
  if (!textOv.length) return false;
  const saved = [];
  for (const o of inst.overrides) {
    if (o.id === inst.id) continue;
    const n = await figma.getNodeByIdAsync(o.id);
    if (!n) continue;
    for (const f of o.overriddenFields) if (KEEP_FIELDS.includes(f) && f in n) saved.push({ id: o.id, f, v: JSON.parse(JSON.stringify(n[f])) });
  }
  const geo = { x: inst.x, y: inst.y, w: inst.width, sf: inst.scaleFactor || 1 };
  inst.resetOverrides();
  const sfNow = inst.scaleFactor || 1;
  if (Math.abs(sfNow - geo.sf) > 0.0005) inst.rescale(geo.sf / sfNow);
  for (const s of saved) {
    const n = await figma.getNodeByIdAsync(s.id);
    if (!n) continue;
    if (n.type === 'TEXT') await loadFonts(n);
    try { n[s.f] = s.v; } catch (e) { report.errors.push(`restore ${s.f} on ${inst.name}: ${e.message}`); }
  }
  if (Math.abs(inst.width - geo.w) > 0.5) inst.resize(geo.w, inst.height);
  inst.x = geo.x; inst.y = geo.y;
  fx.push(`reset text overrides: ${inst.name}`);
  return true;
}

function hug(inst) { try { inst.layoutSizingVertical = 'HUG'; } catch (e) { report.errors.push(`hug ${inst.name}: ${e.message}`); } }

async function fixPrint() {
  const fx = [];
  try { await figma.saveVersionHistoryAsync('Before M&P print fix'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const styles = await figma.getLocalTextStylesAsync();
  const modStyle = styles.find(s => s.name === 'Screen/Modifier');

  // 1. Masters: add-on prices as "2.5", then auto-layout.
  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  const masters = masterPage.findAllWithCriteria({ types: ['COMPONENT'] });
  const masterIds = new Set(masters.map(m => m.id));
  for (const comp of masters) {
    for (const t of comp.findAllWithCriteria({ types: ['TEXT'] })) {
      if (!modStyle || t.textStyleId !== modStyle.id) continue;
      const next = t.characters.replace(/(\d)\.50\b/g, '$1.5');
      if (next !== t.characters) { await loadFonts(t); t.characters = next; await t.setTextStyleIdAsync(modStyle.id); fx.push(`${comp.name}: «${next}»`); }
    }
    try { await masterToAutoLayout(comp, fx); } catch (e) { report.errors.push(`${comp.name} auto-layout: ${e.message}`); }
  }

  // 2. Every live instance: reset text overrides, keep colors/visibility/size; height hugs content.
  let live = 0, reset = 0;
  for (const comp of masters) {
    for (const inst of await comp.getInstancesAsync()) {
      let top = inst; while (top.parent && top.parent.type !== 'PAGE') top = top.parent;
      const pg = top.parent;
      if (!pg || pg.id === MASTER_PAGE || SKIP_PAGES.test(pg.name)) continue;
      live++;
      try { if (await resetTextOverrides(inst, fx)) reset++; } catch (e) { report.errors.push(`reset ${inst.name} on ${pg.name}: ${e.message}`); }
      hug(inst);
    }
  }

  // 3. Print menus + A-frames: one scale per menu, items fill their column, columns hug.
  const printed = await printFrames();
  for (const frame of printed) {
    const insts = [];
    for (const i of frame.findAllWithCriteria({ types: ['INSTANCE'] })) {
      const mc = await i.getMainComponentAsync();
      if (mc && masterIds.has(mc.id)) insts.push(i);
    }
    if (!insts.length) continue;
    const counts = {};
    insts.forEach(i => { const k = (i.scaleFactor || 1).toFixed(3); counts[k] = (counts[k] || 0) + 1; });
    const T = Number(Object.entries(counts).sort((a, b) => b[1] - a[1] || Number(b[0]) - Number(a[0]))[0][0]);
    const cols = new Set(insts.map(i => i.parent));
    for (const col of cols) {
      if (col.type !== 'FRAME') continue;
      if (col.layoutMode === 'NONE') {
        const x = col.x, y = col.y, w = col.width;
        const kids = [...col.children].sort((a, b) => a.y - b.y);
        const gaps = kids.slice(1).map((k, n) => k.y - (kids[n].y + kids[n].height)).filter(g => g > 0);
        kids.forEach((k, n) => col.insertChild(n, k));
        col.layoutMode = 'VERTICAL';
        col.itemSpacing = gaps.length ? Math.round(gaps.sort((a, b) => a - b)[Math.floor(gaps.length / 2)]) : 44;
        col.counterAxisSizingMode = 'FIXED';
        col.resizeWithoutConstraints(w, col.height);
        col.x = x; col.y = y;
      }
      col.primaryAxisSizingMode = 'AUTO';
    }
    for (const i of insts) {
      const sf = i.scaleFactor || 1;
      if (Math.abs(sf - T) > 0.0005) i.rescale(T / sf);
      try { i.layoutSizingHorizontal = 'FILL'; } catch (e) { report.errors.push(`fill ${i.name} in ${frame.name}: ${e.message}`); }
      hug(i);
    }
    fx.push(`${frame.name}: scale ${T}, ${insts.length} items fill ${cols.size} column(s)`);
  }

  console.log('M&P print fix', JSON.stringify({ live, reset, changes: fx, errors: report.errors }, null, 2));
  figma.closePlugin(`Masters auto-layout · ${reset}/${live} instances re-linked · ${printed.length} print menus` +
    (report.errors.length ? ` — ${report.errors.length} error(s), see console` : ''));
}

// ---------- Command 4: finish the 5 masters + print styles ----------
const PRINT_DEFS = [
  { name: 'Print/Item', family: 'BentonSans Cond Bold', size: 38, lh: { unit: 'AUTO' }, from: 'Screen/Item' },
  { name: 'Print/Price', family: 'BentonSans Bold', size: 26, lh: { unit: 'PERCENT', value: 125 }, textCase: 'UPPER', from: 'Screen/Price' },
  { name: 'Print/Description', family: 'BentonSans Cond Regular', size: 22, lh: { unit: 'PERCENT', value: 127 }, from: 'Screen/Description' },
  { name: 'Print/Modifier', family: 'BentonSans Comp Bold', size: 22, lh: { unit: 'PERCENT', value: 120 }, from: 'Screen/Modifier' },
];

async function finishPrint() {
  const fx = [];
  try { await figma.saveVersionHistoryAsync('Before M&P print styles'); } catch (e) { report.errors.push('version save: ' + e.message); }

  // 1. The masters that didn't convert last time.
  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  const masters = masterPage.findAllWithCriteria({ types: ['COMPONENT'] });
  const masterIds = new Set(masters.map(m => m.id));
  const converted = new Set();
  for (const comp of masters) {
    if (comp.layoutMode !== 'NONE') continue;
    try { await masterToAutoLayout(comp, fx); converted.add(comp.id); }
    catch (e) { report.errors.push(`${comp.name} auto-layout: ${e.message}`); }
  }

  // 2. Print styles (sizes are in master units; each print menu's scale enlarges them).
  const existing = await figma.getLocalTextStylesAsync();
  const map = {}; // screen style id -> print style
  for (const d of PRINT_DEFS) {
    const fontName = { family: d.family, style: 'Regular' };
    await figma.loadFontAsync(fontName);
    let s = existing.find(x => x.name === d.name);
    if (!s) { s = figma.createTextStyle(); s.name = d.name; }
    s.fontName = fontName; s.fontSize = d.size; s.lineHeight = d.lh;
    s.letterSpacing = { unit: 'PERCENT', value: 0 }; s.textCase = d.textCase || 'ORIGINAL';
    const screen = existing.find(x => x.name === d.from);
    if (screen) map[screen.id] = s;
  }

  // 3. Live instances of newly converted masters hug their content.
  for (const comp of masters) {
    if (!converted.has(comp.id)) continue;
    for (const inst of await comp.getInstancesAsync()) {
      let top = inst; while (top.parent && top.parent.type !== 'PAGE') top = top.parent;
      if (!top.parent || top.parent.id === MASTER_PAGE || SKIP_PAGES.test(top.parent.name)) continue;
      hug(inst);
    }
  }

  // 4. Print menus: Print/* style overrides (copy stays linked), fill column, hug height.
  let styled = 0;
  for (const frame of await printFrames()) {
    let n = 0;
    for (const i of frame.findAllWithCriteria({ types: ['INSTANCE'] })) {
      const mc = await i.getMainComponentAsync();
      if (!mc || !masterIds.has(mc.id)) continue;
      for (const t of i.findAllWithCriteria({ types: ['TEXT'] })) {
        const ps = typeof t.textStyleId === 'string' && map[t.textStyleId];
        if (!ps) continue;
        await loadFonts(t);
        await t.setTextStyleIdAsync(ps.id);
        styled++;
      }
      if (i.parent && i.parent.layoutMode && i.parent.layoutMode !== 'NONE') {
        try { i.layoutSizingHorizontal = 'FILL'; } catch (e) { report.errors.push(`fill ${i.name}: ${e.message}`); }
      }
      hug(i);
      n++;
    }
    fx.push(`${frame.name}: ${n} items on Print styles`);
  }

  console.log('M&P print styles', JSON.stringify({ converted: [...converted].length, styled, changes: fx, errors: report.errors }, null, 2));
  figma.closePlugin(`${converted.size} masters converted · ${styled} print text layers on Print styles` +
    (report.errors.length ? ` — ${report.errors.length} error(s), see console` : ''));
}

// The Figma server can't load Benton, so layout changes made from outside
// left stale text geometry. Re-measure every master text and re-fit every
// live instance here, where the fonts load.
async function reflowText(keepOpen) {
  try { await figma.saveVersionHistoryAsync('Before M&P reflow'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  const masters = masterPage.findAllWithCriteria({ types: ['COMPONENT'] });
  let texts = 0, insts = 0;
  for (const comp of masters) {
    for (const t of comp.findAllWithCriteria({ types: ['TEXT'] })) {
      try {
        await loadFonts(t);
        const ar = t.textAutoResize;
        t.textAutoResize = 'NONE'; t.textAutoResize = ar;
        texts++;
      } catch (e) { report.errors.push(`${comp.name} text: ${e.message}`); }
    }
  }
  for (const comp of masters) {
    if (!comp.layoutMode || comp.layoutMode === 'NONE') continue; // badges: nothing to re-fit
    for (const inst of await comp.getInstancesAsync()) {
      let nested = false; for (let a = inst.parent; a && a.type !== 'PAGE'; a = a.parent) if (a.type === 'INSTANCE') { nested = true; break; }
      if (nested) continue; // re-fits with its parent item
      let top = inst; while (top.parent && top.parent.type !== 'PAGE') top = top.parent;
      if (!top.parent || top.parent.id === MASTER_PAGE || SKIP_PAGES.test(top.parent.name)) continue;
      try {
        for (const t of inst.findAllWithCriteria({ types: ['TEXT'] })) await loadFonts(t);
        const par = inst.parent;
        if (par && par.layoutMode && par.layoutMode !== 'NONE' && inst.layoutPositioning !== 'ABSOLUTE') {
          const sz = inst.layoutSizingHorizontal;
          inst.layoutSizingHorizontal = 'FIXED'; inst.layoutSizingHorizontal = sz;
        } else {
          const w = inst.width; inst.resize(w + 1, inst.height); inst.resize(w, inst.height);
        }
        inst.layoutSizingVertical = 'HUG';
        insts++;
      } catch (e) { report.errors.push(`${inst.name}: ${e.message}`); }
    }
  }
  console.log('M&P reflow', JSON.stringify({ texts, insts, errors: report.errors }, null, 2));
  if (keepOpen) return { texts, insts };
  figma.closePlugin(`Reflowed ${texts} master texts · ${insts} items` + (report.errors.length ? ` — ${report.errors.length} error(s), see console` : ''));
}

// Drinks, sides, pastries: restore the two pastry descriptions the swap lost,
// tidy prices to "3.5", then re-measure everything (masters, live items, and
// loose text on the print menus that were just resized for bleed).
const PASTRY_DESC = {
  'SIDE / Blueberry Muffin': 'Local milled flour, Vermont butter, Maine blueberries baked with a blueberry sugar crumble topping',
  'SIDE / Chocolate Chunk Cookie': 'Local milled flour, Vermont butter, Vital Farms eggs, brown sugar, dark and milk chocolate, sea salt',
};
// Pastry descriptions show on EVERY M&P print menu, not just LEX. The review
// notes asked for them menu by menu -- Bay, Bow, JMP, HSP and both FHB sides,
// six mentions, with LEX named as the reference to match (docs/MENU-EDITS.md
// §3.2). Seena confirmed 2026-12-05: leave them in. They stay off the
// screen menus and the A-frames, which list sandos only.
function showDescIn(frame) {
  return !!frame && PRINT_MENU_RE.test(frame.name) && !NOT_MP_RE.test(frame.name);
}

// Loose (non-instance) text that has to be re-measured after a resize: the
// print menus. Resolved by name for the same reason printFrames() is.
async function looseTextFrames() { return mpFrames(PRINT_MENU_RE); }

async function drinksSides() {
  try { await figma.saveVersionHistoryAsync('Before M&P drinks/sides fix'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  const fx = [];
  const all = masterPage.findAllWithCriteria({ types: ['COMPONENT'] });
  const descSrc = all.find(c => c.name === 'PASTRY / Cinnamon Bun');
  const srcText = descSrc && descSrc.findAll(n => n.type === 'TEXT').find(t => t.parent === descSrc || t.parent.type !== 'FRAME' || t.parent.name !== 'Title and Price');

  // 1. Pastry descriptions back onto their masters.
  for (const [name, copy] of Object.entries(PASTRY_DESC)) {
    const comp = all.find(c => c.name === name);
    if (!comp || !srcText) { report.errors.push('missing ' + name); continue; }
    if (comp.findAll(n => n.type === 'TEXT').some(t => t.characters === copy)) continue;
    try {
      let row = comp;
      if (comp.layoutMode === 'HORIZONTAL') {
        row = makeRow('Title and Price');
        row.itemSpacing = comp.itemSpacing; row.counterAxisAlignItems = comp.counterAxisAlignItems;
        for (const k of [...comp.children]) row.appendChild(k);
        comp.appendChild(row);
        comp.layoutMode = 'VERTICAL'; comp.itemSpacing = 5;
        comp.primaryAxisSizingMode = 'AUTO'; comp.counterAxisSizingMode = 'AUTO';
      }
      await loadFonts(srcText);
      const d = srcText.clone();
      comp.appendChild(d);
      d.characters = copy;
      d.textAutoResize = 'HEIGHT';
      d.resize(srcText.width, d.height);
      fx.push('description added: ' + name);
      for (const inst of await comp.getInstancesAsync()) {
        let top = inst; while (top.parent && top.parent.type !== 'PAGE') top = top.parent;
        if (top.parent && top.parent.id === MASTER_PAGE) continue;
        const it = inst.findAll(n => n.type === 'TEXT').find(t => t.characters === copy);
        if (it) it.visible = showDescIn(top);
      }
    } catch (e) { report.errors.push(`${name}: ${e.message}`); }
  }

  // 2. Prices like 3.50 -> 3.5 on drink/side/pastry/specialty masters.
  for (const comp of all.filter(c => /^(DRINK|SIDE|SPECIALTY|PASTRY) \//.test(c.name))) {
    for (const t of comp.findAll(n => n.type === 'TEXT')) {
      const next = t.characters.replace(/(\d)\.50\b/g, '$1.5');
      if (next !== t.characters) { await loadFonts(t); t.characters = next; fx.push(`${comp.name}: ${next.slice(0, 30)}`); }
    }
  }

  // 3. Loose text on the resized print menus and concept screens.
  let loose = 0;
  for (const f of await looseTextFrames()) {
    for (const t of f.findAll(n => n.type === 'TEXT')) {
      let a = t.parent, inInst = false; while (a && a !== f) { if (a.type === 'INSTANCE') { inInst = true; break; } a = a.parent; }
      if (inInst) continue;
      try { await loadFonts(t); const ar = t.textAutoResize; t.textAutoResize = 'NONE'; t.textAutoResize = ar; loose++; }
      catch (e) { report.errors.push(`loose text: ${e.message}`); }
    }
  }
  fx.push(`${loose} loose text layers re-measured`);
  console.log('M&P drinks/sides', JSON.stringify({ changes: fx, errors: report.errors }, null, 2));
  // 4. Re-measure masters + every live item (closes the plugin).
  await reflowText();
}

// ---------------------------------------------------------------------------
// 7. BOW/LEX linking: new masters (lunch, fries, maple cream cold brew, basic
// spice), Thicc promoted to a master, BLT npd -> BLT master, lunch items on
// BOW favorites + LEX register 2 swapped to instances that keep their local look.
const NEW_MASTERS = [
  // [name, cloneFromId, { name, price, desc, mod } ; mod null = remove]
  ['LUNCH / Philly Cheesesteak', '1699:3728', { name: 'Philly Cheesesteak', price: '19', desc: 'Griddled shaved rib eye steak, cooper sharp cheese sauce on toasted Flourhouse Bakery sesame seed sub roll', mod: 'make it a Steak Bomb! 22' }],
  ['LUNCH / Steak Bomb', '1699:3728', { name: 'Steak Bomb', price: '22', desc: 'Griddled shaved rib eye steak, griddled red onions, green peppers, mushrooms and pepperoni drizzled with new school American cheese sauce on toasted Flourhouse Bakery sesame seed sub roll', mod: null }],
  ['LUNCH / Smash Burger', '1699:3728', { name: 'Smash Burger', price: '9.5', desc: '2 smashed beef patties, American cheese, phuct burger sauce on a griddled potato bun', mod: null }],
  ['LUNCH / Caesar Wrap', '1699:3728', { name: 'Caesar Wrap', price: '14.5', desc: 'Crispy chicken cutlets, romaine lettuce, Caesar dressing and Parmesan cheese aged 18 months, wrapped in a griddled flour tortilla', mod: 'swap tortilla for sesame bread +2' }],
  ['SIDE / Fries', 'SIDE / Loaded Hash Brown', { name: 'Fries', price: '4', desc: 'Our crispy golden fries', mod: 'add bacon 3  •  add cheese sauce 1' }],
  ['DRINK / Maple Cream Cold Brew', 'DRINK / Cold Brew', { name: 'Maple Cream Cold Brew', price: '5' }],
  ['SPECIALTY / Basic Spice', 'SPECIALTY / Boston Cream Pie', { name: 'Basic Spice', price: '7.25' }],
];
// Swaps: name text, desc text (or null), container to remove (or null = remove name/desc only)
const SWAPS = [
  ['LUNCH / Philly Cheesesteak', '3089:4116', '3089:4117', '3089:4115'],
  ['LUNCH / Smash Burger', '3089:4119', '3089:4120', '3089:4118'],
  ['LUNCH / Caesar Wrap', '3089:4122', '3089:4123', '3089:4121'],
  ['SIDE / Loaded Hash Brown', '3089:4125', '3089:4126', null],
  ['SIDE / Fries', '3089:4130', '3089:4131', '3089:4129'],
  ['LUNCH / Philly Cheesesteak', '2695:1928', '2695:1929', '2695:1927'],
  ['LUNCH / Smash Burger', '2695:1931', '2695:1932', '2695:1930'],
  ['LUNCH / Caesar Wrap', '2695:1934', '2695:1935', '2695:1933'],
  ['SIDE / Loaded Hash Brown', '2695:1937', '2695:1938', null],
  ['SIDE / Fries', '2695:1942', '2695:1943', '2695:1941'],
  ['LUNCH / Caesar Wrap', '3736:898', '3736:899', null],
  ['LUNCH / Steak Bomb', 'LEX_STEAK', '3736:909', null],
  ['LUNCH / Philly Cheesesteak', 'LEX_PHILLY', 'LEX_PHILLY_DESC', null],
  ['DRINK / Maple Cream Cold Brew', '2178:3928', null, '2178:3927'],
];
const LEX_CLASSIC = '3736:901';
const EXTRA_LOOSE = ['2178:3652', '2523:2171', '2178:3889', '3089:4086', '2695:1898', '1080:370', '3735:391'];

function roleTexts(node) {
  const all = node.findAll(n => n.type === 'TEXT');
  const row = node.findOne(n => n.type === 'FRAME' && n.name === 'Title and Price') ||
              (node.layoutMode === 'HORIZONTAL' && node.children.every(k => k.type === 'TEXT') ? node : null);
  const rowT = row ? row.findAll(n => n.type === 'TEXT') : all.slice(0, 1);
  const rest = all.filter(t => !rowT.includes(t)).sort((a, b) => a.y - b.y);
  return { name: rowT[0], price: rowT[1], desc: rest[0], mod: rest.length > 1 ? rest[rest.length - 1] : null };
}
async function setText(t, s) { if (!t) return; await loadFonts(t); t.characters = s; }
function styleAt(t, i) {
  return { fontName: t.getRangeFontName(i, i + 1), fontSize: t.getRangeFontSize(i, i + 1), fills: t.getRangeFills(i, i + 1),
           lineHeight: t.getRangeLineHeight(i, i + 1), letterSpacing: t.getRangeLetterSpacing(i, i + 1) };
}
async function applyStyle(t, s, upper) {
  if (!t || !s) return;
  await loadFonts(t); await figma.loadFontAsync(s.fontName);
  t.fontName = s.fontName; t.fontSize = s.fontSize; t.fills = s.fills; t.letterSpacing = s.letterSpacing;
  if (s.lineHeight) t.lineHeight = s.lineHeight;
  if (upper) t.textCase = 'UPPER';
}
const isUpper = s => s.replace(/[^A-Za-z]/g, '').length > 2 && s === s.toUpperCase();

async function bowLex() {
  try { await figma.saveVersionHistoryAsync('Before M&P BOW/LEX linking'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const fx = [];
  const styles = await ensureStyles();
  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  const masterFrame = await figma.getNodeByIdAsync('1699:366');
  const byName = n => masterPage.findOne(c => c.type === 'COMPONENT' && c.name === n);

  // A. Thicc -> real master
  const thicc = await figma.getNodeByIdAsync('1023:4016');
  if (thicc && thicc.type === 'COMPONENT') {
    try {
      masterPage.appendChild(thicc); thicc.name = 'THICC NPD'; thicc.x = -599; thicc.y = 900;
      await processMaster(thicc, styles); await masterToAutoLayout(thicc, fx); fx.push('Thicc promoted to master');
    } catch (e) { report.errors.push('thicc: ' + e.message); }
  }
  // B. BLT npd -> BLT master on live pages
  const bltNpd = await figma.getNodeByIdAsync('1554:6063');
  const blt = await figma.getNodeByIdAsync('3354:4824');
  if (bltNpd && blt) {
    let n = 0;
    for (const i of await bltNpd.getInstancesAsync()) {
      let p = i; while (p.type !== 'PAGE') p = p.parent;
      if (SKIP_PAGES.test(p.name)) continue;
      try { for (const t of i.findAll(x => x.type === 'TEXT')) await loadFonts(t); const w = i.width; i.swapComponent(blt); i.resetOverrides(); if (i.parent.layoutMode && i.parent.layoutMode !== 'NONE') i.layoutSizingHorizontal = 'FILL'; n++; }
      catch (e) { report.errors.push('BLT swap: ' + e.message); }
    }
    fx.push(`${n} BLT npd -> BLT master`);
  }
  // C. New masters
  let y = masterFrame.height + 40;
  for (const [name, from, copy] of NEW_MASTERS) {
    if (byName(name)) continue;
    try {
      const src = /:/.test(from) && !/ \/ /.test(from) ? await figma.getNodeByIdAsync(from) : byName(from);
      const c = src.clone();
      masterFrame.appendChild(c);
      c.name = name; c.x = 2703; c.y = y;
      if (c.layoutMode === 'NONE') { // old absolute block -> vertical stack
        const kids = [...c.children].sort((a, b) => a.y - b.y); kids.forEach((k, i) => c.insertChild(i, k));
        c.layoutMode = 'VERTICAL'; c.itemSpacing = GAP; c.primaryAxisSizingMode = 'AUTO'; c.counterAxisSizingMode = 'FIXED';
      }
      const r = roleTexts(c);
      await setText(r.name, copy.name); if (r.name) r.name.name = 'name';
      await setText(r.price, copy.price); if (r.price) r.price.name = 'price';
      if ('desc' in copy && r.desc) { await setText(r.desc, copy.desc); r.desc.name = 'desc'; if (r.desc.textAutoResize === 'NONE') r.desc.textAutoResize = 'HEIGHT'; }
      if ('mod' in copy && r.mod) { if (copy.mod === null) r.mod.remove(); else { await setText(r.mod, copy.mod); r.mod.name = 'mod'; } }
      for (const tag of c.findAll(n => n.name === 'Tag' || n.name === 'Modifier Row')) if (!tag.findOne(t => t.type === 'TEXT' && t.name === 'mod')) tag.remove();
      y += c.height + 30; fx.push('master ' + name);
    } catch (e) { report.errors.push(name + ': ' + e.message); }
  }
  masterFrame.resizeWithoutConstraints(masterFrame.width, Math.max(masterFrame.height, y + 40));

  // D. Swaps that keep the local look
  const lexClassic = await figma.getNodeByIdAsync(LEX_CLASSIC);
  if (lexClassic) lexClassic.clipsContent = false;
  const lexText = re => lexClassic ? lexClassic.findOne(t => t.type === 'TEXT' && re.test(t.characters)) : null;
  const resolve = async id => id === 'LEX_STEAK' ? lexText(/^Steak Bomb/) : id === 'LEX_PHILLY' ? lexText(/^Philly/) : id === 'LEX_PHILLY_DESC' ? lexText(/^Griddled/) : (id ? await figma.getNodeByIdAsync(id) : null);
  let swapped = 0;
  for (const [mName, nameId, descId, boxId] of SWAPS) {
    try {
      const comp = byName(mName); const nameT = await resolve(nameId); const descT = await resolve(descId); const box = boxId ? await figma.getNodeByIdAsync(boxId) : null;
      if (!comp || !nameT) { report.errors.push(`swap ${mName}: missing ${!comp ? 'master' : 'text ' + nameId}`); continue; }
      await loadFonts(nameT); if (descT) await loadFonts(descT);
      const N = nameT.characters; const D = descT ? descT.characters : '';
      const sName = styleAt(nameT, 0), sPrice = styleAt(nameT, N.length - 1);
      const dLines = D.split(/\n|\r/).filter(s => s.trim());
      const sDesc = descT ? styleAt(descT, 0) : null;
      const sMod = dLines.length > 1 ? styleAt(descT, D.length - 1) : null;
      const anchor = box || nameT;
      const parent = anchor.parent; const idx = parent.children.indexOf(anchor);
      const inst = comp.createInstance(); parent.insertChild(idx, inst);
      const auto = parent.type === 'FRAME' && parent.layoutMode && parent.layoutMode !== 'NONE';
      if (!auto) { inst.x = anchor.x; inst.y = anchor.y; }
      const r = roleTexts(inst);
      for (const t of [r.name, r.price, r.desc, r.mod]) if (t) await loadFonts(t);
      await applyStyle(r.name, sName, isUpper(N));
      await applyStyle(r.price, sPrice, false);
      if (r.desc) { if (sDesc) await applyStyle(r.desc, sDesc, false); else r.desc.visible = false; }
      if (r.mod) { if (sMod) await applyStyle(r.mod, sMod, isUpper(dLines[dLines.length - 1])); else r.mod.visible = false; }
      if (!auto) { const w = Math.max(box ? box.width : 0, nameT.width, descT ? descT.width : 0); inst.resize(w, inst.height); try { inst.layoutSizingVertical = 'HUG'; } catch (e) {} }
      if (box) box.remove(); else { nameT.remove(); if (descT) descT.remove(); }
      swapped++;
    } catch (e) { report.errors.push(`swap ${mName} ${nameId}: ${e.message}`); }
  }
  if (lexClassic && !lexClassic.removed && lexClassic.children.length === 0) lexClassic.remove();
  fx.push(`${swapped} items swapped`);

  // E. Bfast Grilled Crack price hugs its text (so prices align); concept C legal line
  const bgc = await figma.getNodeByIdAsync('1699:3726');
  const bgcPrice = bgc && roleTexts(bgc).price;
  if (bgcPrice) { await loadFonts(bgcPrice); bgcPrice.textAutoResize = 'WIDTH_AND_HEIGHT'; bgcPrice.layoutSizingHorizontal = 'HUG'; }
  const cLegal = await figma.getNodeByIdAsync('3854:443');
  if (cLegal) { await loadFonts(cLegal); cLegal.textAutoResize = 'HEIGHT'; cLegal.resize(1780, cLegal.height); cLegal.y = 1080 - 88 - 14 - cLegal.height; }

  // F. Re-measure loose text everywhere we touched, then masters + items.
  const extra = [];
  for (const id of EXTRA_LOOSE) { const n = await figma.getNodeByIdAsync(id); if (n) extra.push(n); }
  for (const f of [...await looseTextFrames(), ...extra]) {
    for (const t of f.findAll(n => n.type === 'TEXT')) {
      let a = t.parent, inInst = false; while (a && a !== f) { if (a.type === 'INSTANCE') { inInst = true; break; } a = a.parent; }
      if (inInst) continue;
      try { await loadFonts(t); const ar = t.textAutoResize; t.textAutoResize = 'NONE'; t.textAutoResize = ar; } catch (e) {}
    }
  }
  console.log('M&P BOW/LEX', JSON.stringify({ changes: fx, errors: report.errors }, null, 2));
  await reflowText();
}

// 8. NEW badge is now a component placed at the start of the title row, so the
// old "     Name" leading-space trick has to go. Then reflow.
async function badgeTidy() {
  try { await figma.saveVersionHistoryAsync('Before M&P badge tidy'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  let n = 0;
  for (const comp of masterPage.findAllWithCriteria({ types: ['COMPONENT'] })) {
    for (const t of comp.findAll(x => x.type === 'TEXT' && /^\s+\S/.test(x.characters))) {
      try { await loadFonts(t); t.characters = t.characters.replace(/^\s+/, ''); n++; } catch (e) { report.errors.push(comp.name + ': ' + e.message); }
    }
  }
  const fx = [];
  const comp = name => masterPage.findOne(c => c.type === 'COMPONENT' && c.name === name);
  const lhb = comp('SIDE / Loaded Hash Brown'), fries = comp('SIDE / Fries'), cin = comp('PASTRY / Cinnamon Bun');
  const descSrc = cin && cin.findAll(t => t.type === 'TEXT').find(t => !(t.parent && t.parent.name === 'Title and Price'));
  // 1. Loaded Hash Brown: stack it and give it a description.
  if (lhb && descSrc && !lhb.findOne(t => t.type === 'TEXT' && t.name === 'desc')) {
    try {
      const kids = [...lhb.children].sort((a, b) => a.y - b.y); kids.forEach((k, i) => lhb.insertChild(i, k));
      lhb.layoutMode = 'VERTICAL'; lhb.itemSpacing = GAP; lhb.primaryAxisSizingMode = 'AUTO'; lhb.counterAxisSizingMode = 'FIXED';
      await loadFonts(descSrc);
      const d = descSrc.clone(); lhb.insertChild(1, d); d.name = 'desc';
      d.characters = 'Crispy golden hash brown topped with melted cheddar, Monterey and Gruyère cheeses, sour cream, crispy chopped bacon and fresh scallions';
      d.textAutoResize = 'HEIGHT'; d.layoutSizingHorizontal = 'FILL';
      const mod = lhb.findAll(t => t.type === 'TEXT').find(t => /^add bacon/.test(t.characters));
      if (mod) { await loadFonts(mod); mod.name = 'mod'; mod.textAutoResize = 'HEIGHT'; mod.layoutSizingHorizontal = 'FILL'; }
      fx.push('Loaded Hash Brown: description added');
    } catch (e) { report.errors.push('LHB: ' + e.message); }
  }
  // 2. Fries: add its modifier line back.
  if (fries && lhb && !fries.findOne(t => t.type === 'TEXT' && /^add bacon/.test(t.characters))) {
    try {
      const src = lhb.findAll(t => t.type === 'TEXT').find(t => /^add bacon/.test(t.characters));
      await loadFonts(src); const m = src.clone(); fries.appendChild(m); m.name = 'mod';
      m.characters = 'add bacon 3  •  add cheese sauce 1'; m.textAutoResize = 'HEIGHT'; m.layoutSizingHorizontal = 'FILL';
      fx.push('Fries: modifier added');
    } catch (e) { report.errors.push('Fries: ' + e.message); }
  }
  // 3. Elsewhere: drop the local copy that sat beside the linked Loaded Hash Brown.
  const FAV = new Set(['3089:4086', '2695:1898']);
  const topOf = n => { let a = n; while (a.parent && a.parent.type !== 'PAGE') a = a.parent; return a; };
  if (lhb) for (const i of await lhb.getInstancesAsync()) {
    const top = topOf(i); const page = top.parent;
    if (!page || page.id === MASTER_PAGE || SKIP_PAGES.test(page.name) || FAV.has(top.id)) continue;
    try {
      const sibs = i.parent.children.filter(s => s.type === 'TEXT' && /^(Our crispy|Crispy golden|add bacon)/i.test(s.characters));
      for (const s of sibs) s.remove();
      i.resetOverrides(); if (sibs.length) fx.push('LHB local copy removed in ' + top.name);
      const box = i.parent;
      if (box.type === 'FRAME' && box.layoutMode === 'NONE' && box.children.length === 1 && box.parent.layoutMode && box.parent.layoutMode !== 'NONE') {
        box.parent.insertChild(box.parent.children.indexOf(box), i); box.remove();
      }
    } catch (e) { report.errors.push('LHB inst: ' + e.message); }
  }
  // 4. BOW favorites: Loaded Hash Brown + Fries take the Philly item's look.
  for (const fid of FAV) {
    const f = await figma.getNodeByIdAsync(fid); if (!f) continue;
    const philly = f.findOne(n => n.type === 'INSTANCE' && n.name === 'LUNCH / Philly Cheesesteak'); if (!philly) continue;
    const P = roleTexts(philly);
    for (const i of f.findAll(n => n.type === 'INSTANCE' && (n.name === 'SIDE / Loaded Hash Brown' || n.name === 'SIDE / Fries'))) {
      try {
        i.resetOverrides(); const R = roleTexts(i);
        for (const role of ['name', 'price', 'desc', 'mod']) {
          const a = P[role], b = R[role]; if (!a || !b) continue;
          await loadFonts(a); await loadFonts(b);
          b.fontName = a.fontName; b.fontSize = a.fontSize; b.fills = a.fills; b.letterSpacing = a.letterSpacing; b.lineHeight = a.lineHeight; b.textCase = a.textCase;
        }
        try { i.layoutSizingVertical = 'HUG'; } catch (e) {}
        fx.push(`${f.name}: ${i.name} restyled`);
      } catch (e) { report.errors.push('fav restyle: ' + e.message); }
    }
  }
  // 5. Concept C: OUR FAVES label sits after its star.
  const faves = await figma.getNodeByIdAsync('3854:556'), star = await figma.getNodeByIdAsync('3854:634');
  if (faves && star) { await loadFonts(faves); faves.textAutoResize = 'WIDTH_AND_HEIGHT'; faves.textAlignHorizontal = 'LEFT'; faves.x = star.x + star.width + 14; }
  console.log('M&P badge tidy', JSON.stringify({ trimmed: n, changes: fx, errors: report.errors }, null, 2));
  await reflowText();
}

// 9. Copy audit: shorter descriptions + fixes, applied on the masters so
// every linked menu picks them up.
const COPY_AUDIT = {
  '3866:12163': 'Shaved rib eye, griddled onions, peppers, mushrooms, pepperoni and New School American cheese sauce on a Flourhouse sesame sub roll',
  '853:5928': 'Vital Farms scrambled eggs, sharp cheddar, hash brown, avocado, pico de gallo, salsas and crema in a supersized flour tortilla',
  '896:21816': 'Two smashed patties, New School American, caramelized and raw onions, house pickles and phuct sauce on our house-made milk roll',
  '2919:1348': 'Griddled pastrami, sauerkraut, American, cheddar, Monterey and Gruyère on buttered house-made sourdough, with Oh No Sauce on the side',
  '896:21883': 'Two smashed patties, New School American, lettuce, onions, house pickles and kewpie mayo on our house-made milk roll',
  '2919:1645': 'Vital Farms fried egg, griddled pastrami, cheddar, Monterey, Gruyère and Oh No Sauce on our house-made English muffin',
  '3832:6232': 'Ibérico de Bellota bacon, Vital Farms fried egg and 24-month Vermont cheddar on our house-made English muffin',
  '3880:13221': 'Topped with melted cheddar, Monterey and Gruyère, sour cream, bacon and scallions',
  '1699:4222': 'Vital Farms fried eggs, bacon, cheddar, avocado, red onion and house mayo on toasted house-made multigrain',
  '865:6746': 'Vital Farms fried egg, bacon, American, golden hash brown and sriracha ketchup on our house-made English muffin',
  '1023:4002': 'Soft-scrambled Vital Farms eggs, New School American, house mayo and scallions on griddled thick-cut milk loaf',
  '1699:4038': "House-battered buttermilk fried chicken, blue cheese, Zab's hot sauce, lettuce and tomato in a supersized flour tortilla",
  '3866:12175': 'Crispy chicken cutlets, romaine, Caesar dressing and 18-month Parmesan in a griddled flour tortilla',
  '3855:1907': 'Local milled flour, Vermont butter, cinnamon and brown sugar, baked daily with vanilla cream cheese frosting',
  '896:18277': 'Two smashed patties with melted American, cheddar, Monterey and Gruyère on house-made sourdough batard',
  '853:954': 'Vital Farms fried eggs, extra bacon, American, cheddar, Monterey and Gruyère on buttered house-made sourdough',
  '3866:12157': 'Shaved rib eye and Cooper Sharp cheese sauce on a toasted Flourhouse sesame sub roll',
  '3851:8156': 'Local milled flour, Vermont butter, Vital Farms eggs, brown sugar, dark and milk chocolate, sea salt',
  '3866:12169': 'Two smashed beef patties, American cheese and phuct burger sauce on a griddled potato bun',
  '3832:6398': 'American, cheddar, Monterey and Gruyère on griddled Flourhouse sourdough',
  '3851:7119': 'add bacon 3  •  avocado 2.5  •  egg 2  •  extra hash brown 3',
  '896:18278': 'add bacon 3  •  avocado 2  •  pickles 0.5  •  caramelized onions 1  •  mayo 0.5',
  '853:482': 'Vital Farms fried egg and American cheese on our house-made English muffin',
  '961:3941': 'Vital Farms fried egg, sausage and pimento cheese on our house-made English muffin',
};
const PRICE_AUDIT = [['MAPLE NPD', '11.50', '11.5'], ['NUTELLA FLUFF np', '8.50', '8.5']];

async function copyAudit() {
  try { await figma.saveVersionHistoryAsync('Before M&P copy audit'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const masterPage = await figma.getNodeByIdAsync(MASTER_PAGE);
  await masterPage.loadAsync();
  let n = 0;
  for (const [id, copy] of Object.entries(COPY_AUDIT)) {
    const t = await figma.getNodeByIdAsync(id);
    if (!t || t.type !== 'TEXT') { report.errors.push('missing text ' + id); continue; }
    try { await loadFonts(t); t.characters = copy; n++; } catch (e) { report.errors.push(id + ': ' + e.message); }
  }
  for (const [name, from, to] of PRICE_AUDIT) {
    const c = masterPage.findOne(x => x.type === 'COMPONENT' && x.name === name);
    const t = c && c.findOne(x => x.type === 'TEXT' && x.characters.trim() === from);
    if (!t) { report.errors.push(`price ${name} ${from} not found`); continue; }
    await loadFonts(t); t.characters = to; n++;
  }
  console.log('M&P copy audit', JSON.stringify({ updated: n, errors: report.errors }));
  await reflowText();
}

// Avocado add-on is 2.5 everywhere (Patty Melt master said 2). Fix the master, then any
// stray local text that still says "avocado 2" without the .5.
async function avocadoPrice() {
  try { await figma.saveVersionHistoryAsync('Before avocado 2.5'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const re = /avocado 2(?![.\d])/gi;
  let n = 0;
  const fix = async t => {
    if (!re.test(t.characters)) return; re.lastIndex = 0;
    try {
      await loadFonts(t);
      let m; const hits = [];
      while ((m = re.exec(t.characters))) hits.push(m.index + m[0].length);
      for (const end of hits.reverse()) t.insertCharacters(end, '.5', 'BEFORE');
      n++;
    } catch (e) { report.errors.push(t.id + ': ' + e.message); }
  };
  const pm = await figma.getNodeByIdAsync('896:18278');
  if (pm && pm.type === 'TEXT') await fix(pm); else report.errors.push('Patty Melt modifier not found');
  for (const page of figma.root.children) {
    if (SKIP_PAGES.test(page.name)) continue;
    await page.loadAsync();
    for (const t of page.findAllWithCriteria({ types: ['TEXT'] })) await fix(t);
  }
  console.log('M&P avocado 2.5', JSON.stringify({ updated: n, errors: report.errors }));
  await reflowText();
}

// A-frame drafts (A, B, C): label text, price kept on the title line, even columns.
const AFRAME_PAGE = 'M&P - AFRAME MENUS';
async function aframeFlow() {
  await reflowText(true);
  const page = figma.root.children.find(p => p.name === AFRAME_PAGE);
  await page.loadAsync();
  const frames = page.children.filter(f => /^A-FRAME – SANDOS/.test(f.name));
  let fixed = 0;
  for (const F of frames) {
    for (const [name, text] of [['BREAKFAST label', 'BREAKFAST'], ['LUNCH label', 'LUNCH']]) {
      const t = F.findOne(n => n.type === 'TEXT' && n.name === name);
      if (t) { try { await loadFonts(t); t.characters = text; } catch (e) { report.errors.push(name + ': ' + e.message); } }
    }
    const body = F.findOne(n => n.name === 'Menu Body');
    if (!body) continue;
    // loose labels (OUR FAVES etc.) were resized by the API without fonts: re-measure them
    for (const t of body.findAll(n => n.type === 'TEXT')) {
      let inInst = false; for (let a = t.parent; a && a !== body; a = a.parent) if (a.type === 'INSTANCE') { inInst = true; break; }
      if (inInst) continue;
      try { await loadFonts(t); const ar = t.textAutoResize; t.textAutoResize = 'NONE'; t.textAutoResize = ar; } catch (e) { report.errors.push(t.name + ': ' + e.message); }
    }
    const tops = body.findAll(n => n.type === 'INSTANCE' && !(() => { for (let a = n.parent; a && a !== body; a = a.parent) if (a.type === 'INSTANCE') return true; return false; })());
    for (const inst of tops) {
      const row = inst.findOne(n => n.name === 'Title and Price');
      if (!row) continue;
      const texts = row.children.filter(c => c.type === 'TEXT' && c.visible);
      const title = texts[0], price = texts.find(c => /^\$?\d/.test(c.characters.trim()));
      if (!title || !price) continue;
      try {
        for (const t of texts) await loadFonts(t);
        row.layoutWrap = 'NO_WRAP';
        row.counterAxisAlignItems = 'BASELINE';
        row.itemSpacing = Math.round(title.fontSize * 0.3);
        row.layoutSizingHorizontal = 'FILL';
        const room = inst.width - row.paddingLeft - row.paddingRight - price.width - row.itemSpacing;
        title.textAutoResize = 'WIDTH_AND_HEIGHT';
        const natural = title.width;
        if (natural > room) {
          // too long for the column: title takes the room left of the price and wraps
          title.textAutoResize = 'HEIGHT';
          title.layoutSizingHorizontal = 'FILL';
          title.textAutoResize = 'NONE'; title.textAutoResize = 'HEIGHT';
        }
        console.log('A-frame title', F.name, inst.name, JSON.stringify({ natural: Math.round(natural), room: Math.round(room), now: Math.round(title.width) }));
        fixed++;
      } catch (e) { report.errors.push(`${F.name} / ${inst.name}: ${e.message}`); }
    }
    // equal-count columns end on the same line; uneven ones stay top-aligned
    for (const cols of body.findAll(n => n.name === 'Sando Cols')) {
      const cs = cols.children;
      for (const c of cs) { c.primaryAxisSizingMode = 'AUTO'; c.primaryAxisAlignItems = 'MIN'; }
      if (cs.length === 2 && cs[0].children.length === cs[1].children.length) {
        const h = Math.max(...cs.map(c => c.height));
        for (const c of cs) { c.primaryAxisSizingMode = 'FIXED'; c.resize(c.width, h); c.primaryAxisAlignItems = 'SPACE_BETWEEN'; }
      }
    }
  }
  console.log('M&P A-frame flow', JSON.stringify({ frames: frames.length, fixed, errors: report.errors }));
  figma.closePlugin(`A-frames: ${frames.length} drafts · ${fixed} title rows` + (report.errors.length ? ` — ${report.errors.length} error(s), see console` : ''));
}

// FHB screens: local prices to the short form (5.50 -> 5.5), then reflow the newly linked items.
async function fhbTidy() { return shortPrices('FHB'); }
async function lexTidy() { return shortPrices('M&P - LEX'); }
async function shortPrices(pageName) {
  const page = figma.root.children.find(p => p.name === pageName);
  await page.loadAsync();
  let n = 0;
  for (const t of page.findAllWithCriteria({ types: ['TEXT'] })) {
    let inInst = false; for (let a = t.parent; a && a.type !== 'PAGE'; a = a.parent) if (a.type === 'INSTANCE') { inInst = true; break; }
    if (inInst || !/\d\.50\b/.test(t.characters)) continue;
    try {
      await loadFonts(t);
      const re = /(\d)\.50\b/g; let m; const hits = [];
      while ((m = re.exec(t.characters))) hits.push(m.index + 3); // index of the trailing 0
      for (const i of hits.reverse()) t.deleteCharacters(i, i + 1);
      n++;
    } catch (e) { report.errors.push(t.id + ': ' + e.message); }
  }
  console.log('M&P short prices ' + pageName, JSON.stringify({ prices: n, errors: report.errors }));
  await reflowText();
}

// LEX Screen 2: one type scale for every list on the screen.
// Item names 30, prices 24, subtitles/descriptions 18. Headers (40+) are left alone.
const LEX_SCREEN2 = '4097:6657';
const TYPE = { title: 30, price: 24, sub: 18 };
async function lexScreen2Type() {
  const f = await figma.getNodeByIdAsync(LEX_SCREEN2);
  if (!f) return figma.closePlugin('LEX Screen 2 not found');
  const counts = { title: 0, price: 0, sub: 0, skipped: 0 };
  const isPrice = t => /^\s*\d+(\.\d+)?\s*$/.test(t.characters) || /^(MD|LG)$/.test(t.characters.trim());
  for (const t of f.findAll(n => n.type === 'TEXT' && n.visible)) {
    const size = t.fontSize;
    if (size === figma.mixed || size >= 40 || /^\*Eggs/.test(t.characters.trim())) { counts.skipped++; continue; }
    let role;
    if (isPrice(t)) role = 'price';
    else if (size >= 24) role = 'title';
    else role = 'sub';
    // the specialty iced coffee list is one paragraph with tabbed prices: treat as price-size body
    if (t.characters.includes('Boston Cream Pie')) role = 'price';
    try {
      await loadFonts(t);
      if (Math.abs(t.fontSize - TYPE[role]) > 0.05) t.fontSize = TYPE[role];
      counts[role]++;
    } catch (e) { report.errors.push(`${t.characters.slice(0, 20)}: ${e.message}`); }
  }
  // re-fit, then keep Retail tucked under the specialty list
  for (const n of f.findAll(n => n.type === 'TEXT')) { try { await loadFonts(n); const ar = n.textAutoResize; n.textAutoResize = 'NONE'; n.textAutoResize = ar; } catch (e) {} }
  const spec = f.findOne(n => n.type === 'TEXT' && n.characters.includes('Boston Cream Pie'));
  const rHead = f.findOne(n => n.type === 'TEXT' && n.characters.trim() === 'RETAIL');
  const retail = await figma.getNodeByIdAsync('4095:6144');
  if (spec && rHead && retail) { rHead.y = spec.y + spec.height + 30; retail.y = rHead.y + rHead.height + 10; }
  const over = f.findAll(n => n.parent === f && n.visible && n.y + n.height > f.height - 20 && n.type !== 'VECTOR').map(n => n.name);
  console.log('M&P LEX screen 2 type', JSON.stringify({ counts, over, errors: report.errors }));
  figma.closePlugin(`LEX screen 2: ${counts.title} names · ${counts.price} prices · ${counts.sub} subtitles` + (over.length ? ` — check bottom edge: ${over.join(', ')}` : '') + (report.errors.length ? ` — ${report.errors.length} error(s)` : ''));
}

// LEX register + print: even text sizes, on COPIES of the three frames.
// Only font sizes change: nothing is rescaled, detached or linked. The sando
// items are already even (one scale per menu) and are left alone; this evens
// out everything else (coffee & tea, drinks, sides, pastries, headings) to one
// size per role. The copies go 2500px below the originals, named "– TYPE CHECK",
// so the real menus are untouched until the copies are approved.
const LEX_EVEN = {
  '4198:375': { header: 40, minHeader: 38, sizes: { 'BentonSans Cond Bold': 24.6, 'BentonSans Bold': 19.68, 'BentonSans Cond Medium': 19.68,
                'BentonSans Cond Regular': 15.6, 'BentonSans Comp Bold': 15.6, 'BentonSans Comp Medium': 24.6 }, colHead: 19.68 },
  '1893:333': { header: 36, minHeader: 28, sizes: { 'BentonSans Cond Bold': 17, 'BentonSans Bold': 14, 'BentonSans Cond Medium': 14,
                'BentonSans Cond Regular': 9.73, 'BentonSans Comp Bold': 9.73, 'BentonSans Comp Medium': 17 }, colHead: 14 },
};
LEX_EVEN['1893:448'] = LEX_EVEN['1893:333'];
function inInstance(n, stop) { for (let p = n.parent; p && p !== stop; p = p.parent) if (p.type === 'INSTANCE') return p; return null; }
async function lexEvenType() {
  try { await figma.saveVersionHistoryAsync('Before LEX even text sizes (copies)'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const counts = { changed: 0, same: 0, skipped: [] };
  const over = [];
  for (const [id, cfg] of Object.entries(LEX_EVEN)) {
    const orig = await figma.getNodeByIdAsync(id);
    if (!orig) { report.errors.push('missing ' + id); continue; }
    const f = orig.clone();
    orig.parent.appendChild(f);
    f.x = orig.x; f.y = orig.y + 2500; f.name = orig.name + ' – TYPE CHECK';
    // Text inside items is collected from each item as well, so none is missed.
    const seen = new Set(), texts = [];
    for (const t of [...f.findAll(n => n.type === 'TEXT'), ...f.findAll(n => n.type === 'INSTANCE').flatMap(i => i.findAll(n => n.type === 'TEXT'))])
      if (t.visible && !seen.has(t.id)) { seen.add(t.id); texts.push(t); }
    const masterName = new Map();
    for (const t of texts) {
      const chars = t.characters.trim();
      const inst = inInstance(t, f);
      // The plugin runs with dynamic page access, where only the async lookup is allowed.
      let master = '';
      if (inst) { if (!masterName.has(inst.id)) { const m = await inst.getMainComponentAsync(); masterName.set(inst.id, m ? m.name : ''); } master = masterName.get(inst.id); }
      if (inst && !/^(DRINK|SIDE|PASTRY)/.test(master)) continue;       // sando items: already even
      if (/^\*?Eggs can/.test(chars) || /proud to be/i.test(chars)) continue;
      const fs = t.fontSize;
      if (fs === figma.mixed) { counts.skipped.push(`${f.name.slice(0, 12)} "${chars.slice(0, 18)}" (mixed sizes)`); continue; }
      // Mixed fonts with one size ("COFFEE & TEA", the specialty coffee list): size only.
      const fam = t.fontName === figma.mixed ? 'BentonSans Cond Medium' : t.fontName.family;
      let target = null;
      if (!inst && fs >= cfg.minHeader && chars === chars.toUpperCase() && /[A-Z]/.test(chars)) {
        if (chars === 'SANDOS' && id === '4198:375') continue;            // the big register SANDOS stays
        target = cfg.header;
      } else if (/^(MD|LG)$/.test(chars)) target = cfg.colHead;
      else if (fam === 'BentonSans Cond Bold' && fs < cfg.sizes[fam] * 0.7) { counts.skipped.push(`${f.name.slice(0, 12)} "${chars.slice(0, 18)}" ${fs}`); continue; }
      else target = cfg.sizes[fam] || null;
      if (!target) { counts.skipped.push(`${f.name.slice(0, 12)} "${chars.slice(0, 18)}" ${fam} ${fs}`); continue; }
      if (Math.abs(fs - target) < 0.05) { counts.same++; continue; }
      try { await loadFonts(t); t.fontSize = target; counts.changed++; }
      catch (e) { report.errors.push(`"${chars.slice(0, 18)}": ${e.message}`); }
    }
    // re-fit text boxes and let items hug their text again
    for (const t of f.findAll(n => n.type === 'TEXT')) { try { await loadFonts(t); const ar = t.textAutoResize; t.textAutoResize = 'NONE'; t.textAutoResize = ar; } catch (e) {} }
    for (const i of f.findAll(n => n.type === 'INSTANCE' && n.layoutMode && n.layoutMode !== 'NONE')) { try { i.layoutSizingVertical = 'HUG'; } catch (e) {} }
    const fb = f.absoluteBoundingBox;
    for (const n of f.findAll(n => n.visible && (n.type === 'TEXT' || n.type === 'INSTANCE') && !inInstance(n, f))) {
      const b = n.absoluteBoundingBox;
      if (b && b.y + b.height > fb.y + fb.height - 9) over.push(`${f.name.slice(0, 14)}: ${n.name.slice(0, 22)}`);
    }
  }
  console.log('M&P LEX even type', JSON.stringify({ counts, over, errors: report.errors }, null, 2));
  figma.closePlugin(`Copies made below the originals: ${counts.changed} text sizes evened (${counts.same} already right)`
    + (over.length ? ` — check bottom edge: ${over.join(', ')}` : '')
    + (counts.skipped.length ? ` — ${counts.skipped.length} left as is (console)` : '')
    + (report.errors.length ? ` — ${report.errors.length} error(s), see console` : ''));
}

// FHB print menu (back): the catering panel's text. The panel, QR tile and QR
// code were placed by hand-run script; this only ADDS text layers inside the
// "Catering QR panel" group. Copy matches the website's catering hero.
async function fhbCateringText() {
  const page = figma.root.children.find(p => p.name === 'FHB');
  await figma.setCurrentPageAsync(page);   // new text is created on the current page
  const back = page.findOne(n => n.type === 'FRAME' && n.name === 'FHB PRINT MENU_BACK');
  const grp = back && back.findOne(n => n.name === 'Catering QR panel');
  if (!grp) return figma.closePlugin('Catering QR panel not found on FHB PRINT MENU_BACK');
  if (grp.findOne(n => n.type === 'TEXT')) return figma.closePlugin('The catering panel already has text: nothing added');
  const MINT = { r: 195 / 255, g: 229 / 255, b: 221 / 255 }, MUSTARD = { r: 227 / 255, g: 178 / 255, b: 58 / 255 };
  const fonts = { head: { family: 'BentonSans ExtraComp Black', style: 'Regular' }, label: { family: 'BentonSans Cond Bold', style: 'Regular' }, body: { family: 'BentonSans Cond Regular', style: 'Regular' } };
  for (const f of Object.values(fonts)) await figma.loadFontAsync(f);
  const X = grp.x + 34, W = 318, tile = grp.findOne(n => n.name === 'QR tile');
  function text(chars, font, size, color, x, y, w, align) {
    const t = figma.createText(); t.fontName = font; t.fontSize = size; t.characters = chars;
    t.fills = [{ type: 'SOLID', color }];
    if (w) { t.textAutoResize = 'HEIGHT'; t.resize(w, t.height); } else t.textAutoResize = 'WIDTH_AND_HEIGHT';
    if (align) t.textAlignHorizontal = align;
    t.x = x; t.y = y; grp.appendChild(t); return t;
  }
  let y = grp.y + 34;
  const label = text('CATERING', fonts.label, 11, MUSTARD, X, y); label.letterSpacing = { unit: 'PERCENT', value: 4 }; label.name = 'Label';
  y += label.height + 8;
  const head = text("BRING THE CREW.\nWE'LL BRING THE FOOD.", fonts.head, 36, MINT, X, y, W);
  head.lineHeight = { unit: 'PERCENT', value: 92 }; head.name = 'Headline';
  head.setRangeFills(16, head.characters.length, [{ type: 'SOLID', color: MUSTARD }]);   // second line in mustard, as on the site
  y += head.height + 12;
  const lead = text('Breakfast & Lunch for a crowd, picked up or delivered. Order at least 48 hours ahead.', fonts.body, 12, MINT, X, y, 290);
  lead.lineHeight = { unit: 'PERCENT', value: 130 }; lead.name = 'Lead';
  // under the QR tile
  const tx = grp.x + tile.x, ty = grp.y + tile.y + tile.height + 12, tw = tile.width;
  const scan = text('SCAN TO START YOUR ORDER', fonts.label, 10, MINT, tx - 10, ty, tw + 20, 'CENTER'); scan.name = 'Scan';
  const url = text('mikeandpattys.com/catering', fonts.body, 10, MINT, tx - 10, ty + scan.height + 2, tw + 20, 'CENTER'); url.name = 'URL';
  url.opacity = 0.8;
  const bottom = Math.max(lead.y + lead.height, url.y + url.height);
  const over = bottom > grp.y + grp.height - 16;
  figma.closePlugin('Catering panel text added' + (over ? ' — text runs close to the panel bottom, check spacing' : ''));
}

// Modifier-line copy, document-wide (2026-12-04).
//
// Two rules, both decided with Seena:
//   "add EVEN MORE bacon"  ->  "add bacon"      (the shouty version is gone)
//   "add egg"              ->  "add egg*"       (asterisk ties to the footnote)
//
// This CANNOT be done through the Figma MCP: Benton will not load there
// ("BentonSans Comp Bold Regular could not be loaded"), and a failed run rolls
// the whole transaction back. Hence a plugin command.
//
// It edits by CHARACTER RANGE -- deleteCharacters / insertCharacters -- not by
// reassigning .characters. Reassigning collapses a mixed-style line to the
// style of its first character, and these lines carry per-range colour on the
// bullets and prices. Ranges preserve it.
//
// Text inside an INSTANCE is skipped: those lines come from the masters this
// pass is editing, so touching them would create a local override that then
// stops tracking the master.
async function modifierCopy() {
  const BACON = /(add\s+)(even\s+more\s+)(bacon)/gi;   // delete group 2
  // Only a modifier LINE, i.e. "add egg" that is followed by its price, a
  // bullet, or the end of the line. This deliberately does not fire on prose
  // like "add egg to any sandwich", which would read as "add egg* to any
  // sandwich" -- the asterisk has to sit against the price.
  const EGG = /add\s+egg(?![\w*])(?=\s*(?:[0-9]|\u2022|$))/gi;
  const touched = [];
  const errors = [];

  for (const page of figma.root.children) {
    await page.loadAsync();
    for (const t of page.findAllWithCriteria({ types: ['TEXT'] })) {
      if (inInstance(t, page)) continue;
      const before = t.characters;
      if (!BACON.test(before) && !EGG.test(before)) { BACON.lastIndex = EGG.lastIndex = 0; continue; }
      BACON.lastIndex = EGG.lastIndex = 0;

      // Collect edits first, then apply them from the END of the string
      // backwards so earlier indices stay valid.
      const edits = [];
      let m;
      while ((m = BACON.exec(before)) !== null) {
        const start = m.index + m[1].length;
        edits.push({ at: start, del: m[2].length });
      }
      while ((m = EGG.exec(before)) !== null) {
        edits.push({ at: m.index + m[0].length, ins: '*' });
      }
      edits.sort((a, b) => b.at - a.at);

      try {
        await loadFonts(t);
        for (const e of edits) {
          if (e.del) t.deleteCharacters(e.at, e.at + e.del);
          else t.insertCharacters(e.at, e.ins, 'BEFORE');
        }
        touched.push(`${t.id} [${page.name}] ${before.trim()} -> ${t.characters.trim()}`);
      } catch (err) {
        errors.push(`${t.id} [${page.name}]: ${err.message}`);
      }
    }
  }

  console.log(`modifierCopy: ${touched.length} line(s) changed`);
  touched.forEach(l => console.log('  ' + l));
  if (errors.length) { console.log('errors:'); errors.forEach(l => console.log('  ' + l)); }
  figma.closePlugin(`${touched.length} modifier line(s) updated`
    + (errors.length ? ` -- ${errors.length} failed, see console` : '')
    + '. Instances inherit from their masters; run 5 (reflow) if a line now wraps differently.');
}

// LEX print menu, BACK: the drinks baselines (2026-12-05).
//
// Measured, not guessed. The COFFEE & TEA block at the top of that menu is a
// clean grid -- prices 14.76px at lineHeight 135% (box 20 tall), names 18.45px
// at AUTO (box 19), price top sitting 0.5px above the name top. The DRINKS
// block below it drifted off that grid:
//
//   prices        lineHeight 153.7% instead of 135%  -> box 23 tall, not 20
//   descriptions  two sizes for one role, 10.83 and 11.07
//
// A 23-tall price box next to a 19-tall name is why the figures look like they
// sit low, and it is what pushes "3.5" down into "Lemon, Orange, Blood Orange".
// This restores the grid the top of the same menu already uses.
//
// Benton cannot be loaded through the Figma MCP, so this cannot be done there:
// it has to run here.
const LEX_BACK = '1893:448';
const PRICE_SIZE = 14.76, NAME_SIZE = 18.45;
const PRICE_LH = 135, DESC_SIZE = 10.83, DESC_LH = 127.18;

async function lexDrinksBaseline() {
  try { await figma.saveVersionHistoryAsync('Before LEX drinks baseline'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const frame = await figma.getNodeByIdAsync(LEX_BACK);
  if (!frame) return figma.closePlugin('LEX PRINT MENU - BACK not found');
  await frame.parent.loadAsync();
  await figma.setCurrentPageAsync(frame.parent);

  const near = (a, b, t) => typeof a === 'number' && Math.abs(a - b) < t;
  const texts = frame.findAllWithCriteria({ types: ['TEXT'] }).filter(t => t.characters.trim());
  const prices = texts.filter(t => near(t.fontSize, PRICE_SIZE, 0.6));
  const names  = texts.filter(t => near(t.fontSize, NAME_SIZE, 0.6));
  const descs  = texts.filter(t => typeof t.fontSize === 'number' && t.fontSize > 10.6 && t.fontSize < 11.3);
  let lh = 0, sz = 0, moved = 0;

  for (const t of prices) {
    try { await loadFonts(t); t.lineHeight = { unit: 'PERCENT', value: PRICE_LH }; lh++; }
    catch (e) { report.errors.push(`price ${t.id}: ${e.message}`); }
  }
  for (const t of descs) {
    try {
      await loadFonts(t);
      if (t.fontSize !== DESC_SIZE) t.fontSize = DESC_SIZE;
      t.lineHeight = { unit: 'PERCENT', value: DESC_LH };
      sz++;
    } catch (e) { report.errors.push(`desc ${t.id}: ${e.message}`); }
  }

  // Line each price up with the item it belongs to. A name can carry two
  // prices (12 oz / 16 oz), so every price in the row gets the same top.
  const box = n => n.absoluteBoundingBox;
  for (const pr of prices) {
    const pb = box(pr); if (!pb) continue;
    let best = null, bestX = -Infinity;
    for (const nm of names) {
      const nb = box(nm); if (!nb) continue;
      const ov = Math.min(pb.y + pb.height, nb.y + nb.height) - Math.max(pb.y, nb.y);
      if (ov < Math.min(pb.height, nb.height) * 0.5) continue;   // not the same row
      if (nb.x >= pb.x || pb.x - nb.x > 300) continue;           // must be the name to its LEFT, same column
      if (nb.x > bestX) { bestX = nb.x; best = nm; }
    }
    if (!best) continue;
    const nb = box(best), delta = (nb.y - 0.5) - pb.y;           // the grid the top block uses
    if (Math.abs(delta) > 0.05) { pr.y += delta; moved++; }
  }

  console.log('LEX drinks baseline', JSON.stringify({ prices: prices.length, names: names.length, descs: descs.length, lh, sz, moved, errors: report.errors }, null, 2));
  figma.closePlugin(`LEX back: ${lh} price line-heights, ${sz} descriptions, ${moved} price(s) re-aligned`
    + (report.errors.length ? ` -- ${report.errors.length} error(s), see console` : '')
    + '. Run 5 (reflow) after this if anything still looks tight.');
}

// Egg advisory: swap the old sentence for the corrected wording, keeping each
// text layer's own font and size. Skips ARCHIVE and the catering pages.
async function eggFix() {
  try { await figma.saveVersionHistoryAsync('Before egg advisory fix'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const FIXES = [
    ['Eggs can be cooked to order. Consuming raw or undercooked eggs may increase your risk in foodborne illness.',
     'Eggs can be cooked to order and may be served raw or undercooked. Consuming raw or undercooked eggs may increase your risk of foodborne illness.'],
    ['ptlease inform', 'please inform'],
    ['Eggs can be cooked to order. Consuming raw or undercooked eggs  may increase your risk in foodborne illness.',
     'Eggs can be cooked to order and may be served raw or undercooked. Consuming raw or undercooked eggs may increase your risk of foodborne illness.'],
  ];
  let n = 0;
  for (const page of figma.root.children) {
    if (SKIP_PAGES.test(page.name)) continue;
    await page.loadAsync();
    for (const t of page.findAllWithCriteria({ types: ['TEXT'] })) {
      if (!FIXES.some(([from]) => t.characters.includes(from))) continue;
      try {
        await loadFonts(t);
        for (const [from, to] of FIXES) {
          let i;
          while ((i = t.characters.indexOf(from)) >= 0) {
            t.insertCharacters(i + from.length, to, 'BEFORE');
            t.deleteCharacters(i, i + from.length);
          }
        }
        n++;
      } catch (e) { report.errors.push(t.id + ': ' + e.message); }
    }
  }
  if (report.errors.length) console.log('egg fix errors', JSON.stringify(report.errors));
  figma.closePlugin(`Egg advisory updated in ${n} text layer(s)` + (report.errors.length ? ` — ${report.errors.length} error(s), see console` : ''));
}

// Loaded Hash Brown: one wording everywhere. Fixes the master's add-on
// spacing, then puts every instance's description and add-on line back to the
// master's copy (FHB had its own "Topped with..." text and a forced line
// break). Keeps each layer's font and size, then reflows.
async function loadedHashBrown() {
  try { await figma.saveVersionHistoryAsync('Before Loaded Hash Brown copy'); } catch (e) { report.errors.push('version save: ' + e.message); }
  // Non-breaking spaces inside each add-on so a line never wraps mid-item
  // (e.g. "add" / "extra hash brown 3"); normal spaces around the bullets.
  const NBSP = String.fromCharCode(0xA0);
  const ADD_RE = /^add[ \xA0]/;
  const ADDONS = ['add bacon 3', 'add avocado 2.5', 'add egg* 2', 'add extra hash brown 3']
    .map(s => s.replace(/ /g, NBSP)).join('  •  ');
  const comp = await figma.getNodeByIdAsync('3854:662');
  if (!comp) return figma.closePlugin('SIDE / Loaded Hash Brown master not found');
  const replaceAll = async (t, to) => {
    if (!t || t.characters === to) return false;
    await loadFonts(t);
    const len = t.characters.length;
    t.insertCharacters(len, to, 'BEFORE');   // new text takes the style of the old last character
    t.deleteCharacters(0, len);
    return true;
  };
  const masterTexts = comp.findAll(n => n.type === 'TEXT');
  const mAdd = masterTexts.find(t => ADD_RE.test(t.characters));
  const mDesc = masterTexts.find(t => /cheddar/i.test(t.characters));
  let n = 0;
  try { if (await replaceAll(mAdd, ADDONS)) n++; } catch (e) { report.errors.push('master: ' + e.message); }
  for (const inst of await comp.getInstancesAsync()) {
    let top = inst; while (top.parent && top.parent.type !== 'PAGE') top = top.parent;
    if (top.parent && SKIP_PAGES.test(top.parent.name)) continue;
    for (const t of inst.findAll(x => x.type === 'TEXT')) {
      try {
        if (ADD_RE.test(t.characters.trim())) { if (await replaceAll(t, ADDONS)) n++; }
        else if (/cheddar/i.test(t.characters) && mDesc) { if (await replaceAll(t, mDesc.characters)) n++; }
      } catch (e) { report.errors.push(`${top.name} ${t.id}: ${e.message}`); }
    }
  }
  console.log('Loaded Hash Brown', JSON.stringify({ updated: n, errors: report.errors }));
  await reflowText();
}

// Audit 2026-12-09: prices and wording checked against Square. Text only:
// rows were already added/removed from the MCP. Every edit keeps the
// layer's own font and size (insert before, then delete the old text).
async function auditFixes() {
  try { await figma.saveVersionHistoryAsync('Before audit fixes 2026-12-09'); } catch (e) { report.errors.push('version save: ' + e.message); }
  const swap = async (t, from, to) => {
    let i, hit = false;
    while ((i = t.characters.indexOf(from)) >= 0) {
      await loadFonts(t);
      t.insertCharacters(i + from.length, to, 'BEFORE');
      t.deleteCharacters(i, i + from.length);
      hit = true;
    }
    return hit;
  };
  const setAll = async (id, to) => {
    const t = await figma.getNodeByIdAsync(id);
    if (!t) { report.errors.push('missing ' + id); return 0; }
    if (t.characters === to) return 0;
    await loadFonts(t);
    const len = t.characters.length;
    t.insertCharacters(len, to, 'BEFORE');
    t.deleteCharacters(0, len);
    return 1;
  };
  let n = 0;
  // 1. Everywhere: Vegan Classic is 10.5 in Square; one spelling of Coca-Cola;
  //    Maple Cream Cold Brew (Square's name) on every surface.
  const GLOBAL = [['Vegan version: 10 total', 'Vegan version: 10.5 total'], ['Coca Cola', 'Coca-Cola'], ['Maple Cold Brew', 'Maple Cream Cold Brew']];
  for (const page of figma.root.children) {
    if (SKIP_PAGES.test(page.name)) continue;
    await page.loadAsync();
    for (const t of page.findAllWithCriteria({ types: ['TEXT'] })) {
      if (!GLOBAL.some(([f]) => t.characters.includes(f))) continue;
      try { for (const [f, to] of GLOBAL) if (await swap(t, f, to)) n++; } catch (e) { report.errors.push(t.id + ': ' + e.message); }
    }
  }
  // 2. Print menu drink subtitles (JMP, BAY, BOW) and FHB tea rows.
  const SET = [
    ['I4502:1348;4278:2735', 'Coca-Cola, Diet Coke, Sprite'],          // JMP soda
    ['I4502:1787;4278:2735', 'Coca-Cola, Diet Coke'],                  // BAY soda
    ['I4502:1789;4278:2808', 'Orange, Strawberry Apple, Grape Apple'], // BAY juice
    ['I4502:2733;4278:2735', 'Coca-Cola, Diet Coke, Sprite'],          // BOW soda
    ['I4502:2734;4278:2767', 'Lemon, Orange, Blood Orange'],           // BOW San Pellegrino
    ['I4502:2735;4278:2808', 'Orange, Strawberry Apple, Grape Apple'], // BOW juice
    ['I4239:10615;3851:7135', '3.5'],                                  // FHB print hot tea
    ['3795:5190', '3.5'],                                              // FHB screen tea
    ['I4515:478;3851:7134', 'Patty Mint Tea Latte'], ['I4515:478;3851:7135', '5.5'],  // FHB print, new row
    ['I4515:481;3851:7134', 'Iced Chai Latte'], ['I4515:481;3851:7135', '4.5'],       // FHB print, new row
    ['4239:11203', '7-Grain Half Loaf'],                               // FHB print back
    ['3795:5130', '7-Grain Half Loaf'],                                // FHB screen
    ['2919:2155', 'Patz Turkey'], ['2919:2198', 'BLT'],               // Logan: no egg, no asterisk
    ['I4198:547;853:5928', 'Vital Farms scrambled eggs, sharp cheddar, hash brown, avocado, pico de gallo, salsas and crema in a supersized flour tortilla'], // LEX register
  ];
  for (const [id, to] of SET) { try { n += await setAll(id, to); } catch (e) { report.errors.push(id + ': ' + e.message); } }
  // 3. Logan typos.
  const LOGAN = [['Monteray & gruyere', 'Monterey & Gruyère'], ['Honey Mustard dressings', 'Honey Mustard dressing'], ['Flourhouse english muffin', 'Flourhouse English muffin']];
  const logan = await figma.getNodeByIdAsync('2895:4022');
  if (logan) for (const t of logan.findAll(x => x.type === 'TEXT')) {
    try { for (const [f, to] of LOGAN) if (await swap(t, f, to)) n++; } catch (e) { report.errors.push(t.id + ': ' + e.message); }
  }
  // 4. LEX bottled water is 3 in Square (print back, screen 2, register).
  for (const id of ['1893:448', '4097:6657', '4198:375']) {
    const f = await figma.getNodeByIdAsync(id); if (!f) continue;
    for (const inst of f.findAll(x => x.type === 'INSTANCE' && /Bottled Water/.test(x.name))) {
      const p = inst.findOne(x => x.type === 'TEXT' && x.characters.trim() === '2.5');
      if (p) { try { n += await setAll(p.id, '3'); } catch (e) { report.errors.push(p.id + ': ' + e.message); } }
    }
  }
  console.log('Audit fixes', JSON.stringify({ updated: n, errors: report.errors }));
  await reflowText();
}

const command = figma.command || 'apply';
const commands = { apply: run, textFixes, fixPrint, finishPrint, reflow: reflowText, drinksSides, bowLex, badgeTidy, copyAudit, avocadoPrice, aframeFlow, fhbTidy, lexTidy, lexScreen2Type, lexEvenType, fhbCateringText, modifierCopy, lexDrinksBaseline, eggFix, loadedHashBrown, auditFixes };
(commands[command] || run)().catch(e => figma.closePlugin('Failed: ' + e.message));
