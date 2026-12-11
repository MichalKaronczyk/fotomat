/* Kreator: katalog -> korekta -> kadr -> arkusz -> plik.

   Zdjęcie przechodzi przez dwa etapy. Oryginał (state.src) nie jest ruszany,
   a korekty składają się na płótno robocze (state.img), na którym działa
   kadrowanie — dzięki temu suwaki można cofnąć bez utraty jakości. */

const $ = (id) => document.getElementById(id);

const state = {
  src: null,
  img: null,
  adj: { rotate: 0, mirror: false, brightness: 0, contrast: 0, whiten: false, tolerance: 40 },
  docId: 'pl-id',
  paperId: '10x15',
  dpi: 600,
  crop: { cx: 0.5, cy: 0.5, zoom: 1 },
  head: { crown: { x: 0.5, y: 0.26 }, chin: { x: 0.5, y: 0.62 } },
  countTouched: false,
  count: 8,
  region: 'home',
  country: 'pl',
  query: '',
};

/* ── odczyt ustawień ─────────────────────────────────────── */

function currentDoc() {
  const d = findDoc(state.docId);
  if (!d || d.type === 'custom') {
    return {
      id: 'custom', type: 'custom', country: 'mine', flag: '✳︎',
      w: num($('docw'), 35), h: num($('doch'), 45), head: null, bg: null,
      customLabel: d ? d.customLabel : t('type.custom'),
    };
  }
  return d;
}

function currentPaper() {
  const p = findPaper(state.paperId);
  if (p.id === 'custom') return { ...p, w: num($('paperw'), 102), h: num($('paperh'), 152) };
  return p;
}

function num(el, fallback) {
  const v = parseFloat(el.value);
  return isFinite(v) && v > 0 ? v : fallback;
}

function currentLayout() {
  const doc = currentDoc();
  const paper = currentPaper();
  const gap = Math.max(0, parseFloat($('gap').value) || 0);
  const margin = Math.max(0, parseFloat($('margin').value) || 0);
  const l = bestLayout(paper, doc.w, doc.h, gap, margin, $('rotate').checked);
  l.gap = gap;
  l.margin = margin;
  return l;
}

function fitCount(paper) {
  const doc = currentDoc();
  const gap = Math.max(0, parseFloat($('gap').value) || 0);
  const margin = Math.max(0, parseFloat($('margin').value) || 0);
  return bestLayout(paper, doc.w, doc.h, gap, margin, $('rotate').checked).count;
}

/* ── katalog: najpierw kraj, potem jego dokumenty ────────── */

function renderCats() {
  const host = $('cats');
  host.textContent = '';
  for (const id of REGIONS) {
    /* „Polska” to jeden kraj, więc liczymy jego dokumenty, nie kraje. */
    const n = id === 'mine' ? mineAsDocs().length
      : id === 'home' ? DOCS.filter((d) => d.region === 'home').length
        : COUNTRIES.filter((c) => c.region === id).length;
    if (id === 'mine' && n === 0) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'cat' + (id === state.region ? ' is-on' : '');
    b.dataset.id = id;
    b.setAttribute('role', 'tab');
    b.innerHTML = t('cat.' + id) + ' <em class="mono">' + n + '</em>';
    b.addEventListener('click', () => {
      state.region = id;
      /* Region „Polska” ma jeden kraj — wchodzimy od razu w jego dokumenty. */
      state.country = id === 'home' ? 'pl' : null;
      state.query = '';
      $('search').value = '';
      $('search-clear').hidden = true;
      renderCats();
      renderPicker();
    });
    host.appendChild(b);
  }
}

function flagEl(symbol) {
  const i = document.createElement('i');
  i.className = 'flag';
  i.textContent = symbol;
  i.setAttribute('aria-hidden', 'true');
  return i;
}

function countryRow(c) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'doc';
  b.dataset.country = c.code;
  b.setAttribute('role', 'option');

  const name = document.createElement('span');
  name.className = 'doc-name';
  name.textContent = regionName(c.code);

  const n = document.createElement('span');
  n.className = 'doc-dim';
  n.textContent = c.d.length > 1 ? t('pick.docs', { n: c.d.length }) : c.d[0][1] + '×' + c.d[0][2];

  const arrow = document.createElement('span');
  arrow.className = 'doc-go';
  arrow.textContent = '›';
  arrow.setAttribute('aria-hidden', 'true');

  b.append(flagEl(c.flag), name, n, arrow);
  b.addEventListener('click', () => {
    if (c.d.length === 1) selectDoc(c.code + '-' + c.d[0][0]);
    else { state.country = c.code; renderPicker(); }
  });
  return b;
}

function docRow(d, withCountry) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'doc' + (d.id === state.docId ? ' is-on' : '');
  b.dataset.id = d.id;
  b.setAttribute('role', 'option');
  b.setAttribute('aria-selected', d.id === state.docId ? 'true' : 'false');

  const glyph = document.createElement('span');
  glyph.className = 'doc-glyph';
  const i = document.createElement('i');
  i.style.height = '17px';
  i.style.width = Math.round(17 * (d.w / d.h)) + 'px';
  glyph.appendChild(i);

  const name = document.createElement('span');
  name.className = 'doc-name';
  name.textContent = withCountry ? docFullLabel(d) : docLabel(d);

  const dim = document.createElement('span');
  dim.className = 'doc-dim';
  dim.textContent = d.w + '×' + d.h;

  b.append(withCountry ? flagEl(d.flag) : glyph, name, dim);

  if (d.mine) {
    const del = document.createElement('span');
    del.className = 'doc-del';
    del.textContent = '×';
    del.title = t('custom.delete');
    del.addEventListener('click', (e) => {
      e.stopPropagation();
      saveMine(loadMine().filter((m) => m.id !== d.id));
      if (state.docId === d.id) state.docId = 'pl-id';
      renderCats();
      renderPicker();
      refreshAll();
    });
    b.appendChild(del);
  }

  b.addEventListener('click', () => selectDoc(d.id));
  return b;
}

