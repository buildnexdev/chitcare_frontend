/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the charts for the dashboard overview.
 */
import { useState } from 'react';

export const PALETTE = ['#2563eb', '#16a34a', '#f59e0b', '#9333ea', '#ef4444', '#06b6d4', '#ec4899', '#64748b'];

/*
 * This function is used to define the compact type.
*/
export const compact = (value: number) => {
  const abs = Math.abs(value);
  if (abs >= 10000000) return `${(value / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  if (abs >= 100000) return `${(value / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  if (abs >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.round(value));
};

/*
 * This function is used to define the rupees type.
*/
export const rupees = (value: number) =>
  `₹${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(value))}`;

/*
 * This function is used to define the ChartEmpty type.
*/
export function ChartEmpty({ text = 'No data for this period' }: { text?: string }) {
  return <div className="ov-chart-empty">{text}</div>;
}

/*
 * This function is used to define the niceMax type.
*/
const niceMax = (rawMax: number, min = 1) => {
  const max = Math.max(rawMax, min);
  if (max <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(max));
  const n = max / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 8 ? 8 : 10) * pow;
};

/*
 * This function is used to define the thin type.
*/
const thin = (count: number, max = 8) => Math.max(1, Math.ceil(count / max));

/*
 * This function is used to define the AreaProps type.
*/
type AreaProps = {
  data: Array<{ label: string; value: number }>;
  color?: string;
  format?: (value: number) => string;
  height?: number;
};

/*
 * This function is used to define the AreaChart type.
*/
export function AreaChart({ data, color = '#2563eb', format = compact, height = 240 }: AreaProps) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 900;
  const pad = { l: 44, r: 12, t: 12, b: 26 };
  const max = niceMax(Math.max(...data.map((d) => d.value), 0));
  if (data.length === 0 || data.every((d) => d.value === 0)) return <ChartEmpty />;
  const x = (i: number) => pad.l + (data.length === 1 ? (W - pad.l - pad.r) / 2 : (i * (W - pad.l - pad.r)) / (data.length - 1));
  const y = (v: number) => pad.t + (1 - v / max) * (height - pad.t - pad.b);
  const line = data.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(data.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;
  const step = thin(data.length);
  const gid = `ov-grad-${color.replace('#', '')}`;
  return (
    <div className="ov-chart-wrap">
      <svg viewBox={`0 0 ${W} ${height}`} className="ov-svg" role="img" onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.35" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(max * t)} y2={y(max * t)} className="ov-gridline" />
            <text x={pad.l - 6} y={y(max * t) + 3} textAnchor="end" className="ov-axis">{format(max * t)}</text>
          </g>
        ))}
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <g key={`${d.label}-${i}`} onMouseEnter={() => setHover(i)}>
            <rect x={x(i) - 10} y={pad.t} width="20" height={height - pad.t - pad.b} fill="transparent" />
            {(data.length <= 40 && d.value > 0) || hover === i ? (
              <circle cx={x(i)} cy={y(d.value)} r={hover === i ? 4.5 : 2.6} fill="#fff" stroke={color} strokeWidth="2" />
            ) : null}
            {i % step === 0 ? (
              <text x={x(i)} y={height - 8} textAnchor="middle" className="ov-axis">{d.label}</text>
            ) : null}
          </g>
        ))}
        {hover !== null ? (
          <g>
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={y(0)} className="ov-hover-line" />
          </g>
        ) : null}
      </svg>
      {hover !== null ? (
        <div className="ov-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>
          <strong>{data[hover].label}</strong>
          <span>{format(data[hover].value)}</span>
        </div>
      ) : null}
    </div>
  );
}

/*
 * This function is used to define the BarProps type.
*/
type BarProps = {
  data: Array<{ label: string } & Record<string, number | string>>;
  series: Array<{ key: string; label: string; color: string }>;
  format?: (value: number) => string;
  height?: number;
  minMax?: number;
};

