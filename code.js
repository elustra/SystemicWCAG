// ─────────────────────────────────────────────────────────────
//  Systemic WCAG — Figma Plugin Main Thread
//  © Elustra 2026 · Mithil Ramchandra Mogare
//  All Figma API operations run here (no DOM access)
// ─────────────────────────────────────────────────────────────

figma.showUI(__html__, {
  width: 560,
  height: 760,
  themeColors: false,
  title: 'Systemic WCAG'
});

// ── MESSAGE ROUTER ────────────────────────────────────────────
figma.ui.onmessage = async (msg) => {
  switch (msg.type) {
    case 'GENERATE_FRAMES':
      await generateDesignSystemFrames(msg.data);
      break;
    case 'NOTIFY':
      figma.notify(msg.message, { timeout: msg.timeout || 3000 });
      break;
    case 'CLOSE':
      figma.closePlugin();
      break;
  }
};

// ── COLOUR MATH ───────────────────────────────────────────────
function hexToFigma(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  const n = parseInt(h, 16);
  return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255 };
}
function solid(col)  { return [{ type: 'SOLID', color: hexToFigma(col) }]; }
function solidA(col, a) { return [{ type: 'SOLID', color: hexToFigma(col), opacity: a }]; }

function linearGrad(c1, c2, angle = 0) {
  const rad = (angle * Math.PI) / 180;
  return [{
    type: 'GRADIENT_LINEAR',
    gradientTransform: [
      [Math.cos(rad), -Math.sin(rad), 0.5 - 0.5 * Math.cos(rad) + 0.5 * Math.sin(rad)],
      [Math.sin(rad),  Math.cos(rad), 0.5 - 0.5 * Math.sin(rad) - 0.5 * Math.cos(rad)]
    ],
    gradientStops: [
      { position: 0, color: { ...hexToFigma(c1), a: 1 } },
      { position: 1, color: { ...hexToFigma(c2), a: 1 } }
    ]
  }];
}