function renderPicker() {
  const countryList = $('country-list');
  const docView = $('doc-view');
  const docList = $('doc-list');
  const meta = $('list-meta');

  countryList.textContent = '';
  docList.textContent = '';
  meta.textContent = '';

  /* szukanie — płaska lista dokumentów ze wszystkich krajów */
  if (state.query) {
    countryList.hidden = false;
    docView.hidden = true;
    const found = searchDocs(state.query);
    if (!found.length) {
      countryList.innerHTML = '<p class="nothing">' + t('search.nothing') +
        '<br><span>' + t('search.nothinghint') + '</span></p>';
      return;
    }
    for (const d of found.slice(0, 60)) countryList.appendChild(docRow(d, true));
    meta.textContent = t('search.results', { n: found.length });
    return;
  }

  /* własne rozmiary */
  if (state.region === 'mine') {
    countryList.hidden = false;
    docView.hidden = true;
    const mine = mineAsDocs();
    if (!mine.length) countryList.innerHTML = '<p class="nothing">' + t('search.nothinghint') + '</p>';
    for (const d of mine) countryList.appendChild(docRow(d, false));
    return;
  }

  /* dokumenty wybranego kraju */
  if (state.country) {
    const c = findCountry(state.country);
    countryList.hidden = true;
    docView.hidden = false;
    /* W regionie „Polska” nie ma dokąd wracać — jest tylko jeden kraj. */
    $('pick-back').hidden = state.region === 'home';
    $('pick-back').querySelector('span:last-child').textContent = t('pick.back');
    meta.textContent = t('pick.docsin', { country: regionName(c.code) });
    for (const [type] of c.d) {
      const d = findDoc(c.code + '-' + type);
      if (d) docList.appendChild(docRow(d, false));
    }
    return;
  }

  /* lista krajów w regionie */
  countryList.hidden = false;
  docView.hidden = true;
  for (const c of COUNTRIES.filter((x) => x.region === state.region)) {
    countryList.appendChild(countryRow(c));
  }
}

function selectDoc(id) {
  state.docId = id;
  state.countTouched = false;
  const doc = currentDoc();
  $('docw').value = doc.w;
  $('doch').value = doc.h;
  if (state.img) state.crop = clampCrop(state.img, doc.w / doc.h, state.crop);
  if (doc.type !== 'custom') $('more-custom').open = false;
  renderPicker();
  refreshAll();
}

/* Kafelek z wymaganiami pod listą — to, co trzeba wiedzieć przed zdjęciem. */
function renderReq() {
  const doc = currentDoc();
  const box = $('req');
  const list = $('req-list');
  if (!doc.head && !doc.bg) { box.hidden = true; return; }

  box.hidden = false;
  box.querySelector('.callout-title').textContent = t('req.title');
  list.textContent = '';
  const items = [];
  if (doc.bg) items.push(t('req.bg', { bg: bgLabel(doc) }));
  if (doc.head) items.push(t('req.head', { min: doc.head[0], max: doc.head[1] }));
  items.push(t('req.face'));
  items.push(t('req.age'));
  for (const text of items) {
    const li = document.createElement('li');
    li.textContent = text;
    list.appendChild(li);
  }
}

/* ── wybór papieru ───────────────────────────────────────── */

const PAPER_MAX = Math.max(...PAPERS.filter((p) => p.id !== 'custom').map((p) => Math.max(p.w, p.h)));

/* Kafelki zachowują proporcje i kolejność wielkości, ale skala jest spłaszczona —
   przy liniowej 9 × 13 byłoby ośmiopikselowym pyłkiem obok A3. */
function paperGlyph(p) {
  const longest = Math.max(p.w, p.h);
  const target = 36 * Math.pow(longest / PAPER_MAX, 0.62);
  const k = target / longest;
  return { w: Math.max(5, Math.round(p.w * k)), h: Math.max(5, Math.round(p.h * k)) };
}

function renderPaperPicker() {
  const host = $('papers');
  host.textContent = '';
  for (const p of PAPERS) {
    if (p.id === 'custom') continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'paper';
    b.dataset.id = p.id;
    b.setAttribute('role', 'radio');

    const box = document.createElement('span');
    box.className = 'paper-box';
    const i = document.createElement('i');
    const g = paperGlyph(p);
    i.style.width = g.w + 'px';
    i.style.height = g.h + 'px';
    box.appendChild(i);

    const name = document.createElement('span');
    name.className = 'paper-name';
    name.textContent = paperLabel(p);

    const fit = document.createElement('span');
    fit.className = 'paper-fit';

    b.append(box, name, fit);
    b.addEventListener('click', () => {
      state.paperId = p.id;
      state.countTouched = false;
      $('more-paperc').open = false;
      refreshAll();
    });
    host.appendChild(b);
  }
}

