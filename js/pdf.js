/* Minimalny generator PDF: jedna strona o rozmiarze arkusza, z osadzonym JPEG-iem.
   JPEG sam w sobie nie niesie fizycznego rozmiaru — PDF niesie, więc wydruk domowy
   wychodzi co do milimetra. */

function buildPdf(jpegBytes, pxW, pxH, paperWmm, paperHmm) {
  const ptW = (paperWmm / 25.4) * 72;
  const ptH = (paperHmm / 25.4) * 72;

  const objects = [];
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>';
  objects[3] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + fmt(ptW) + ' ' + fmt(ptH) +
    '] /Resources << /XObject << /Im0 5 0 R >> >> /Contents 4 0 R >>';

  const content = 'q ' + fmt(ptW) + ' 0 0 ' + fmt(ptH) + ' 0 0 cm /Im0 Do Q';
  objects[4] = '<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream';

  const imgDict = '<< /Type /XObject /Subtype /Image /Width ' + pxW + ' /Height ' + pxH +
    ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpegBytes.length + ' >>';

  const chunks = [];
  const offsets = [];
  let pos = 0;
  const push = (data) => {
    const bytes = typeof data === 'string' ? strBytes(data) : data;
    chunks.push(bytes);
    pos += bytes.length;
  };

  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  for (let i = 1; i <= 4; i++) {
    offsets[i] = pos;
    push(i + ' 0 obj\n' + objects[i] + '\nendobj\n');
  }

  offsets[5] = pos;
  push('5 0 obj\n' + imgDict + '\nstream\n');
  push(jpegBytes);
  push('\nendstream\nendobj\n');

  const xrefPos = pos;
  let xref = 'xref\n0 6\n0000000000 65535 f \n';
  for (let i = 1; i <= 5; i++) xref += String(offsets[i]).padStart(10, '0') + ' 00000 n \n';
  push(xref);
  push('trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n');

  let total = 0;
  for (const c of chunks) total += c.length;
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of chunks) { out.set(c, o); o += c.length; }
  return new Blob([out], { type: 'application/pdf' });
}

function fmt(n) {
  return (Math.round(n * 100) / 100).toString();
}

function strBytes(s) {
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i) & 0xff;
  return out;
}

function canvasToJpegBytes(canvas, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      blob.arrayBuffer().then((buf) => resolve(new Uint8Array(buf)));
    }, 'image/jpeg', quality);
  });
}
