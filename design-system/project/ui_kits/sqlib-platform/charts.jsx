/* charts.jsx — lightweight SVG charts for SQLib (no external chart lib) */

function _scale(data, h, pad) {
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  return v => pad + (h - 2 * pad) * (1 - (v - min) / range);
}

// Multi-series line chart with grid. series: [{data, color, fill}]
function LineChart({ series, height = 220, labels, yFmt }) {
  const W = 800, H = height, padL = 8, padR = 8, padT = 14, padB = 22;
  const all = series.flatMap(s => s.data);
  const min = Math.min(...all), max = Math.max(...all), range = max - min || 1;
  const n = Math.max(...series.map(s => s.data.length));
  const x = i => padL + (W - padL - padR) * (i / (n - 1));
  const y = v => padT + (H - padT - padB) * (1 - (v - min) / range);
  const grids = 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={height} preserveAspectRatio="none" style={{ display: 'block' }}>
      {Array.from({ length: grids + 1 }).map((_, i) => {
        const gy = padT + (H - padT - padB) * (i / grids);
        const val = max - (range * i / grids);
        return (
          <g key={i}>
            <line x1={padL} y1={gy} x2={W - padR} y2={gy} stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
            <text x={W - padR} y={gy - 3} textAnchor="end" fontSize="10" fill="#5D6675" fontFamily="var(--font-mono)">{yFmt ? yFmt(val) : val.toFixed(1)}</text>
          </g>
        );
      })}
      {series.map((s, si) => {
        const pts = s.data.map((v, i) => `${x(i)},${y(v)}`).join(' ');
        const baseY = s.fillTop ? padT : (H - padB);
        const area = `${padL},${baseY} ${pts} ${x(s.data.length - 1)},${baseY}`;
        return (
          <g key={si}>
            {s.fill && <polygon points={area} fill={s.color} opacity="0.10" />}
            <polyline points={pts} fill="none" stroke={s.color} strokeWidth={s.width || 2} strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
}

// Signed bar chart (e.g. monthly IC). China colors: positive red, negative green.
function BarChart({ data, height = 160, labels }) {
  const W = 800, H = height, padT = 10, padB = 20;
  const max = Math.max(...data.map(Math.abs)) || 1;
  const zero = padT + (H - padT - padB) / 2;
  const bw = (W / data.length) * 0.6, gap = (W / data.length) * 0.4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={height} preserveAspectRatio="none" style={{ display: 'block' }}>
      <line x1="0" y1={zero} x2={W} y2={zero} stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
      {data.map((v, i) => {
        const hgt = Math.abs(v) / max * ((H - padT - padB) / 2);
        const xx = i * (bw + gap) + gap / 2;
        const yy = v >= 0 ? zero - hgt : zero;
        return <rect key={i} x={xx} y={yy} width={bw} height={hgt} rx="2"
          fill={v >= 0 ? 'var(--up)' : 'var(--down)'} opacity="0.9" />;
      })}
    </svg>
  );
}

// Donut for allocation. slices: [{label, value, color}]
function Donut({ slices, size = 150, thickness = 18, center }) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const r = size / 2 - thickness / 2, cx = size / 2, cy = size / 2, C = 2 * Math.PI * r;
  let acc = 0;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--bg-4)" strokeWidth={thickness} />
      {slices.map((s, i) => {
        const frac = s.value / total;
        const dash = `${frac * C} ${C}`;
        const off = -acc * C;
        acc += frac;
        return <circle key={i} cx={cx} cy={cy} r={r} fill="none" stroke={s.color} strokeWidth={thickness}
          strokeDasharray={dash} strokeDashoffset={off} transform={`rotate(-90 ${cx} ${cy})`} strokeLinecap="butt" />;
      })}
      {center && <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize="15"
        fill="#EAEEF5" fontFamily="var(--font-mono)" fontWeight="600">{center}</text>}
    </svg>
  );
}

function Sparkline({ data, color, height = 28, fill }) {
  const W = 120, H = height, y = _scale(data, H, 3);
  const x = i => (W) * (i / (data.length - 1));
  const pts = data.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={height} preserveAspectRatio="none" style={{ display: 'block' }}>
      {fill && <polygon points={`0,${H} ${pts} ${W},${H}`} fill={color} opacity="0.12" />}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

// Tiny inline sparkbar for signal strength
function SignalBar({ value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ width: 60, height: 5, borderRadius: 3, background: 'var(--bg-4)', overflow: 'hidden' }}>
        <div style={{ width: (value * 100) + '%', height: '100%', background: value > 0.6 ? 'var(--up)' : value < 0.4 ? 'var(--down)' : 'var(--flat)' }}></div>
      </div>
      <span className="mono" style={{ fontSize: 12, color: 'var(--fg-2)' }}>{value.toFixed(2)}</span>
    </div>
  );
}

Object.assign(window, { LineChart, BarChart, Donut, Sparkline, SignalBar });