function markPapers() {
  document.querySelectorAll('.paper').forEach((b) => {
    const p = findPaper(b.dataset.id);
    const on = b.dataset.id === state.paperId;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    const n = fitCount(p);
    b.classList.toggle('no-fit', n === 0);
    b.querySelector('.paper-fit').textContent = n ? n + '×' : t('paper.nofit');
  });
}

/* ── płótno robocze ──────────────────────────────────────── */

let workTimer;

function rebuildWork(immediate) {
  if (!state.src) return;
  clearTimeout(workTimer);
  const run = () => {
    state.img = buildWork(state.src, state.adj);
    const doc = currentDoc();
    state.crop = clampCrop(state.img, doc.w / doc.h, state.crop);
    refreshAll();
  };
  if (immediate) run();
  else workTimer = setTimeout(run, 180);
}

/* ── pomiar głowy ────────────────────────────────────────── */

function headMm() {
  if (!state.img) return null;
  const doc = currentDoc();
  const { h: ih } = imgSize(state.img);
  const r = cropRect(state.img, doc.w / doc.h, state.crop);
  const px = Math.abs(state.head.chin.y - state.head.crown.y) * ih;
  return (px / r.h) * doc.h;
}

/* Ustawia powiększenie i położenie tak, żeby głowa trafiła w środek dozwolonego
   zakresu, a czubek na górną prowadnicę. */
function fitHead() {
  const doc = currentDoc();
  const g = docGuides(doc);
  if (!g || !state.img) return;

  const { w: iw, h: ih } = imgSize(state.img);
  const headPx = Math.abs(state.head.chin.y - state.head.crown.y) * ih;
  if (headPx < 8) return;

  const target = (g.headMin + g.headMax) / 2;
  const base = baseCrop(state.img, doc.w / doc.h);
  state.crop.zoom = Math.max(1, Math.min(4, base.h / (headPx / target)));

  const cropH = base.h / state.crop.zoom;
  const crownY = Math.min(state.head.crown.y, state.head.chin.y) * ih;
  state.crop.cx = ((state.head.crown.x + state.head.chin.x) / 2);
  state.crop.cy = (crownY - g.headTop * cropH + cropH / 2) / ih;
  state.crop = clampCrop(state.img, doc.w / doc.h, state.crop);

  $('zoom').value = Math.round(state.crop.zoom * 100);
  refreshAll();
}

/* ── podgląd kadru ───────────────────────────────────────── */

function cropMap() {
  return $('cropcanvas')._map;
}

function drawCrop() {
  const canvas = $('cropcanvas');
  const empty = $('cropempty');
  if (!state.img) {
    canvas.hidden = true;
    empty.hidden = false;
    return;
  }
  canvas.hidden = false;
  empty.hidden = true;

  const doc = currentDoc();
  const aspect = doc.w / doc.h;
  const box = canvas.parentElement.clientWidth - 28;
  const cw = Math.max(220, Math.min(560, box));
  const ch = Math.min(420, Math.max(280, cw * 0.78));
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  canvas.style.width = cw + 'px';
  canvas.style.height = ch + 'px';

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  const { w: iw, h: ih } = imgSize(state.img);
  const s = Math.min(cw / iw, ch / ih) * 0.96;
  const ox = (cw - iw * s) / 2;
  const oy = (ch - ih * s) / 2;
  canvas._map = { s, ox, oy };

  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(state.img, ox, oy, iw * s, ih * s);

  const r = cropRect(state.img, aspect, state.crop);
  const rx = ox + r.x * s;
  const ry = oy + r.y * s;
  const rw = r.w * s;
  const rh = r.h * s;

  ctx.fillStyle = 'rgba(236, 234, 228, 0.84)';
  ctx.fillRect(0, 0, cw, ry);
  ctx.fillRect(0, ry + rh, cw, ch - ry - rh);
  ctx.fillRect(0, ry, rx, rh);
  ctx.fillRect(rx + rw, ry, cw - rx - rw, rh);

  ctx.strokeStyle = '#15171A';
  ctx.lineWidth = 1;
  ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
  ctx.lineWidth = 2;
  const arm = Math.min(16, rw / 4, rh / 4);
  for (const [x, y, sx, sy] of [[rx, ry, 1, 1], [rx + rw, ry, -1, 1],
    [rx, ry + rh, 1, -1], [rx + rw, ry + rh, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * arm);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * arm, y);
    ctx.stroke();
  }

  const g = docGuides(doc);
  if ($('guides').checked && g) {
    ctx.strokeStyle = 'rgba(46, 74, 125, 0.55)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    const line = (fr) => {
      const y = Math.round(ry + rh * fr) + 0.5;
      ctx.beginPath();
      ctx.moveTo(rx, y);
      ctx.lineTo(rx + rw, y);
      ctx.stroke();
    };
    line(g.headTop);
    line(g.headTop + g.headMin);
    line(g.headTop + g.headMax);
    ctx.beginPath();
    ctx.moveTo(Math.round(rx + rw / 2) + 0.5, ry);
    ctx.lineTo(Math.round(rx + rw / 2) + 0.5, ry + rh);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  if ($('measure').checked) drawHandles(ctx, ox, oy, s, iw, ih);
}

