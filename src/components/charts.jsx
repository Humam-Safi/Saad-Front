// Lightweight SVG charts in the brand palette (no chart library).
import { useEffect, useMemo, useRef, useState } from 'react';
import { compact, num } from '../lib/format.js';

const H = 240;

/** Width of an element in CSS pixels, so the SVG draws at 1:1 and text keeps its size. */
function useWidth(ref, fallback = 720) {
  const [w, setW] = useState(fallback);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}
const PAD = { top: 16, right: 12, bottom: 28, left: 48 };

function niceMax(v) {
  if (v <= 0) return 1;
  const p = 10 ** Math.floor(Math.log10(v));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/**
 * Line/area chart for a time series.
 * series: [{ key, label, color, area?, dashed? }], data: [{ period, [key]: number }]
 * scale: data unit → displayed unit, so the axis gets round numbers in the displayed unit.
 * format / formatTick receive values in the data unit.
 */
export function LineChart({ data, series, height = H, formatLabel = (p) => p.slice(5), scale = 1, format = num, formatTick = compact }) {
  const ref = useRef(null);
  const boxRef = useRef(null);
  const W = useWidth(boxRef);
  const [hover, setHover] = useState(null);
  const { max, min, pts } = useMemo(() => {
    const values = data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0));
    const mx = niceMax(Math.max(0, ...values) * scale) / scale;
    const mn = Math.min(0, ...values);
    const mnNice = mn < 0 ? -niceMax(-mn * scale) / scale : 0;
    const innerW = W - PAD.left - PAD.right;
    const innerH = height - PAD.top - PAD.bottom;
    const x = (i) => PAD.left + (data.length <= 1 ? innerW / 2 : (i / (data.length - 1)) * innerW);
    const y = (v) => PAD.top + innerH - ((v - mnNice) / (mx - mnNice)) * innerH;
    const p = series.map((s) => data.map((d, i) => [x(i), y(Number(d[s.key]) || 0)]));
    return { max: mx, min: mnNice, pts: p, x, y, innerH };
  }, [data, series, height, W, scale]);

  if (!data.length) return <div className="chart-empty">لا توجد بيانات</div>;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => min + (max - min) * f);
  const yOf = (v) => PAD.top + (height - PAD.top - PAD.bottom) * (1 - (v - min) / (max - min));
  const labelEvery = Math.ceil(data.length / Math.max(3, Math.floor(W / 90)));

  const onMove = (e) => {
    const rect = ref.current.getBoundingClientRect();
    const rel = ((e.clientX - rect.left) / rect.width) * W;
    const innerW = W - PAD.left - PAD.right;
    let i = Math.round(((rel - PAD.left) / innerW) * (data.length - 1));
    i = Math.max(0, Math.min(data.length - 1, i));
    setHover(i);
  };

  return (
    <div className="chart" dir="ltr" ref={boxRef}>
      <svg ref={ref} viewBox={`0 0 ${W} ${height}`} width={W} height={height} className="chart-svg" onMouseMove={onMove} onMouseLeave={() => setHover(null)}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`g-${s.key}`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity="0.28" />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={yOf(t)} y2={yOf(t)} className="chart-grid" />
            <text x={PAD.left - 8} y={yOf(t) + 4} className="chart-axis" textAnchor="end">
              {formatTick(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) =>
          i % labelEvery === 0 || i === data.length - 1 ? (
            <text key={d.period} x={pts[0][i][0]} y={height - 8} className="chart-axis" textAnchor="middle">
              {formatLabel(d.period)}
            </text>
          ) : null,
        )}
        {series.map((s, si) => {
          const line = pts[si].map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
          const base = yOf(Math.max(min, 0));
          return (
            <g key={s.key}>
              {s.area && <path d={`${line} L${pts[si].at(-1)[0]},${base} L${pts[si][0][0]},${base} Z`} fill={`url(#g-${s.key})`} />}
              <path d={line} fill="none" stroke={s.color} strokeWidth="2.2" strokeDasharray={s.dashed ? '5 5' : undefined} strokeLinejoin="round" strokeLinecap="round" />
            </g>
          );
        })}
        {hover !== null && (
          <g>
            <line x1={pts[0][hover][0]} x2={pts[0][hover][0]} y1={PAD.top} y2={height - PAD.bottom} className="chart-cursor" />
            {series.map((s, si) => (
              <circle key={s.key} cx={pts[si][hover][0]} cy={pts[si][hover][1]} r="4" fill="#fff" stroke={s.color} strokeWidth="2" />
            ))}
          </g>
        )}
      </svg>
      {hover !== null && (
        <div className="chart-tip" style={{ left: `${(pts[0][hover][0] / W) * 100}%` }}>
          <strong>{data[hover].period}</strong>
          {series.map((s) => (
            <span key={s.key}>
              <i style={{ background: s.color }} />
              {s.label}: {format(data[hover][s.key])}
            </span>
          ))}
        </div>
      )}
      <div className="chart-legend" dir="rtl">
        {series.map((s) => (
          <span key={s.key}>
            <i style={{ background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Horizontal bars: items [{ label, value, sub? }] */
export function BarList({ items, format = num, color = 'var(--green-700)' }) {
  const max = Math.max(1, ...items.map((i) => Number(i.value) || 0));
  if (!items.length) return <div className="chart-empty">لا توجد بيانات</div>;
  return (
    <ul className="barlist">
      {items.map((it) => (
        <li key={it.label}>
          <div className="barlist-row">
            <span className="barlist-label">{it.label}</span>
            <span className="barlist-value">{format(it.value)}</span>
          </div>
          <div className="barlist-track">
            <div className="barlist-fill" style={{ width: `${(Number(it.value) / max) * 100}%`, background: color }} />
          </div>
          {it.sub && <span className="barlist-sub">{it.sub}</span>}
        </li>
      ))}
    </ul>
  );
}

const PALETTE = ['#384c40', '#b08d57', '#c8553d', '#6f8f7a', '#d9c7a0', '#25332b'];

/** Donut chart: items [{ label, value }] */
export function Donut({ items, size = 168, format = num, formatTotal = compact, centerLabel }) {
  const total = items.reduce((s, i) => s + (Number(i.value) || 0), 0);
  const r = 62;
  const c = 2 * Math.PI * r;
  let offset = 0;
  if (!total) return <div className="chart-empty">لا توجد بيانات</div>;
  return (
    <div className="donut">
      <svg viewBox="0 0 160 160" width={size} height={size}>
        <circle cx="80" cy="80" r={r} fill="none" stroke="var(--line)" strokeWidth="18" />
        {items.map((it, idx) => {
          const len = (Number(it.value) / total) * c;
          const el = (
            <circle
              key={it.label}
              cx="80"
              cy="80"
              r={r}
              fill="none"
              stroke={PALETTE[idx % PALETTE.length]}
              strokeWidth="18"
              strokeDasharray={`${len} ${c - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 80 80)"
            />
          );
          offset += len;
          return el;
        })}
        <text x="80" y="76" textAnchor="middle" className="donut-total">
          {formatTotal(total)}
        </text>
        <text x="80" y="96" textAnchor="middle" className="donut-caption">
          {centerLabel}
        </text>
      </svg>
      <ul className="donut-legend">
        {items.map((it, idx) => (
          <li key={it.label}>
            <i style={{ background: PALETTE[idx % PALETTE.length] }} />
            <span>{it.label}</span>
            <strong>{format(it.value)}</strong>
            <em>{Math.round((Number(it.value) / total) * 100)}%</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tiny sparkline for KPI tiles. */
export function Sparkline({ values, color = 'currentColor', width = 96, height = 28 }) {
  if (!values?.length) return null;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const pts = values.map((v, i) => [values.length === 1 ? width / 2 : (i / (values.length - 1)) * width, height - ((v - min) / (max - min || 1)) * (height - 4) - 2]);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="sparkline">
      <path d={pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
