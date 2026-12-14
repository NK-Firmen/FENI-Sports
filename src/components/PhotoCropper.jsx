import { useEffect, useRef, useState } from 'preact/hooks';
import { renderAvatar } from '../lib/photo.js';
import { toast } from '../state.js';

// Ausschnitt fürs Profilbild wählen: mit einem Finger verschieben, mit zwei Fingern (oder dem Regler) zoomen
const MAX_ZOOM = 4;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function PhotoCropper({ file, onCancel, onSave }) {
  const [img, setImg] = useState(null);
  const [view] = useState(() => Math.round(Math.max(200, Math.min(320, window.innerWidth - 48))));
  const [pos, setPos] = useState({ z: 1, dx: 0, dy: 0 });
  const [busy, setBusy] = useState(false);
  const boxRef = useRef(null);
  const pointers = useRef(new Map());
  const gesture = useRef(null);
  const posRef = useRef(pos);
  posRef.current = pos;

  useEffect(() => {
    const url = URL.createObjectURL(file);
    const el = new Image();
    let alive = true;
    const fail = () => {
      if (!alive) return;
      toast('Dieses Foto lässt sich nicht öffnen. Bitte ein anderes wählen.');
      onCancel();
    };
    el.onload = () => {
      if (!alive) return;
      if (!el.naturalWidth || !el.naturalHeight) { fail(); return; }
      setImg({ el, url, w: el.naturalWidth, h: el.naturalHeight });
    };
    el.onerror = fail;
    el.src = url;
    const onKey = (e) => { if (e.key === 'Escape') onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => { alive = false; window.removeEventListener('keydown', onKey); URL.revokeObjectURL(url); };
  }, [file]);

  // Das Foto füllt den Ausschnitt immer ganz aus (kein leerer Rand)
  const base = img ? view / Math.min(img.w, img.h) : 1;
  const fit = (p) => {
    const W = img.w * base * p.z; const H = img.h * base * p.z;
    const mx = (W - view) / 2; const my = (H - view) / 2;
    return { z: p.z, dx: clamp(p.dx, -mx, mx), dy: clamp(p.dy, -my, my) };
  };
  // Zoomen um einen Punkt (px, py relativ zur Mitte), der dabei an seiner Stelle bleibt
  const zoomAt = (p, z, px = 0, py = 0) => {
    const nz = clamp(z, 1, MAX_ZOOM);
    const k = nz / p.z;
    return fit({ z: nz, dx: px - (px - p.dx) * k, dy: py - (py - p.dy) * k });
  };
  const local = (e) => {
    const r = boxRef.current.getBoundingClientRect();
    return { x: e.clientX - r.left - view / 2, y: e.clientY - r.top - view / 2 };
  };
  const startGesture = () => {
    const pts = [...pointers.current.values()];
    const start = posRef.current;
    if (pts.length >= 2) {
      const [a, b] = pts;
      gesture.current = { kind: 'pinch', start, dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    } else if (pts.length === 1) {
      gesture.current = { kind: 'drag', start, from: pts[0] };
    } else {
      gesture.current = null;
    }
  };
  const onDown = (e) => {
    if (!img || busy) return;
    e.preventDefault();
    try { boxRef.current.setPointerCapture(e.pointerId); } catch { /* egal */ }
    pointers.current.set(e.pointerId, local(e));
    startGesture();
  };
  const onMove = (e) => {
    if (!pointers.current.has(e.pointerId) || !gesture.current) return;
    pointers.current.set(e.pointerId, local(e));
    const g = gesture.current;
    const pts = [...pointers.current.values()];
    if (g.kind === 'pinch' && pts.length >= 2) {
      const [a, b] = pts;
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const nz = clamp(g.start.z * dist / g.dist, 1, MAX_ZOOM);
      const k = nz / g.start.z;
      setPos(fit({ z: nz, dx: mid.x - (g.mid.x - g.start.dx) * k, dy: mid.y - (g.mid.y - g.start.dy) * k }));
    } else if (g.kind === 'drag' && pts.length === 1) {
      setPos(fit({ z: g.start.z, dx: g.start.dx + pts[0].x - g.from.x, dy: g.start.dy + pts[0].y - g.from.y }));
    }
  };
  const onUp = (e) => {
    if (!pointers.current.delete(e.pointerId)) return;
    startGesture();
  };
  const onWheel = (e) => {
    if (!img) return;
    e.preventDefault();
    const p = local(e);
    setPos((cur) => zoomAt(cur, cur.z * Math.exp(-e.deltaY * 0.0015), p.x, p.y));
  };

  const save = async () => {
    if (!img || busy) return;
    setBusy(true);
    try {
      const s = base * pos.z;
      const left = (view - img.w * s) / 2 + pos.dx;
      const top = (view - img.h * s) / 2 + pos.dy;
      const size = Math.min(view / s, img.w, img.h);
      const sx = clamp(-left / s, 0, img.w - size);
      const sy = clamp(-top / s, 0, img.h - size);
      await onSave(renderAvatar(img.el, sx, sy, size));
    } catch {
      toast('Das Profilbild konnte nicht gespeichert werden.');
      setBusy(false);
    }
  };

  const s = base * pos.z;
  const W = img ? img.w * s : 0;
  const H = img ? img.h * s : 0;
  return (
    <div class="cropper" role="dialog" aria-modal="true" aria-label="Profilbild zuschneiden">
      <div class="cropper-inner">
        <h2 class="h2">Ausschnitt wählen</h2>
        <p class="small muted mt-4">Verschieben und mit zwei Fingern zoomen, bis es passt.</p>
        <div ref={boxRef} class="crop-view mt-16" style={{ width: `${view}px`, height: `${view}px` }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onWheel={onWheel}>
          {img
            ? <img src={img.url} alt="" draggable={false} style={{ width: `${W}px`, height: `${H}px`, left: `${(view - W) / 2 + pos.dx}px`, top: `${(view - H) / 2 + pos.dy}px` }} />
            : <p class="crop-loading small muted">Foto wird geladen …</p>}
          <span class="crop-ring" aria-hidden="true" />
        </div>
        <label for="crop-zoom" class="visually-hidden">Zoom</label>
        <input id="crop-zoom" class="crop-zoom mt-16" type="range" min="1" max={MAX_ZOOM} step="0.01" value={pos.z} disabled={!img || busy}
          onInput={(e) => { const v = Number(e.currentTarget.value); setPos((cur) => zoomAt(cur, v)); }} />
        <div class="row mt-16">
          <button class="btn secondary" onClick={onCancel} disabled={busy}>Abbrechen</button>
          <button class="btn" onClick={save} disabled={!img || busy}>{busy ? 'Speichert …' : 'Übernehmen'}</button>
        </div>
      </div>
    </div>
  );
}