function drawHandles(ctx, ox, oy, s, iw, ih) {
  const a = { x: ox + state.head.crown.x * iw * s, y: oy + state.head.crown.y * ih * s };
  const b = { x: ox + state.head.chin.x * iw * s, y: oy + state.head.chin.y * ih * s };

  ctx.strokeStyle = '#2E4A7D';
  ctx.lineWidth = 1;
  ctx.setLineDash([2, 3]);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const p of [a, b]) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    ctx.strokeStyle = '#2E4A7D';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
    ctx.fillStyle = '#2E4A7D';
    ctx.fill();
  }
}

function handleAt(cx, cy) {
  if (!state.img || !$('measure').checked) return null;
  const m = cropMap();
  if (!m) return null;
  const { w: iw, h: ih } = imgSize(state.img);
  for (const k of ['crown', 'chin']) {
    const p = state.head[k];
    if (Math.hypot(cx - (m.ox + p.x * iw * m.s), cy - (m.oy + p.y * ih * m.s)) <= 13) return k;
  }
  return null;
}

/* ── arkusz ──────────────────────────────────────────────── */

function rotateCanvas(src) {
  const out = document.createElement('canvas');
  out.width = src.height;
  out.height = src.width;
  const ctx = out.getContext('2d');
  ctx.translate(out.width, 0);
  ctx.rotate(Math.PI / 2);
  ctx.drawImage(src, 0, 0);
  return out;
}

let tileMemo = { key: '', url: null };

function previewTileUrl(layout) {
  if (!state.img) return null;
  const doc = currentDoc();
  const c = state.crop;
  const key = [doc.w, doc.h, layout.rotated, c.cx.toFixed(4), c.cy.toFixed(4), c.zoom.toFixed(3),
    state.img.width, state.img.height, JSON.stringify(state.adj)].join('|');
  if (key === tileMemo.key) return tileMemo.url;

  const r = cropRect(state.img, doc.w / doc.h, c);
  let tile = renderTile(state.img, r, mmToPx(doc.w, 150), mmToPx(doc.h, 150));
  if (layout.rotated) tile = rotateCanvas(tile);
  tileMemo = { key, url: tile.toDataURL('image/jpeg', 0.86) };
  return tileMemo.url;
}

function renderSheet() {
  const sheet = $('sheet');
  const layout = currentLayout();
  const count = clampedCount(layout);

  const panel = sheet.closest('.panel');
  const pad = parseFloat(getComputedStyle(panel).paddingLeft) * 2;
  const maxW = Math.max(150, panel.clientWidth - pad - 30);
  const k = Math.min(maxW / layout.paperW, 430 / layout.paperH);
  sheet.style.width = Math.round(layout.paperW * k) + 'px';
  sheet.style.height = Math.round(layout.paperH * k) + 'px';

  const url = previewTileUrl(layout);
  const sig = [layout.cols, layout.rows, count, layout.paperW, layout.paperH,
    layout.rotated, !!url, $('marks').checked, LANG].join('|');

  if (sig === sheet.dataset.sig) {
    sheet.querySelectorAll('.cell img').forEach((img) => { if (img.src !== url) img.src = url; });
    return;
  }
  sheet.dataset.sig = sig;
  sheet.textContent = '';

  if (!layout.count) {
    sheet.insertAdjacentHTML('beforeend', '<p class="sheet-empty">' + t('sheet.nofit') + '</p>');
    return;
  }

  const pct = (v, total) => (v / total * 100) + '%';

  slotPositions(layout, layout.count).forEach((pos, i) => {
    const on = !!url && i < count;
    const cell = document.createElement('button');
    cell.type = 'button';
    cell.tabIndex = -1;
    cell.className = 'cell ' + (on ? 'filled' : 'empty');
    if (on && $('marks').checked) cell.classList.add('cut');
    cell.style.left = pct(pos.x, layout.paperW);
    cell.style.top = pct(pos.y, layout.paperH);
    cell.style.width = pct(layout.pw, layout.paperW);
    cell.style.height = pct(layout.ph, layout.paperH);
    cell.style.animationDelay = (Math.min(i, 12) * 22) + 'ms';
    cell.setAttribute('aria-label', t('counter.set', { n: i + 1 }));

    if (on) {
      const img = document.createElement('img');
      img.src = url;
      img.alt = '';
      cell.appendChild(img);
    }

    cell.addEventListener('click', () => setCount(i + 1));
    cell.addEventListener('mouseenter', () => ghostTo(i));
    cell.addEventListener('mouseleave', clearGhost);
    sheet.appendChild(cell);
  });

  if (!url) sheet.insertAdjacentHTML('beforeend', '<p class="sheet-empty">' + t('sheet.waiting') + '</p>');
}

function ghostTo(i) {
  [...$('sheet').querySelectorAll('.cell')]
    .forEach((c, k) => c.classList.toggle('ghost', c.classList.contains('empty') && k <= i));
}

function clearGhost() {
  $('sheet').querySelectorAll('.ghost').forEach((c) => c.classList.remove('ghost'));
}

function clampedCount(layout) {
  const max = Math.max(0, layout.count);
  if (!state.countTouched) return max;
  return Math.max(1, Math.min(state.count, max));
}

function setCount(n) {
  state.countTouched = true;
  state.count = n;
  refreshAll();
}

/* ── wskaźniki i opisy ───────────────────────────────────── */

