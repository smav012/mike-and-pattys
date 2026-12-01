/* Mike & Patty's — menu audit
 * ---------------------------------------------------------------------------
 * Reports, per frame: type sizes grouped by role, text-style linkage, items
 * present, and anything running past the trim or safe margin.
 *
 * WHY THIS EXISTS
 * The print menus are built from RESCALED instances, and a scaled instance
 * reports textStyleId as empty — so no text style can hold the sizes together.
 * The type system is therefore enforced by matching numbers, and numbers drift.
 * This script is the thing that catches the drift.
 *
 * HOW TO RUN
 *   in the plugin   ->  paste as a command in tools/figma-plugin/code.js, then
 *                       runAudit().then(r => console.log(JSON.stringify(r, null, 2)));
 *   through the MCP ->  append `return await runAudit();`
 * Read-only: it never writes to the file.
 *
 * Set TARGETS to the page and frame names you care about.
 */

const TARGETS = {
  page: 'M&P - JMP',
  // Missing frames are reported, not skipped silently — a deleted draft
  // should show up as a finding, not vanish from the report.
  frames: ['JMP PRINT MENU', 'JMP_11.2026 Draft 1', 'JMP_11.2026 Draft 2', 'JMP_11.2026 Draft 3']
};

// Print geometry. 630x810 = 8.5x11 + 9pt bleed each side; safe margin 0.25in.
const BLEED = 9;
const SAFE = 18;            // inside the trim
const PRINT_MAX_W = 900;    // 630x810 portrait, 810x630 landscape. Anything
                            // wider is a screen or A-frame: no bleed, no trim.
const SCREEN_TITLE_SAFE = 40; // screens get a title-safe check instead

function allNodes(root, type) {
  const out = [];
  (function walk(n) {
    if (!type || n.type === type) out.push(n);
    if (n.children) for (const c of n.children) walk(c);
  })(root);
  return out;
}

// Accessing findAllWithCriteria on a TEXT node THROWS rather than returning
// undefined, so never feature-detect it — gate on node.type instead.
function titleSize(node) {
  let best = null;
  for (const t of allNodes(node, 'TEXT')) {
    const fs = typeof t.fontSize === 'number' ? t.fontSize : null;
    if (fs && (!best || fs > best)) best = fs;
  }
  return best === null ? null : Math.round(best * 100) / 100;
}

function role(masterName) {
  if (/^BADGE|^Tag/i.test(masterName)) return 'badge';
  if (/^SIDE\s*\//i.test(masterName)) return 'side';
  if (/^DRINK\s*\//i.test(masterName)) return 'drink';
  if (/^PASTRY\s*\//i.test(masterName)) return 'pastry';
  if (/^LUNCH\s*\//i.test(masterName)) return 'lunch';
  if (/^SPECIALTY\s*\//i.test(masterName)) return 'specialty';
  if (/Logo|sticker|Vital|^Group|^Frame|^Rectangle|^Vector/i.test(masterName)) return 'art';
  return 'sando';
}

async function auditFrame(frame) {
  const fb = frame.absoluteBoundingBox;
  const isPrint = frame.width <= PRINT_MAX_W;
  const report = { frame: frame.name, id: frame.id,
                   size: Math.round(frame.width) + 'x' + Math.round(frame.height),
                   kind: isPrint ? 'print' : 'screen' };

  // --- type sizes by role -------------------------------------------------
  const sizesByRole = {}, items = {};
  for (const inst of allNodes(frame, 'INSTANCE')) {
    let mc; try { mc = await inst.getMainComponentAsync(); } catch (e) { continue; }
    if (!mc) continue;
    const r = role(mc.name);
    if (r === 'badge' || r === 'art') continue;
    const s = titleSize(inst);
    if (s === null) continue;
    sizesByRole[r] = sizesByRole[r] || {};
    sizesByRole[r][s] = (sizesByRole[r][s] || 0) + 1;
    (items[r] = items[r] || []).push(mc.name);
  }
  report.typeSizes = sizesByRole;
  report.drift = Object.keys(sizesByRole)
    .filter(r => Object.keys(sizesByRole[r]).length > 1)
    .map(r => r + ': ' + Object.keys(sizesByRole[r]).join(' / '));
  report.items = items;

  // --- text style linkage -------------------------------------------------
  const texts = allNodes(frame, 'TEXT');
  let linked = 0;
  for (const t of texts) if (t.textStyleId && t.textStyleId !== figma.mixed) linked++;
  report.textStyles = { total: texts.length, linked, unlinked: texts.length - linked };

  // --- overflow -----------------------------------------------------------
  // Compare PAINTED extents. A rect-vs-rect check misses ink that sits outside
  // its own box (absolutely positioned pseudo-content, hung stars, etc.).
  {
    // Print gets bleed + trim + safe margin. A screen has none of those, so it
    // gets a flat title-safe inset instead — otherwise every screen reports
    // phantom "past safe" hits against margins that do not exist.
    const m = isPrint ? BLEED + SAFE : SCREEN_TITLE_SAFE;
    const safeL = m, safeR = frame.width - m, safeT = m, safeB = frame.height - m;
    const past = [];
    for (const t of texts) {
      const b = t.absoluteBoundingBox; if (!b) continue;
      const x0 = b.x - fb.x, x1 = x0 + b.width, y0 = b.y - fb.y, y1 = y0 + b.height;
      const label = (t.characters || '').trim().slice(0, 28);
      if (x1 > frame.width || x0 < 0 || y1 > frame.height || y0 < 0) {
        past.push({ text: label, severity: isPrint ? 'PAST TRIM' : 'OFF FRAME' });
      } else if (x1 > safeR || x0 < safeL || y1 > safeB || y0 < safeT) {
        past.push({ text: label, severity: isPrint ? 'past safe margin' : 'past title-safe',
                    by: Math.round(Math.max(x1 - safeR, safeL - x0, y1 - safeB, safeT - y0)) });
      }
    }
    report.overflow = past;
  }
  return report;
}

async function runAudit() {
  const page = figma.root.children.find(p => p.name === TARGETS.page);
  if (!page) throw new Error('page not found: ' + TARGETS.page);
  await page.loadAsync();

  const results = [];
  for (const name of TARGETS.frames) {
    const f = page.children.find(n => n.name === name);
    if (!f) { results.push({ frame: name, missing: true }); continue; }
    results.push(await auditFrame(f));
  }

  // which sandos differ between the candidates
  const rosters = {};
  results.forEach(r => { if (r.items && r.items.sando) rosters[r.frame] = [...new Set(r.items.sando)].sort(); });
  const everywhere = Object.values(rosters).reduce((a, b) => a ? a.filter(x => b.includes(x)) : b, null) || [];
  const differences = {};
  for (const f of Object.keys(rosters)) {
    const only = rosters[f].filter(x => everywhere.indexOf(x) === -1);
    if (only.length) differences[f] = only;
  }
  return { results, sandoRosters: rosters, onEveryCandidate: everywhere, uniqueToEach: differences };
}

/* Run it:
 *   in the plugin   ->  runAudit().then(r => console.log(JSON.stringify(r, null, 2)));
 *   through the MCP ->  return await runAudit();
 */
