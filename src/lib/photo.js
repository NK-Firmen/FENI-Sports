// Profilbild: ein Ausschnitt des gewählten Fotos wird zu einem kleinen quadratischen JPEG.
// Das Ergebnis (rund 20–40 KB) liegt als Daten-URL direkt im Profil, ohne zusätzlichen Speicherdienst.
export const AVATAR_SIZE = 256;

function stepCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

function release(c) { c.width = 0; c.height = 0; }

// img: geladenes Bild; sx, sy, size: quadratischer Ausschnitt in Bildpunkten des Originals
export function renderAvatar(img, sx, sy, size, out = AVATAR_SIZE) {
  let src = img; let x = sx; let y = sy; let s = size;
  // In Halbierungsschritten verkleinern, damit große Handyfotos sauber und scharf bleiben
  while (s > out * 2) {
    const next = Math.round(s / 2);
    const [c, ctx] = stepCanvas(next);
    ctx.drawImage(src, x, y, s, s, 0, 0, next, next);
    if (src !== img) release(src);
    src = c; x = 0; y = 0; s = next;
  }
  const [c, ctx] = stepCanvas(out);
  ctx.fillStyle = '#26272d';
  ctx.fillRect(0, 0, out, out);
  ctx.drawImage(src, x, y, s, s, 0, 0, out, out);
  if (src !== img) release(src);
  let q = 0.82;
  let url = c.toDataURL('image/jpeg', q);
  while (url.length > 90000 && q > 0.5) { q -= 0.12; url = c.toDataURL('image/jpeg', q); }
  release(c);
  if (!url.startsWith('data:image/jpeg')) throw new Error('Bild konnte nicht umgewandelt werden');
  return url;
}