function refreshGauges() {
  const doc = currentDoc();
  const g = docGuides(doc);
  const hv = $('head-val');
  const hb = $('head-bar');
  const box = $('gauge-head');

  if (!g) {
    hv.textContent = '—';
    $('head-need').textContent = t('gauge.own');
    hb.style.width = '0%';
    box.className = 'gauge';
  } else {
    $('head-need').textContent = doc.head[0] + '–' + doc.head[1] + ' mm';
    const mm = headMm();
    if (mm === null) {
      hv.textContent = '—';
      hb.style.width = '0%';
      box.className = 'gauge';
    } else {
      hv.textContent = fmtMm(mm) + ' mm';
      const rel = (mm - doc.head[0]) / (doc.head[1] - doc.head[0]);
      hb.style.width = Math.max(2, Math.min(100, 50 + rel * 50)) + '%';
      const ok = mm >= doc.head[0] && mm <= doc.head[1];
      box.className = 'gauge ' + (ok ? 'is-ok' : 'is-off');
    }
  }

  const dv = $('dpi-val');
  const db = $('dpi-bar');
  const dbox = $('gauge-dpi');
  if (!state.img) {
    dv.textContent = '—';
    db.style.width = '0%';
    dbox.className = 'gauge';
  } else {
    const eff = effectiveDpi(cropRect(state.img, doc.w / doc.h, state.crop), doc.w, doc.h);
    dv.textContent = Math.round(eff) + ' DPI';
    db.style.width = Math.max(2, Math.min(100, (eff / 600) * 100)) + '%';
    dbox.className = 'gauge ' + (eff >= 300 ? 'is-ok' : 'is-off');
  }
}

function refreshInfo() {
  const doc = currentDoc();
  const paper = currentPaper();
  const layout = currentLayout();
  const count = clampedCount(layout);

  $('h-doc').textContent = fmtMm(doc.w) + ' × ' + fmtMm(doc.h) + ' mm';

  $('count-now').textContent = count;
  $('count-max').textContent = layout.count;
  $('minus').disabled = count <= 1;
  $('plus').disabled = count >= layout.count;

  $('dim-w').textContent = fmtMm(layout.paperW) + ' mm';
  $('dim-h').textContent = fmtMm(layout.paperH) + ' mm';

  const outW = mmToPx(layout.paperW, state.dpi);
  const outH = mmToPx(layout.paperH, state.dpi);
  $('outinfo').innerHTML = layout.count
    ? '<b>' + outW + ' × ' + outH + ' px</b> · ' + fmtMm(layout.paperW) + ' × ' +
      fmtMm(layout.paperH) + ' mm · ' + state.dpi + ' DPI<br>' +
      t('out.spec', { count, w: fmtMm(doc.w), h: fmtMm(doc.h), cols: layout.cols, rows: layout.rows }) +
      (layout.rotated ? ' · ' + t('out.rotated') : '')
    : '—';

  $('sheethint').textContent = layout.count ? t('sheet.hint') : t('sheet.pickbigger');

  const warns = [];
  if (!layout.count) {
    warns.push(t('warn.nofit', {
      dw: fmtMm(doc.w), dh: fmtMm(doc.h),
      pw: fmtMm(paper.w), ph: fmtMm(paper.h), m: fmtMm(layout.margin),
    }));
  }
  if (state.img) {
    const eff = effectiveDpi(cropRect(state.img, doc.w / doc.h, state.crop), doc.w, doc.h);
    if (eff < 300) warns.push(t('warn.dpi', { dpi: Math.round(eff) }));

    const mm = headMm();
    if (docGuides(doc) && mm !== null && (mm < doc.head[0] || mm > doc.head[1])) {
      warns.push(t('warn.head', { mm: fmtMm(mm), min: doc.head[0], max: doc.head[1] }));
    }
  }
  const w = $('warn');
  w.hidden = warns.length === 0;
  w.textContent = warns.join(' ');

  const ready = !!state.img && layout.count > 0;
  $('dljpg').disabled = !ready;
  $('dlpdf').disabled = !ready;
  $('print').disabled = !ready;
  $('reset').disabled = !state.img;
  $('fit').disabled = !state.img || !docGuides(doc);
  $('zoom').disabled = !state.img;
  ['brightness', 'contrast', 'whiten', 'tolerance'].forEach((id) => { $(id).disabled = !state.img; });

  refreshGauges();
}

function fmtMm(v) {
  return (Math.round(v * 10) / 10).toString().replace('.', LANG === 'en' ? '.' : ',');
}

