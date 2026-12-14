import { useEffect, useRef, useState } from 'preact/hooks';
import { fmtNum, fmtDate } from '../lib/calc.js';

// Einfaches Liniendiagramm: eine Reihe, Gitter dezent, letzter Wert beschriftet, Antippen zeigt Wert und Datum.
export function LineChart({ points, unit = 'kg', height = 170 }) {
  const ref = useRef(null);
  const [width, setWidth] = useState(316);
  const [active, setActive] = useState(null);
  useEffect(() => {
    if (!ref.current) return undefined;
    const ro = new ResizeObserver((entries) => setWidth(Math.max(200, Math.round(entries[0].contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  if (!points.length) return <div ref={ref} class="empty">Noch keine Daten für diese Übung.</div>;

  const left = 30; const right = 10; const top = 22; const bottom = 24;
  const ys = points.map((p) => p.y);
  let min = Math.min(...ys); let max = Math.max(...ys);
  if (min === max) { min -= 2; max += 2; }
  const pad = (max - min) * 0.15; min -= pad; max += pad;
  const step = niceStep((max - min) / 3);
  const ticks = [];
  for (let v = Math.ceil(min / step) * step; v <= max; v += step) ticks.push(+v.toFixed(2));
  const W = width; const H = height;
  const x = (i) => (points.length === 1 ? left + (W - left - right) / 2 : left + (i * (W - left - right)) / (points.length - 1));
  const y = (v) => top + ((max - v) * (H - top - bottom)) / (max - min);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.y).toFixed(1)}`).join(' ');
  const area = `${line} L${x(points.length - 1).toFixed(1)} ${H - bottom} L${x(0).toFixed(1)} ${H - bottom} Z`;
  const last = points[points.length - 1];
  const lastI = points.length - 1;
  const mid = Math.floor(lastI / 2);
  const shown = active ?? null;

  function pick(evt) {
    const rect = ref.current.getBoundingClientRect();
    const px = (evt.touches ? evt.touches[0].clientX : evt.clientX) - rect.left;
    let best = 0; let dist = Infinity;
    points.forEach((p, i) => { const d = Math.abs(x(i) - px); if (d < dist) { dist = d; best = i; } });
    setActive(best);
  }

  return (
    <div class="chart-wrap" ref={ref} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setActive(null)}>
      <svg role="img" aria-label={`Verlauf von ${fmtNum(points[0].y)} auf ${fmtNum(last.y)} ${unit}`} width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', touchAction: 'pan-y' }}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={left - 4} x2={W - right} y1={y(t)} y2={y(t)} stroke="#2c2e35" stroke-width="1" />
            <text x="0" y={y(t) + 4} fill="#8e929c" font-size="12">{fmtNum(t)}</text>
          </g>
        ))}
        <path d={area} fill="#e30613" fill-opacity="0.12" />
        <path d={line} fill="none" stroke="#e30613" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        {points.length < 30 && points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.y)} r={i === lastI ? 5 : 3} fill="#e30613" stroke="#1b1c21" stroke-width="2" />)}
        {shown === null && <text x={Math.min(x(lastI), W - right)} y={Math.max(12, y(last.y) - 12)} text-anchor="end" fill="#fff" font-size="13" font-weight="700">{fmtNum(last.y)} {unit}</text>}
        {shown !== null && <line x1={x(shown)} x2={x(shown)} y1={top - 6} y2={H - bottom} stroke="#a9acb5" stroke-width="1" stroke-dasharray="3 3" />}
        <text x={x(0)} y={H - 4} fill="#8e929c" font-size="12">{fmtDate(points[0].t)}</text>
        {lastI > 3 && <text x={x(mid)} y={H - 4} text-anchor="middle" fill="#8e929c" font-size="12">{fmtDate(points[mid].t)}</text>}
        {lastI > 0 && <text x={x(lastI)} y={H - 4} text-anchor="end" fill="#8e929c" font-size="12">{fmtDate(last.t)}</text>}
      </svg>
      {shown !== null && (
        <div class="chart-tip" style={{ left: `${Math.min(Math.max(x(shown), 50), W - 50)}px` }}>
          {fmtNum(points[shown].y)} {unit} · {fmtDate(points[shown].t)}
        </div>
      )}
    </div>
  );
}

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw || 1));
  const n = raw / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return m * p;
}