/*
 * This function is used to define the BarChart type.
*/
export function BarChart({ data, series, format = compact, height = 240, minMax = 1 }: BarProps) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 900;
  const pad = { l: 38, r: 10, t: 12, b: 26 };
  const values = data.flatMap((d) => series.map((s) => Number(d[s.key] ?? 0)));
  if (data.length === 0 || values.every((v) => v === 0)) return <ChartEmpty />;
  const max = niceMax(Math.max(...values, 0), minMax);
  const slot = (W - pad.l - pad.r) / data.length;
  const barW = Math.min(26, (slot * 0.72) / series.length);
  const y = (v: number) => pad.t + (1 - v / max) * (height - pad.t - pad.b);
  const step = thin(data.length, 10);
  return (
    <div className="ov-chart-wrap">
      <svg viewBox={`0 0 ${W} ${height}`} className="ov-svg" role="img" onMouseLeave={() => setHover(null)}>
        {[0, 0.25, 0.5, 0.75, 1].map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(max * t)} y2={y(max * t)} className="ov-gridline" />
            <text x={pad.l - 6} y={y(max * t) + 3} textAnchor="end" className="ov-axis">{format(max * t)}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.l + slot * i + slot / 2;
          const start = cx - (barW * series.length) / 2;
          return (
            <g key={`${d.label}-${i}`} onMouseEnter={() => setHover(i)}>
              <rect x={pad.l + slot * i} y={pad.t} width={slot} height={height - pad.t - pad.b} fill={hover === i ? 'rgba(37,99,235,0.05)' : 'transparent'} />
              {series.map((s, si) => {
                const v = Number(d[s.key] ?? 0);
                return (
                  <rect
                    key={s.key}
                    x={start + si * barW}
                    y={y(v)}
                    width={Math.max(barW - 2, 2)}
                    height={Math.max(y(0) - y(v), v > 0 ? 2 : 0)}
                    rx="3"
                    fill={s.color}
                  />
                );
              })}
              {i % step === 0 ? <text x={cx} y={height - 8} textAnchor="middle" className="ov-axis">{d.label}</text> : null}
            </g>
          );
        })}
      </svg>
      {hover !== null ? (
        <div className="ov-tip" style={{ left: `${((pad.l + slot * hover + slot / 2) / W) * 100}%` }}>
          <strong>{data[hover].label}</strong>
          {series.map((s) => (
            <span key={s.key}>
              <i style={{ background: s.color }} />
              {s.label}: {format(Number(data[hover][s.key] ?? 0))}
            </span>
          ))}
        </div>
      ) : null}
      <div className="ov-legend">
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

/*
 * This function is used to define the DonutProps type.
*/
type DonutProps = {
  data: Array<{ label: string; value: number }>;
  centerLabel: string;
  centerValue?: string;
  format?: (value: number) => string;
};

/*
 * This function is used to define the DonutChart type.
*/
export function DonutChart({ data, centerLabel, centerValue, format = (v) => String(v) }: DonutProps) {
  const rows = data.filter((d) => d.value > 0);
  const total = rows.reduce((sum, d) => sum + d.value, 0);
  if (total === 0) return <ChartEmpty />;
  const R = 54;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="ov-donut">
      <svg viewBox="0 0 140 140" className="ov-donut-svg" role="img">
        <circle cx="70" cy="70" r={R} fill="none" stroke="#eef2f7" strokeWidth="18" />
        {rows.map((d, i) => {
          const len = (d.value / total) * C;
          const el = (
            <circle
              key={d.label}
              cx="70"
              cy="70"
              r={R}
              fill="none"
              stroke={PALETTE[i % PALETTE.length]}
              strokeWidth="18"
              strokeDasharray={`${Math.max(len - (rows.length > 1 ? 1.5 : 0), 0)} ${C - len}`}
              strokeDashoffset={-offset}
              transform="rotate(-90 70 70)"
            >
              <title>{`${d.label}: ${format(d.value)}`}</title>
            </circle>
          );
          offset += len;
          return el;
        })}
        <text x="70" y="68" textAnchor="middle" className="ov-donut-value">{centerValue ?? format(total)}</text>
        <text x="70" y="84" textAnchor="middle" className="ov-donut-label">{centerLabel}</text>
      </svg>
      <ul className="ov-donut-legend">
        {rows.map((d, i) => (
          <li key={d.label}>
            <i style={{ background: PALETTE[i % PALETTE.length] }} />
            <span>{d.label}</span>
            <b>{format(d.value)}</b>
            <em>{Math.round((d.value / total) * 100)}%</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

/*
 * This function is used to define the HBarProps type.
*/
type HBarProps = {
  data: Array<{ label: string; value: number; note?: string }>;
  format?: (value: number) => string;
  color?: string;
};

/*
 * This function is used to define the HBars type.
*/
export function HBars({ data, format = (v) => String(v), color = '#2563eb' }: HBarProps) {
  if (data.length === 0) return <ChartEmpty />;
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <ul className="ov-hbars">
      {data.map((d, i) => (
        <li key={`${d.label}-${i}`}>
          <div className="ov-hbar-head">
            <span title={d.label}>{d.label}</span>
            <b>{format(d.value)}</b>
          </div>
          <div className="ov-hbar-track">
            <div className="ov-hbar-fill" style={{ width: `${Math.max((d.value / max) * 100, d.value > 0 ? 3 : 0)}%`, background: color }} />
          </div>
          {d.note ? <small>{d.note}</small> : null}
        </li>
      ))}
    </ul>
  );
}