function refreshAll() {
  document.querySelectorAll('.doc[data-id]').forEach((b) => {
    const on = b.dataset.id === state.docId;
    b.classList.toggle('is-on', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  markPapers();
  renderReq();
  refreshInfo();
  drawCrop();
  renderSheet();
}

/* ── pobieranie i druk ───────────────────────────────────── */

function baseName() {
  const doc = currentDoc();
  const paper = currentPaper();
  const count = clampedCount(currentLayout());
  const slug = doc.type === 'custom' ? 'custom' : doc.id;
  return slug + '_' + doc.w + 'x' + doc.h + 'mm_' + paper.id + '_' + count + 'x_' + state.dpi + 'dpi';
}

function buildFinalSheet() {
  const layout = currentLayout();
  const count = clampedCount(layout);
  const doc = currentDoc();
  const r = cropRect(state.img, doc.w / doc.h, state.crop);
  const tile = renderTile(state.img, r, mmToPx(doc.w, state.dpi), mmToPx(doc.h, state.dpi));
  const canvas = document.createElement('canvas');
  drawSheet(canvas, {
    layout, count, tile,
    marks: $('marks').checked,
    ruler: $('ruler').checked,
    dpi: state.dpi,
  });
  return { canvas, layout };
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function withBusy(btn, label, fn) {
  const was = btn.textContent;
  btn.disabled = true;
  btn.textContent = label;
  await new Promise((r) => setTimeout(r, 20));
  try {
    await fn();
  } finally {
    btn.textContent = was;
    refreshInfo();
  }
}

function downloadJpg() {
  return withBusy($('dljpg'), t('out.busy'), async () => {
    const { canvas } = buildFinalSheet();
    const bytes = await canvasToJpegBytes(canvas, 0.95);
    saveBlob(new Blob([bytes], { type: 'image/jpeg' }), baseName() + '.jpg');
  });
}

function downloadPdf() {
  return withBusy($('dlpdf'), t('out.busy'), async () => {
    const { canvas, layout } = buildFinalSheet();
    const bytes = await canvasToJpegBytes(canvas, 0.95);
    saveBlob(buildPdf(bytes, canvas.width, canvas.height, layout.paperW, layout.paperH),
      baseName() + '.pdf');
  });
}

/* Druk przez osobne okno z arkuszem w dokładnych milimetrach. */
function printSheet() {
  return withBusy($('print'), t('out.preparing'), async () => {
    const { canvas, layout } = buildFinalSheet();
    const url = canvas.toDataURL('image/jpeg', 0.95);
    const win = window.open('', '_blank');
    if (!win) { showError(t('warn.popup')); return; }
    win.document.write(
      '<!DOCTYPE html><html lang="' + LANG + '"><head><meta charset="utf-8"><title>' +
      baseName() + '</title><style>@page{size:' + layout.paperW + 'mm ' + layout.paperH +
      'mm;margin:0}html,body{margin:0;padding:0}img{display:block;width:' + layout.paperW +
      'mm;height:' + layout.paperH + 'mm}</style></head><body><img src="' + url + '" alt=""></body></html>');
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 350);
  });
}

/* ── wczytanie pliku ─────────────────────────────────────── */

async function handleFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    showError(t('warn.notimage'));
    return;
  }
  try {
    state.src = await loadImage(file);
    state.adj = { rotate: 0, mirror: false, brightness: 0, contrast: 0, whiten: false, tolerance: 40 };
    state.crop = { cx: 0.5, cy: 0.5, zoom: 1 };
    state.head = { crown: { x: 0.5, y: 0.26 }, chin: { x: 0.5, y: 0.62 } };
    syncAdjustInputs();
    $('zoom').value = 100;

    const { w, h } = imgSize(state.src);
    $('filename').textContent = file.name;
    $('filemeta').textContent = w + ' × ' + h + ' px · ' + Math.round(file.size / 1024) + ' kB';
    $('drop').hidden = true;
    $('filecard').hidden = false;
    rebuildWork(true);
  } catch (e) {
    showError(t('warn.cantopen'));
  }
}

function syncAdjustInputs() {
  $('brightness').value = state.adj.brightness;
  $('contrast').value = state.adj.contrast;
  $('tolerance').value = state.adj.tolerance;
  $('whiten').checked = state.adj.whiten;
  $('brightness-v').textContent = state.adj.brightness;
  $('contrast-v').textContent = state.adj.contrast;
  $('tolerance-v').textContent = state.adj.tolerance;
  $('whiten-row').hidden = !state.adj.whiten;
  $('mirror').classList.toggle('is-on', state.adj.mirror);
}

function showError(msg) {
  const w = $('warn');
  w.hidden = false;
  w.textContent = msg;
}

/* ── przeciąganie kadru i uchwytów ───────────────────────── */

function setupCropInteraction() {
  const canvas = $('cropcanvas');
  let mode = null;
  let last = null;

  const local = (e) => {
    const b = canvas.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (!state.img) return;
    const p = local(e);
    mode = handleAt(p.x, p.y) || 'pan';
    last = { x: e.clientX, y: e.clientY };
    canvas.classList.add('dragging');
    canvas.setPointerCapture(e.pointerId);
    canvas.focus();
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!state.img || !cropMap()) return;
    if (!mode) {
      const p = local(e);
      canvas.style.cursor = handleAt(p.x, p.y) ? 'grab' : '';
      return;
    }
    const m = cropMap();
    const { w: iw, h: ih } = imgSize(state.img);

    if (mode === 'pan') {
      state.crop.cx += (e.clientX - last.x) / m.s / iw;
      state.crop.cy += (e.clientY - last.y) / m.s / ih;
      const doc = currentDoc();
      state.crop = clampCrop(state.img, doc.w / doc.h, state.crop);
    } else {
      const p = local(e);
      state.head[mode] = {
        x: Math.max(0, Math.min(1, (p.x - m.ox) / (iw * m.s))),
        y: Math.max(0, Math.min(1, (p.y - m.oy) / (ih * m.s))),
      };
    }
    last = { x: e.clientX, y: e.clientY };
    drawCrop();
    refreshGauges();
  });

  const stop = (e) => {
    if (!mode) return;
    mode = null;
    canvas.classList.remove('dragging');
    if (e && e.pointerId !== undefined && canvas.hasPointerCapture && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    renderSheet();
    refreshInfo();
  };
  canvas.addEventListener('pointerup', stop);
  canvas.addEventListener('pointercancel', stop);

  canvas.addEventListener('wheel', (e) => {
    if (!state.img) return;
    e.preventDefault();
    setZoom(Math.max(1, Math.min(4, state.crop.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))));
  }, { passive: false });

  canvas.tabIndex = 0;
  canvas.addEventListener('keydown', (e) => {
    if (!state.img) return;
    const step = e.shiftKey ? 10 : 1;
    const { w: iw, h: ih } = imgSize(state.img);
    const moves = {
      ArrowLeft: [-step / iw, 0], ArrowRight: [step / iw, 0],
      ArrowUp: [0, -step / ih], ArrowDown: [0, step / ih],
    };
    if (!moves[e.key]) return;
    e.preventDefault();
    state.crop.cx += moves[e.key][0];
    state.crop.cy += moves[e.key][1];
    state.crop = clampCrop(state.img, currentDoc().w / currentDoc().h, state.crop);
    drawCrop();
    renderSheet();
    refreshInfo();
  });
}

