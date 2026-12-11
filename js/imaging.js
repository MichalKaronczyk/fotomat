/* Kadrowanie i skalowanie — wszystko lokalnie, w przeglądarce. */

const MM_PER_INCH = 25.4;

function mmToPx(mm, dpi) {
  return Math.round((mm / MM_PER_INCH) * dpi);
}

/* Wczytuje plik z zachowaniem orientacji EXIF. */
async function loadImage(file) {
  if (window.createImageBitmap) {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (e) {
      /* starsze przeglądarki — fallback niżej */
    }
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Nie udało się wczytać pliku.')); };
    img.src = url;
  });
}

function imgSize(img) {
  return { w: img.width || img.naturalWidth, h: img.height || img.naturalHeight };
}

/* Największy prostokąt o zadanych proporcjach mieszczący się w obrazie. */
function baseCrop(img, aspect) {
  const { w, h } = imgSize(img);
  if (w / h > aspect) return { w: h * aspect, h: h };
  return { w: w, h: w / aspect };
}

/* crop: { cx, cy, zoom } gdzie cx/cy to środek kadru w ułamkach wymiarów obrazu. */
function cropRect(img, aspect, crop) {
  const { w: iw, h: ih } = imgSize(img);
  const base = baseCrop(img, aspect);
  const cw = base.w / crop.zoom;
  const ch = base.h / crop.zoom;
  let x = crop.cx * iw - cw / 2;
  let y = crop.cy * ih - ch / 2;
  x = Math.max(0, Math.min(iw - cw, x));
  y = Math.max(0, Math.min(ih - ch, y));
  return { x, y, w: cw, h: ch };
}

function clampCrop(img, aspect, crop) {
  const r = cropRect(img, aspect, crop);
  const { w: iw, h: ih } = imgSize(img);
  return { cx: (r.x + r.w / 2) / iw, cy: (r.y + r.h / 2) / ih, zoom: crop.zoom };
}

/* Wycina kadr i skaluje go do docelowej liczby pikseli.
   Przy mocnym pomniejszeniu zmniejsza etapami (po połowie), żeby nie gubić szczegółów. */
function renderTile(img, rect, outW, outH) {
  let cur = document.createElement('canvas');
  cur.width = Math.max(1, Math.round(rect.w));
  cur.height = Math.max(1, Math.round(rect.h));
  let ctx = cur.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, rect.x, rect.y, rect.w, rect.h, 0, 0, cur.width, cur.height);

  while (cur.width >= outW * 2 && cur.height >= outH * 2) {
    const next = document.createElement('canvas');
    next.width = Math.max(outW, Math.round(cur.width / 2));
    next.height = Math.max(outH, Math.round(cur.height / 2));
    const nctx = next.getContext('2d');
    nctx.imageSmoothingEnabled = true;
    nctx.imageSmoothingQuality = 'high';
    nctx.drawImage(cur, 0, 0, next.width, next.height);
    cur = next;
  }

  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = true;
  octx.imageSmoothingQuality = 'high';
  octx.fillStyle = '#ffffff';
  octx.fillRect(0, 0, outW, outH);
  octx.drawImage(cur, 0, 0, cur.width, cur.height, 0, 0, outW, outH);
  return out;
}

/* Realne DPI zdjęcia na wydruku przy obecnym kadrze — do ostrzeżenia o jakości. */
function effectiveDpi(rect, photoWmm, photoHmm) {
  const dx = rect.w / (photoWmm / MM_PER_INCH);
  const dy = rect.h / (photoHmm / MM_PER_INCH);
  return Math.min(dx, dy);
}

/* ── obróbka zdjęcia źródłowego ──────────────────────────────────────────
   Z oryginału powstaje "płótno robocze": obrót, lustro, jasność, kontrast
   i opcjonalne wybielenie tła. Kadrowanie działa już na nim. */

const WORK_MAX = 3000;

