/* widgets.jsx — shared primitives for the SQLib UI kit */
const { useState, useEffect, useRef, useCallback } = React;

// Lucide icon wrapper — renders <i data-lucide> and lets lucide swap it to svg
function Icon({ name, size = 18, className = '', style = {} }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current && window.lucide) {
      ref.current.innerHTML = '';
      const el = document.createElement('i');
      el.setAttribute('data-lucide', name);
      ref.current.appendChild(el);
      window.lucide.createIcons({ attrs: { width: size, height: size }, nameAttr: 'data-lucide' });
    }
  }, [name, size]);
  return <span ref={ref} className={'icon ' + className} style={{ display: 'inline-flex', width: size, height: size, ...style }} />;
}

function Btn({ variant = 'secondary', icon, children, onClick, style }) {
  return (
    <button className={'btn ' + variant} onClick={onClick} style={style}>
      {icon && <Icon name={icon} size={15} />}{children}
    </button>
  );
}

const STATUS_LABEL = { running: 'running', queued: 'queued', completed: 'completed', failed: 'failed',
  healthy: 'healthy', stale: 'stale', warning: 'attention', production: 'production', staging: 'staging', archived: 'archived' };

function Chip({ status, children }) {
  const cls = ['running','queued','completed','failed','healthy','stale','warning'].includes(status) ? status
    : status === 'production' ? 'success' : status === 'staging' ? 'warning' : status === 'archived' ? 'queued' : status;
  const pulse = status === 'running';
  return (
    <span className={'chip ' + cls + (pulse ? ' pulse' : '')}>
      <span className="d"></span>{children || STATUS_LABEL[status] || status}
    </span>
  );
}

function KPI({ k, v, d, dir }) {
  return (
    <div className="kpi fade-in">
      <div className="k">{k}</div>
      <div className="v">{v}</div>
      <div className={'d ' + (dir || 'flat')}>{d}</div>
    </div>
  );
}

function Card({ title, meta, action, children, style, bodyStyle, pad = true }) {
  return (
    <div className="card fade-in" style={style}>
      {(title || action) && (
        <div className="card-head">
          {title && <h3>{title}</h3>}
          {meta && <span className="meta">{meta}</span>}
          {action && <div style={{ marginLeft: meta ? 12 : 'auto' }}>{action}</div>}
        </div>
      )}
      <div style={pad ? { ...bodyStyle } : bodyStyle} className={pad ? 'card-body' : ''}>{children}</div>
    </div>
  );
}

function ProgressBar({ pct, color }) {
  return <div className="bar-prog"><i style={{ width: pct + '%', background: color || 'var(--accent)' }}></i></div>;
}

function Search({ placeholder, value, onChange }) {
  return (
    <div className="search">
      <Icon name="search" size={15} />
      <input placeholder={placeholder} value={value || ''} onChange={e => onChange && onChange(e.target.value)} />
    </div>
  );
}

function Segmented({ options, value, onChange }) {
  return (
    <div className="seg">
      {options.map(o => (
        <button key={o} className={value === o ? 'on' : ''} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

// signed % formatter with China color (red up / green down)
function pct(n, digits = 2) {
  const cls = n > 0 ? 'up' : n < 0 ? 'down' : 'flat';
  const s = (n > 0 ? '+' : '') + n.toFixed(digits) + '%';
  return <span className={'mono ' + cls}>{s}</span>;
}

Object.assign(window, { Icon, Btn, Chip, KPI, Card, ProgressBar, Search, Segmented, pct });
