/* Układanie zdjęć na arkuszu — wszystko liczone w milimetrach, dopiero render przelicza na piksele. */

function gridFor(paperW, paperH, pw, ph, gap, margin) {
  const availW = paperW - 2 * margin;
  const availH = paperH - 2 * margin;
  if (pw > availW || ph > availH) return { cols: 0, rows: 0, count: 0, pw, ph };
  const cols = Math.floor((availW + gap) / (pw + gap));
  const rows = Math.floor((availH + gap) / (ph + gap));
  return { cols, rows, count: cols * rows, pw, ph };
}

/* Sprawdza oba ustawienia papieru i oba obroty zdjęcia, wybiera wariant mieszczący najwięcej. */
function bestLayout(paper, photoW, photoH, gap, margin, allowRotate) {
  const paperOptions = [
    { w: paper.w, h: paper.h, landscape: false },
    { w: paper.h, h: paper.w, landscape: true },
  ];
  const rotations = allowRotate ? [false, true] : [false];

  let best = null;
  for (const p of paperOptions) {
    for (const rot of rotations) {
      const pw = rot ? photoH : photoW;
      const ph = rot ? photoW : photoH;
      const g = gridFor(p.w, p.h, pw, ph, gap, margin);
      const cand = { ...g, paperW: p.w, paperH: p.h, landscape: p.landscape, rotated: rot };
      if (!best || cand.count > best.count) best = cand;
    }
  }
  return best;
}

/* Pozycje lewego górnego rogu każdego zdjęcia (w mm), siatka wyśrodkowana na arkuszu. */
function slotPositions(layout, howMany) {
  const gapX = layout.gap;
  const blockW = layout.cols * layout.pw + (layout.cols - 1) * gapX;
  const blockH = layout.rows * layout.ph + (layout.rows - 1) * gapX;
  const startX = (layout.paperW - blockW) / 2;
  const startY = (layout.paperH - blockH) / 2;
  const out = [];
  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      if (out.length >= howMany) return out;
      out.push({ x: startX + c * (layout.pw + gapX), y: startY + r * (layout.ph + gapX) });
    }
  }
  return out;
}

/* Rysuje gotowy arkusz na podanym canvasie.
   opts: { layout, count, tile, marks, ruler, dpi } — tile to canvas pojedynczego zdjęcia. */
function drawSheet(canvas, opts) {
  const { layout, count, tile, marks, ruler, dpi } = opts;
  const scale = dpi / 25.4; // px na mm
  canvas.width = Math.round(layout.paperW * scale);
  canvas.height = Math.round(layout.paperH * scale);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const positions = slotPositions(layout, count);
  const pwPx = layout.pw * scale;
  const phPx = layout.ph * scale;

  for (const pos of positions) {
    const x = pos.x * scale;
    const y = pos.y * scale;
    if (layout.rotated) {
      ctx.save();
      ctx.translate(x + pwPx, y);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(tile, 0, 0, phPx, pwPx);
      ctx.restore();
    } else {
      ctx.drawImage(tile, x, y, pwPx, phPx);
    }
  }

  if (marks) {
    ctx.strokeStyle = '#b9b9b9';
    ctx.lineWidth = Math.max(1, 0.15 * scale);
    for (const pos of positions) {
      ctx.strokeRect(pos.x * scale, pos.y * scale, pwPx, phPx);
    }
  }

  if (ruler) drawRuler(ctx, layout, scale, positions);
  return canvas;
}

/* Linijka kontrolna 50 mm — po wydruku sprawdzasz ją zwykłą linijką
   i od razu wiesz, czy kiosk nie przeskalował pliku. */
function drawRuler(ctx, layout, scale, positions) {
  if (!positions.length) return;
  const last = positions[positions.length - 1];
  const freeBelow = layout.paperH - (last.y + layout.ph);
  if (freeBelow < 9) return;

  const len = 50;
  if (len + 8 > layout.paperW) return;
  const y = (last.y + layout.ph + freeBelow / 2) * scale;
  const x0 = ((layout.paperW - len) / 2) * scale;
  const x1 = ((layout.paperW + len) / 2) * scale;

  ctx.strokeStyle = '#9a9a9a';
  ctx.lineWidth = Math.max(1, 0.2 * scale);
  ctx.beginPath();
  ctx.moveTo(x0, y);
  ctx.lineTo(x1, y);
  for (let mm = 0; mm <= len; mm += 10) {
    const x = x0 + mm * scale;
    ctx.moveTo(x, y - 1.2 * scale);
    ctx.lineTo(x, y + 1.2 * scale);
  }
  ctx.stroke();

  const fs = Math.max(6, 2.4 * scale);
  ctx.fillStyle = '#9a9a9a';
  ctx.font = fs + 'px -apple-system, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('50 mm — kontrola skali', (layout.paperW / 2) * scale, y + 1.8 * scale);
}