function buildWork(src, adj) {
  const s = imgSize(src);
  const turned = adj.rotate === 90 || adj.rotate === 270;
  let w = turned ? s.h : s.w;
  let h = turned ? s.w : s.h;

  const shrink = Math.min(1, WORK_MAX / Math.max(w, h));
  w = Math.round(w * shrink);
  h = Math.round(h * shrink);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((adj.rotate * Math.PI) / 180);
  if (adj.mirror) ctx.scale(-1, 1);
  const dw = (turned ? h : w);
  const dh = (turned ? w : h);
  ctx.drawImage(src, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();

  const needsPixels = adj.brightness !== 0 || adj.contrast !== 0 || adj.whiten;
  if (!needsPixels) return canvas;

  const data = ctx.getImageData(0, 0, w, h);
  if (adj.brightness !== 0 || adj.contrast !== 0) applyLevels(data, adj.brightness, adj.contrast);
  if (adj.whiten) whitenBackground(data, adj.tolerance);
  ctx.putImageData(data, 0, 0);
  return canvas;
}

function applyLevels(imageData, brightness, contrast) {
  const d = imageData.data;
  const c = contrast * 2.55;
  const f = (259 * (c + 255)) / (255 * (259 - c));
  const b = brightness * 2.55;
  const lut = new Uint8ClampedArray(256);
  for (let i = 0; i < 256; i++) lut[i] = f * (i - 128) + 128 + b;
  for (let i = 0; i < d.length; i += 4) {
    d[i] = lut[d[i]];
    d[i + 1] = lut[d[i + 1]];
    d[i + 2] = lut[d[i + 2]];
  }
}

/* Wybielanie tła: zalewanie od krawędzi kadru kolorem zbliżonym do ściany.
   Liczy się spójność obszaru, więc jasna koszula w środku zdjęcia zostaje nietknięta. */
function whitenBackground(imageData, tolerance) {
  const { width: w, height: h, data: d } = imageData;
  const px = w * h;

  /* kolor odniesienia z ramki wokół zdjęcia */
  let rs = 0, gs = 0, bs = 0, n = 0;
  const sampleEdge = (x, y) => {
    const i = (y * w + x) * 4;
    rs += d[i]; gs += d[i + 1]; bs += d[i + 2]; n++;
  };
  const stepX = Math.max(1, Math.floor(w / 120));
  const stepY = Math.max(1, Math.floor(h / 120));
  for (let x = 0; x < w; x += stepX) { sampleEdge(x, 0); sampleEdge(x, h - 1); }
  for (let y = 0; y < h; y += stepY) { sampleEdge(0, y); sampleEdge(w - 1, y); }
  const rr = rs / n, rg = gs / n, rb = bs / n;

  const limit = Math.pow(8 + tolerance * 0.9, 2) * 3;

  const mask = new Uint8Array(px);
  const stack = new Int32Array(px);
  let top = 0;

  const push = (i) => {
    if (mask[i]) return;
    const o = i * 4;
    const dr = d[o] - rr, dg = d[o + 1] - rg, db = d[o + 2] - rb;
    if (dr * dr + dg * dg + db * db > limit) return;
    mask[i] = 255;
    stack[top++] = i;
  };

  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }

  while (top > 0) {
    const i = stack[--top];
    const x = i % w;
    const y = (i - x) / w;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (y > 0) push(i - w);
    if (y < h - 1) push(i + w);
  }

  featherMask(mask, w, h);

  for (let i = 0; i < px; i++) {
    const a = mask[i] / 255;
    if (a === 0) continue;
    const o = i * 4;
    d[o] = d[o] + (255 - d[o]) * a;
    d[o + 1] = d[o + 1] + (255 - d[o + 1]) * a;
    d[o + 2] = d[o + 2] + (255 - d[o + 2]) * a;
  }
}

/* Dwa przebiegi rozmycia pudełkowego — krawędź włosów nie wychodzi wtedy nożycami. */
function featherMask(mask, w, h, radius = 2) {
  const tmp = new Uint8Array(mask.length);
  const span = radius * 2 + 1;

  for (let y = 0; y < h; y++) {
    const row = y * w;
    let sum = 0;
    for (let x = -radius; x <= radius; x++) sum += mask[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = sum / span;
      const out = row + Math.min(w - 1, Math.max(0, x - radius));
      const inn = row + Math.min(w - 1, Math.max(0, x + radius + 1));
      sum += mask[inn] - mask[out];
    }
  }

  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = -radius; y <= radius; y++) sum += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      mask[y * w + x] = sum / span;
      const out = Math.min(h - 1, Math.max(0, y - radius)) * w + x;
      const inn = Math.min(h - 1, Math.max(0, y + radius + 1)) * w + x;
      sum += tmp[inn] - tmp[out];
    }
  }
}