function setZoom(z) {
  const doc = currentDoc();
  state.crop.zoom = z;
  state.crop = clampCrop(state.img, doc.w / doc.h, state.crop);
  $('zoom').value = Math.round(z * 100);
  drawCrop();
  renderSheet();
  refreshInfo();
}

/* ── tabele danych ───────────────────────────────────────── */

function fillTables() {
  const pt = $('papertable');
  pt.textContent = '';
  for (const p of PAPERS) {
    if (p.id === 'custom') continue;
    const tr = document.createElement('tr');
    tr.innerHTML = '<td>' + paperLabel(p) + '</td><td class="num">' + p.w + ' × ' + p.h +
      ' mm</td><td class="dim-note">' + t('where.' + p.where) + '</td>';
    pt.appendChild(tr);
  }

  const dt = $('doctable');
  dt.textContent = '';
  for (const d of DOCS) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td><i class="flag">' + d.flag + '</i> ' + countryName(d) + '</td>' +
      '<td>' + docLabel(d) + '</td>' +
      '<td class="num">' + d.w + ' × ' + d.h + ' mm</td>' +
      '<td class="num">' + d.head[0] + '–' + d.head[1] + ' mm</td>' +
      '<td class="dim-note">' + bgLabel(d) + '</td>';
    dt.appendChild(tr);
  }
  $('cat-count').textContent = t('ref.cat.count', { n: DOCS.length, c: COUNTRIES.length });
}

/* ── wejście z innych stron ──────────────────────────────── */

function applyUrl() {
  const q = new URLSearchParams(location.search);

  const doc = q.get('doc');
  if (doc && findDoc(doc)) {
    state.docId = doc;
    const d = currentDoc();
    $('docw').value = d.w;
    $('doch').value = d.h;
    state.region = d.region || 'home';
    state.country = d.country;
  }

  const paper = q.get('paper');
  if (paper && findPaper(paper)) state.paperId = paper;

  const n = parseInt(q.get('n'), 10);
  if (isFinite(n) && n > 0) { state.countTouched = true; state.count = n; }

  return q.get('from') === 'start';
}

async function takeHandoff() {
  if (typeof handoffTake !== 'function') return;
  try {
    const file = await handoffTake();
    if (file) await handleFile(file);
  } catch (e) {
    /* nic nie czekało albo brak IndexedDB — użytkownik wskaże plik sam */
  }
}

function setupMenu() {
  const menu = $('menu');
  const nav = $('nav');
  if (!menu || !nav) return;
  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('nav-open');
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    /* Przez atrybut, nie przez właściwość — SVGElement nie odbija `hidden`. */
    menu.querySelector('.menu-closed').toggleAttribute('hidden', open);
    menu.querySelector('.menu-opened').toggleAttribute('hidden', !open);
  });
}

/* ── start ───────────────────────────────────────────────── */

function relabel() {
  applyI18n();
  $('drop-sub').innerHTML = t('drop.sub', {
    pick: '<button type="button" class="link" id="pick">' + t('drop.pick') + '</button>',
  });
  $('pick').addEventListener('click', () => $('file').click());
  renderCats();
  renderPicker();
  renderPaperPicker();
  fillTables();
  refreshAll();
}