function luminance(h) {
  const { r, g, b } = hexToFigma(h);
  const ch = c => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
function contrastRatio(fg, bg) {
  const l1 = luminance(fg), l2 = luminance(bg);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return ((hi + 0.05) / (lo + 0.05));
}
function contrastStr(fg, bg) { return contrastRatio(fg, bg).toFixed(1) + ':1'; }
function wcagLevel(r) {
  if (r >= 7)   return { level: 'AAA', pass: true,  color: '#059669' };
  if (r >= 4.5) return { level: 'AA',  pass: true,  color: '#2563EB' };
  if (r >= 3)   return { level: 'AA+', pass: true,  color: '#7C3AED' };
  return           { level: 'FAIL', pass: false, color: '#DC2626' };
}

// ── FONT LOADER ───────────────────────────────────────────────
async function loadFonts() {
  const pairs = [
    { family: 'Inter', style: 'Regular'  },
    { family: 'Inter', style: 'Medium'   },
    { family: 'Inter', style: 'Bold'     },
  ];
  for (const f of pairs) {
    try { await figma.loadFontAsync(f); } catch (_) {}
  }
}

// ── PRIMITIVES ────────────────────────────────────────────────
function fr(parent, name, x, y, w, h, fill) {
  const f = figma.createFrame();
  f.name = name; f.x = x; f.y = y;
  f.resize(w, h);
  f.fills = typeof fill === 'string' ? solid(fill) : fill;
  parent.appendChild(f);
  return f;
}

function rect(parent, x, y, w, h, fill, radius = 0) {
  const r = figma.createRectangle();
  r.x = x; r.y = y; r.resize(w, h);
  r.fills = typeof fill === 'string' ? solid(fill) : fill;
  if (radius) r.cornerRadius = radius;
  parent.appendChild(r);
  return r;
}

function txt(parent, str, x, y, size, style, col, opts = {}) {
  const t = figma.createText();
  t.fontName = { family: opts.family || 'Inter', style };
  t.characters = String(str);
  t.fontSize = size;
  t.fills = solid(col);
  t.x = x; t.y = y;
  if (opts.w)  { t.textAutoResize = 'HEIGHT'; t.resize(opts.w, 20); }
  if (opts.ls) t.letterSpacing = { value: opts.ls, unit: 'PIXELS' };
  if (opts.align) t.textAlignHorizontal = opts.align;
  if (opts.lh) t.lineHeight = { value: opts.lh, unit: 'PIXELS' };
  parent.appendChild(t);
  return t;
}

function divLine(parent, x, y, w, col, weight = 1) {
  const l = figma.createLine();
  l.x = x; l.y = y; l.resize(w, 0);
  l.strokes = solid(col); l.strokeWeight = weight;
  parent.appendChild(l);
  return l;
}

// ── HEADER BAR (gradient blue) ────────────────────────────────
function headerBar(parent, frameW, label, num) {
  // Gradient background bar
  const bar = rect(parent, 0, 0, frameW, 72, linearGrad('#1E40AF', '#38BDF8', 135));
  // Frame number
  txt(parent, num, 48, 24, 11, 'Bold', '#BAE6FD', { ls: 2 });
  // Title
  txt(parent, label, 48, 40, 11, 'Bold', '#FFFFFF', { ls: 3 });
}

// ── SECTION LABEL ─────────────────────────────────────────────
function secLabel(parent, label, x, y) {
  rect(parent, x, y, 3, 20, '#38BDF8');
  txt(parent, label, x + 14, y + 2, 10, 'Bold', '#1E3A5F', { ls: 2.5 });
}

// ═══════════════════════════════════════════════════════════════
//  MAIN GENERATOR
// ═══════════════════════════════════════════════════════════════
async function generateDesignSystemFrames(data) {
  try {
    figma.notify('⚙️  Loading fonts…', { timeout: 2000 });
    await loadFonts();

    const { ds, url } = data;
    const page = figma.currentPage;
    const FW = 1440; // frame width
    const frames = [];

    // ─── 01 · COVER ────────────────────────────────────────────
    const cov = fr(page, '01 · Cover', 0, 0, FW, 900, linearGrad('#0F172A', '#1E3A8A', 145));

    // Decorative circle mesh
    const c1 = figma.createEllipse();
    c1.resize(700, 700); c1.x = 900; c1.y = -100;
    c1.fills = solidA('#38BDF8', 0.06); cov.appendChild(c1);
    const c2 = figma.createEllipse();
    c2.resize(400, 400); c2.x = -100; c2.y = 600;
    c2.fills = solidA('#60A5FA', 0.07); cov.appendChild(c2);

    // Logo area
    rect(cov, 48, 48, 52, 52, linearGrad('#38BDF8', '#2563EB', 135), 10);
    txt(cov, 'SW', 64, 60, 18, 'Bold', '#FFFFFF');

    txt(cov, 'SYSTEMIC WCAG', 48, 200, 72, 'Bold', '#FFFFFF', { ls: -1 });
    txt(cov, 'Design System Extractor', 48, 290, 24, 'Regular', '#93C5FD');
    divLine(cov, 48, 334, 320, '#38BDF8', 2);

    txt(cov, url || 'elustra.design', 48, 352, 14, 'Regular', '#93C5FD');
    txt(cov, new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }),
      48, 376, 12, 'Regular', '#60A5FA');

    // Stats strip
    const stats = [
      { n: ds.colors.all.length, l: 'Colours' },
      { n: ds.typography.length, l: 'Type Styles' },
      { n: ds.spacing.length,    l: 'Spacing Tokens' },
      { n: ds.techStack.length,  l: 'Technologies' },
    ];
    stats.forEach((s, i) => {
      rect(cov, 48 + i * 340, 500, 300, 100, solidA('#38BDF8', 0.1), 12);
      txt(cov, String(s.n), 72 + i * 340, 520, 36, 'Bold', '#FFFFFF');
      txt(cov, s.l, 72 + i * 340, 566, 12, 'Regular', '#93C5FD', { ls: 1 });
    });

    // Footer
    rect(cov, 0, 840, FW, 60, solidA('#000000', 0.4));
    txt(cov, '© Elustra 2026', 48, 858, 11, 'Regular', '#64748B');
    txt(cov, 'Mithil Ramchandra Mogare', 1200, 858, 11, 'Regular', '#64748B');
    txt(cov, 'Free Forever · Zero API · No Limits', FW / 2 - 140, 858, 11, 'Regular', '#60A5FA');

    frames.push(cov);

    // ─── 02 · COLOUR SYSTEM + ACCESSIBILITY REPORT ─────────────
    const numColorRows = Math.ceil(Math.min(ds.colors.all.length, 60) / 10);
    const numPairs = Math.min(ds.colors.brand.length + 6, 16);
    const colorH = 100 + 260 + numColorRows * 120 + 60 + numPairs * 72 + 200;
    const colFr = fr(page, '02 · Colour System', FW + 80, 0, FW, colorH, '#F8FAFF');
    headerBar(colFr, FW, 'COLOUR SYSTEM', '02');

    let cy = 100;

    // Brand colours
    secLabel(colFr, 'BRAND PALETTE', 48, cy); cy += 36;
    ds.colors.brand.slice(0, 8).forEach((c, i) => {
      const sx = 48 + i * 172;
      rect(colFr, sx, cy, 148, 96, c.hex, 10);
      txt(colFr, c.hex.toUpperCase(), sx, cy + 104, 9, 'Regular', '#374151');
    });
    cy += 160;

    // Full palette
    secLabel(colFr, 'FULL PALETTE  (' + ds.colors.all.length + ' colours)', 48, cy); cy += 36;
    ds.colors.all.slice(0, 60).forEach((c, i) => {
      const col = i % 10, row = Math.floor(i / 10);
      rect(colFr, 48 + col * 140, cy + row * 116, 124, 80, c.hex, 8);
      txt(colFr, c.hex.toUpperCase(), 48 + col * 140, cy + row * 116 + 86, 8, 'Regular', '#6B7280');
    });
    cy += numColorRows * 116 + 60;

    // ── ACCESSIBILITY REPORT ─────────────────────────────────
    secLabel(colFr, 'ACCESSIBILITY REPORT  ·  WCAG 2.1 CONTRAST ANALYSIS', 48, cy); cy += 36;

    // Column headers
    txt(colFr, 'FOREGROUND',  48,  cy, 9, 'Bold', '#9CA3AF', { ls: 1 });
    txt(colFr, 'BACKGROUND', 220,  cy, 9, 'Bold', '#9CA3AF', { ls: 1 });
    txt(colFr, 'RATIO',      400,  cy, 9, 'Bold', '#9CA3AF', { ls: 1 });
    txt(colFr, 'NORMAL TEXT',480,  cy, 9, 'Bold', '#9CA3AF', { ls: 1 });
    txt(colFr, 'LARGE TEXT', 600,  cy, 9, 'Bold', '#9CA3AF', { ls: 1 });
    txt(colFr, 'UI COMPS',   700,  cy, 9, 'Bold', '#9CA3AF', { ls: 1 });
    txt(colFr, 'PREVIEW',    800,  cy, 9, 'Bold', '#9CA3AF', { ls: 1 });
    cy += 24;
    divLine(colFr, 48, cy, FW - 96, '#E5E7EB');
    cy += 12;

    // Build pairs: brand vs white + brand vs black + brand vs each other
    const reportPairs = [];
    const whites = ['#FFFFFF', '#F8FAFF'];
    const darks  = ['#0F172A', '#1E293B'];
    ds.colors.brand.slice(0, 6).forEach(c => {
      whites.forEach(bg => reportPairs.push({ fg: c.hex, bg }));
      darks.forEach(bg  => reportPairs.push({ fg: bg,   bg: c.hex }));
    });
    // add some standard pairs
    reportPairs.push({ fg: '#0F172A', bg: '#FFFFFF' });
    reportPairs.push({ fg: '#1E3A8A', bg: '#FFFFFF' });
    reportPairs.push({ fg: '#38BDF8', bg: '#0F172A' });
    reportPairs.push({ fg: '#FFFFFF', bg: '#1E3A8A' });

    const dedupedPairs = reportPairs.slice(0, 24);

    for (const p of dedupedPairs) {
      const ratio = contrastRatio(p.fg, p.bg);
      const ratioStr = ratio.toFixed(1) + ':1';
      const normal  = wcagLevel(ratio);
      const large   = wcagLevel(ratio >= 3 ? ratio : 0);  // AA large = 3:1
      const ui      = wcagLevel(ratio >= 3 ? ratio : 0);  // UI comps = 3:1

      const rowBg = dedupedPairs.indexOf(p) % 2 === 0 ? '#F8FAFF' : '#FFFFFF';
      rect(colFr, 48, cy, FW - 96, 56, rowBg, 6);

      // FG swatch + hex
      rect(colFr, 56, cy + 12, 28, 28, p.fg, 4);
      rect(colFr, 56, cy + 12, 28, 28, solid('#00000010'), 4); // border
      txt(colFr, p.fg.toUpperCase(), 92, cy + 22, 10, 'Regular', '#374151');

      // BG swatch + hex
      rect(colFr, 228, cy + 12, 28, 28, p.bg, 4);
      txt(colFr, p.bg.toUpperCase(), 264, cy + 22, 10, 'Regular', '#374151');

      // Ratio
      txt(colFr, ratioStr, 408, cy + 22, 11, 'Bold', '#1E293B');

      // Normal text badge
      const nBadge = rect(colFr, 488, cy + 14, 72, 24, normal.color, 12);
      txt(colFr, normal.level, 494, cy + 19, 9, 'Bold', '#FFFFFF');

      // Large text badge
      const largeLv = ratio >= 3 ? (ratio >= 4.5 ? 'AA' : ratio >= 7 ? 'AAA' : 'AA+') : 'FAIL';
      const largeCl = ratio >= 3 ? '#059669' : '#DC2626';
      rect(colFr, 608, cy + 14, 72, 24, largeCl, 12);
      txt(colFr, largeLv, 614, cy + 19, 9, 'Bold', '#FFFFFF');

      // UI badge (same as large)
      rect(colFr, 708, cy + 14, 72, 24, largeCl, 12);
      txt(colFr, largeLv, 714, cy + 19, 9, 'Bold', '#FFFFFF');

      // Live preview
      const prevBox = rect(colFr, 808, cy + 8, 200, 40, p.bg, 6);
      txt(colFr, 'Sample Text', 820, cy + 20, 13, 'Medium', p.fg);

      cy += 64;
    }

    // Summary
    cy += 24;
    const passCount = dedupedPairs.filter(p => contrastRatio(p.fg, p.bg) >= 4.5).length;
    const failCount = dedupedPairs.length - passCount;
    rect(colFr, 48, cy, 260, 72, linearGrad('#059669', '#10B981', 135), 10);
    txt(colFr, String(passCount) + ' Pass (AA+)', 72, cy + 14, 22, 'Bold', '#FFFFFF');
    txt(colFr, 'Meet WCAG 2.1 AA minimum', 72, cy + 44, 11, 'Regular', '#BBF7D0');

    rect(colFr, 328, cy, 260, 72, linearGrad('#DC2626', '#EF4444', 135), 10);
    txt(colFr, String(failCount) + ' Fail', 352, cy + 14, 22, 'Bold', '#FFFFFF');
    txt(colFr, 'Below 4.5:1 contrast threshold', 352, cy + 44, 11, 'Regular', '#FCA5A5');
    cy += 120;

    colFr.resize(FW, cy);
    frames.push(colFr);

    // ─── 03 · TYPOGRAPHY ───────────────────────────────────────
    const tyH = 100 + ds.typography.length * 104 + 200;
    const tyFr = fr(page, '03 · Typography', (FW + 80) * 2, 0, FW, tyH, '#F8FAFF');
    headerBar(tyFr, FW, 'TYPOGRAPHY', '03');

    let ty = 100;
    secLabel(tyFr, 'TYPE SCALE', 48, ty); ty += 36;

    for (const t of ds.typography.slice(0, 10)) {
      rect(tyFr, 48, ty, FW - 96, Math.min(t.size, 56) + 52, '#F1F5F9', 8);
      rect(tyFr, 48, ty, 3, Math.min(t.size, 56) + 52, linearGrad('#38BDF8', '#1D4ED8', 180));

      // Try to render with detected font
      const samp = figma.createText();
      try {
        await figma.loadFontAsync({ family: t.family || 'Inter', style: t.weight || 'Regular' });
        samp.fontName = { family: t.family || 'Inter', style: t.weight || 'Regular' };
      } catch {
        samp.fontName = { family: 'Inter', style: 'Regular' };
      }
      samp.characters = t.name;
      samp.fontSize = Math.min(t.size || 16, 56);
      samp.fills = solid('#0F172A');
      samp.x = 72; samp.y = ty + 12;
      tyFr.appendChild(samp);

      txt(tyFr, `${t.family || 'Inter'} · ${t.weight || 'Regular'} · ${t.size}px · lh ${t.lineHeight}`,
        72, ty + Math.min(t.size, 56) + 20, 10, 'Regular', '#9CA3AF');
      ty += Math.min(t.size, 56) + 68;
    }

    // Font families
    ty += 24;
    secLabel(tyFr, 'FONT FAMILIES', 48, ty); ty += 36;
    [...new Set(ds.typography.map(t => t.family).filter(Boolean))].forEach((f, i) => {
      rect(tyFr, 48 + i * 340, ty, 310, 72, linearGrad('#EFF6FF', '#DBEAFE', 135), 10);
      rect(tyFr, 48 + i * 340, ty, 4, 72, '#38BDF8', 0);
      txt(tyFr, f, 66 + i * 340, ty + 14, 18, 'Medium', '#0F172A');
      txt(tyFr, 'Typeface', 66 + i * 340, ty + 44, 10, 'Regular', '#3B82F6', { ls: 1 });
    });
    ty += 120;

    tyFr.resize(FW, ty);
    frames.push(tyFr);

    // ─── 04 · SPACING & GRID ───────────────────────────────────
    const spH = 100 + ds.spacing.length * 56 + 500;
    const spFr = fr(page, '04 · Spacing & Grid', (FW + 80) * 3, 0, FW, spH, '#F8FAFF');
    headerBar(spFr, FW, 'SPACING & GRID', '04');

    let sy = 100;
    secLabel(spFr, 'SPACING SCALE', 48, sy); sy += 36;

    ds.spacing.forEach((sp, i) => {
      const barW = Math.min(sp.value * 4, 900);
      rect(spFr, 48, sy + i * 52, barW + 4, 36, '#E0F2FE', 4);
      rect(spFr, 48, sy + i * 52, 4, 36, linearGrad('#38BDF8', '#0EA5E9', 180));
      txt(spFr, sp.name, 64, sy + i * 52 + 10, 11, 'Medium', '#0F172A');
      txt(spFr, `${sp.value}px · ${sp.rem}`, barW + 64, sy + i * 52 + 10, 10, 'Regular', '#6B7280');
    });
    sy += ds.spacing.length * 52 + 60;

    // Grid
    const g = ds.grid;
    secLabel(spFr, 'GRID SYSTEM', 48, sy); sy += 36;
    [
      { v: g.columns || 12, l: 'Columns' },
      { v: (g.gutter || 24) + 'px', l: 'Gutter' },
      { v: (g.margin || 80) + 'px', l: 'Margin' },
      { v: (g.maxWidth || 1440) + 'px', l: 'Max Width' },
    ].forEach(({ v, l }, i) => {
      rect(spFr, 48 + i * 340, sy, 310, 88, linearGrad('#EFF6FF', '#DBEAFE', 135), 12);
      txt(spFr, String(v), 72 + i * 340, sy + 12, 30, 'Bold', '#1E3A8A');
      txt(spFr, l, 72 + i * 340, sy + 56, 10, 'Regular', '#6B7280', { ls: 2 });
    });
    sy += 128;

    // Column visualiser
    const cols = Math.min(g.columns || 12, 12);
    const gutter = g.gutter || 24;
    const totalW = FW - 96;
    const colW = (totalW - (cols - 1) * gutter) / cols;
    for (let c = 0; c < cols; c++) {
      rect(spFr, 48 + c * (colW + gutter), sy, colW, 80, linearGrad('#DBEAFE', '#BFDBFE', 135), 4);
    }
    sy += 120;

    // Breakpoints
    secLabel(spFr, 'BREAKPOINTS', 48, sy); sy += 36;
    (g.breakpoints || []).forEach((bp, i) => {
      const bx = 48 + (i % 3) * 460, by = sy + Math.floor(i / 3) * 120;
      rect(spFr, bx, by, 430, 96, '#F0F9FF', 10);
      rect(spFr, bx, by, 430, 4, linearGrad('#38BDF8', '#0EA5E9', 90), 0);
      txt(spFr, bp.width + 'px', bx + 20, by + 18, 24, 'Bold', '#0F172A');
      txt(spFr, `${bp.columns} col · ${bp.gutter}px gap · ${bp.margin}px margin`,
        bx + 20, by + 56, 11, 'Regular', '#6B7280');
    });
    sy += Math.ceil((g.breakpoints || []).length / 3) * 120 + 80;

    spFr.resize(FW, sy);
    frames.push(spFr);

    // ─── 05 · TECHNOLOGY STACK ─────────────────────────────────
    const techH = 100 + Math.ceil(ds.techStack.length / 4) * 120 + 100;
    const techFr = fr(page, '05 · Technology Stack', (FW + 80) * 4, 0, FW, techH, '#F8FAFF');
    headerBar(techFr, FW, 'TECHNOLOGY STACK', '05');

    let thY = 100;
    secLabel(techFr, 'DETECTED TECHNOLOGIES', 48, thY); thY += 36;

    ds.techStack.forEach((t, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      const bx = 48 + col * 340, by = thY + row * 108;
      rect(techFr, bx, by, 310, 88, '#F0F9FF', 10);
      rect(techFr, bx, by, 4, 88, linearGrad('#38BDF8', '#0EA5E9', 180), 0);
      txt(techFr, t.name || t, bx + 20, by + 12, 15, 'Bold', '#0F172A');
      txt(techFr, t.category || 'Library', bx + 20, by + 38, 10, 'Regular', '#3B82F6', { ls: 1 });
    });
    thY += Math.ceil(ds.techStack.length / 4) * 108 + 60;

    techFr.resize(FW, thY);
    frames.push(techFr);

    // ─── FINALISE ──────────────────────────────────────────────
    figma.currentPage.selection = frames;
    figma.viewport.scrollAndZoomIntoView(frames);

    figma.notify(`✅  ${frames.length} frames created · ${ds.colors.all.length} colours · ${ds.techStack.length} technologies`, { timeout: 5000 });
    figma.ui.postMessage({ type: 'DONE', count: frames.length });

  } catch (err) {
    console.error(err);
    figma.notify('❌  ' + err.message, { timeout: 6000 });
    figma.ui.postMessage({ type: 'ERROR', error: err.message });
  }
}