function init() {
  const fromStart = applyUrl();
  setupMenu();
  buildLangSwitch($('langs'));
  relabel();
  if (fromStart) takeHandoff();

  document.addEventListener('langchange', relabel);

  $('change').addEventListener('click', () => $('file').click());
  $('file').addEventListener('change', (e) => {
    if (e.target.files[0]) handleFile(e.target.files[0]);
    e.target.value = '';
  });

  const drop = $('drop');
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    if (![...e.dataTransfer.types].includes('Files')) return;
    e.preventDefault();
    dragDepth++;
    drop.classList.add('over');
  });
  window.addEventListener('dragover', (e) => {
    if ([...e.dataTransfer.types].includes('Files')) e.preventDefault();
  });
  window.addEventListener('dragleave', () => {
    if (--dragDepth <= 0) { dragDepth = 0; drop.classList.remove('over'); }
  });
  window.addEventListener('drop', (e) => {
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    dragDepth = 0;
    drop.classList.remove('over');
    handleFile(e.dataTransfer.files[0]);
  });

  $('search').addEventListener('input', (e) => {
    state.query = e.target.value;
    $('search-clear').hidden = !state.query;
    renderPicker();
  });
  $('search-clear').addEventListener('click', () => {
    $('search').value = '';
    state.query = '';
    $('search-clear').hidden = true;
    renderPicker();
    $('search').focus();
  });
  $('pick-back').addEventListener('click', () => { state.country = null; renderPicker(); });

  $('rotl').addEventListener('click', () => { state.adj.rotate = (state.adj.rotate + 270) % 360; rebuildWork(true); });
  $('rotr').addEventListener('click', () => { state.adj.rotate = (state.adj.rotate + 90) % 360; rebuildWork(true); });
  $('mirror').addEventListener('click', () => {
    state.adj.mirror = !state.adj.mirror;
    syncAdjustInputs();
    rebuildWork(true);
  });
  $('resetall').addEventListener('click', () => {
    state.adj = { rotate: 0, mirror: false, brightness: 0, contrast: 0, whiten: false, tolerance: 40 };
    state.crop = { cx: 0.5, cy: 0.5, zoom: 1 };
    state.head = { crown: { x: 0.5, y: 0.26 }, chin: { x: 0.5, y: 0.62 } };
    $('zoom').value = 100;
    syncAdjustInputs();
    rebuildWork(true);
  });

  const slider = (id, key) => $(id).addEventListener('input', (e) => {
    state.adj[key] = parseInt(e.target.value, 10);
    $(id + '-v').textContent = state.adj[key];
    rebuildWork(false);
  });
  slider('brightness', 'brightness');
  slider('contrast', 'contrast');
  slider('tolerance', 'tolerance');

  $('whiten').addEventListener('change', (e) => {
    state.adj.whiten = e.target.checked;
    $('whiten-row').hidden = !state.adj.whiten;
    rebuildWork(true);
  });

  $('adj-reset').addEventListener('click', () => {
    Object.assign(state.adj, { brightness: 0, contrast: 0, whiten: false, tolerance: 40 });
    syncAdjustInputs();
    rebuildWork(true);
  });

  ['docw', 'doch'].forEach((id) => $(id).addEventListener('input', () => {
    state.docId = 'custom';
    state.countTouched = false;
    refreshAll();
  }));

  $('mine-save').addEventListener('click', () => {
    const name = $('mine-name').value.trim();
    const w = num($('docw'), 35);
    const h = num($('doch'), 45);
    if (!name) { $('mine-name').focus(); return; }
    const slug = deaccent(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const id = 'mine-' + slug + '-' + w + 'x' + h;
    const list = loadMine();
    if (!list.some((m) => m.id === id)) list.push({ id, label: name, w, h });
    saveMine(list);
    $('mine-name').value = '';
    state.region = 'mine';
    state.country = null;
    state.docId = id;
    renderCats();
    renderPicker();
    refreshAll();
  });

  ['paperw', 'paperh'].forEach((id) => $(id).addEventListener('input', () => {
    state.paperId = 'custom';
    state.countTouched = false;
    refreshAll();
  }));
  ['gap', 'margin'].forEach((id) => $(id).addEventListener('input', () => {
    state.countTouched = false;
    refreshAll();
  }));
  ['rotate', 'marks', 'ruler', 'guides', 'measure'].forEach((id) => $(id).addEventListener('change', () => {
    if (id === 'rotate') state.countTouched = false;
    refreshAll();
  }));

  $('more-custom').addEventListener('toggle', (e) => { if (e.target.open) selectDoc('custom'); });
  $('more-paperc').addEventListener('toggle', (e) => {
    if (e.target.open) { state.paperId = 'custom'; state.countTouched = false; refreshAll(); }
  });

  $('minus').addEventListener('click', () => setCount(clampedCount(currentLayout()) - 1));
  $('plus').addEventListener('click', () => setCount(clampedCount(currentLayout()) + 1));

  $('zoom').addEventListener('input', (e) => {
    if (state.img) setZoom(parseInt(e.target.value, 10) / 100);
  });

  $('fit').addEventListener('click', fitHead);
  $('reset').addEventListener('click', () => {
    if (!state.img) return;
    state.crop = { cx: 0.5, cy: 0.5, zoom: 1 };
    $('zoom').value = 100;
    refreshAll();
  });

  document.querySelectorAll('.seg').forEach((s) => s.addEventListener('click', () => {
    document.querySelectorAll('.seg').forEach((x) => x.classList.remove('is-on'));
    s.classList.add('is-on');
    state.dpi = parseInt(s.dataset.dpi, 10);
    refreshInfo();
  }));

  $('dljpg').addEventListener('click', downloadJpg);
  $('dlpdf').addEventListener('click', downloadPdf);
  $('print').addEventListener('click', printSheet);

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { drawCrop(); renderSheet(); }, 120);
  });

  setupCropInteraction();
  requestAnimationFrame(() => document.body.classList.add('ready'));
}

/* Gdyby start się wywrócił, strona ma zostać widoczna i powiedzieć, co się stało —
   milcząca biała kartka to najgorsza możliwa odpowiedź. */
function crash(err) {
  document.body.classList.add('ready');
  document.documentElement.classList.remove('js');
  const box = document.createElement('p');
  box.className = 'crash';
  box.textContent = t('warn.crash', { msg: (err && err.message) ? err.message : String(err) });
  document.body.insertBefore(box, document.body.firstChild);
}

window.addEventListener('error', (e) => crash(e.error || e.message));

try {
  init();
} catch (err) {
  crash(err);
  throw err;
}
