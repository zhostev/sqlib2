/* screens-a.jsx — Capital Pool, Data Management, Factor Lab */

function PageHead({ title, sub, actions }) {
  return (
    <div className="page-head">
      <div>
        <h1>{title}</h1>
        <div className="sub">{sub}</div>
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
}

/* ---------- Capital Pool ---------- */
function CapitalPool() {
  const [sel, setSel] = useState('SH600519');
  const slices = [
    { label: 'Consumer', value: 28, color: 'var(--accent)' },
    { label: 'Financials', value: 22, color: 'var(--cyan)' },
    { label: 'Industrials', value: 18, color: 'var(--up)' },
    { label: 'Materials', value: 14, color: 'var(--gpu)' },
    { label: 'Cash', value: 18, color: 'var(--bg-4)' },
  ];
  return (
    <div>
      <PageHead title="Capital Pool" sub="资金池 · CSI 300 universe · rebalanced daily 09:30"
        actions={<><Btn variant="ghost" icon="download">Export</Btn><Btn variant="primary" icon="refresh-cw">Rebalance</Btn></>} />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(6,1fr)', marginBottom: 14 }}>
        {KPIS.map(k => <KPI key={k.k} {...k} />)}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '2fr 1fr', marginBottom: 14 }}>
        <Card title="Net Asset Value" meta="180d · indexed"
          action={<Segmented options={['30d','90d','180d','1y']} value="180d" onChange={() => {}} />}>
          <div style={{ display: 'flex', gap: 18, marginBottom: 8 }}>
            <Legend color="var(--accent)" label="Strategy NAV" />
            <Legend color="var(--fg-3)" label="CSI 300" />
          </div>
          <LineChart height={240} yFmt={v => v.toFixed(0)} series={[
            { data: NAV_CURVE, color: 'var(--accent)', fill: true },
            { data: BENCH_CURVE, color: 'var(--fg-3)', width: 1.5 },
          ]} />
        </Card>
        <Card title="Allocation" meta="by sector">
          <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Donut slices={slices} center="82%" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
              {slices.map(s => (
                <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span style={{ width: 9, height: 9, borderRadius: 2, background: s.color }}></span>
                  <span className="muted">{s.label}</span>
                  <span className="mono" style={{ marginLeft: 'auto' }}>{s.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <Card title="Holdings" meta={HOLDINGS.length + ' positions'} pad={false}
        action={<Search placeholder="Filter…" />}>
        <table className="data">
          <thead><tr>
            <th>Instrument</th><th>Name</th><th className="num">Last</th><th className="num">Chg%</th>
            <th className="num">Weight</th><th>Signal</th>
          </tr></thead>
          <tbody>
            {HOLDINGS.map(h => (
              <tr key={h.tk} className={sel === h.tk ? 'sel' : ''} onClick={() => setSel(h.tk)}>
                <td className="tk">{h.tk}</td>
                <td>{h.name}</td>
                <td className="num">{h.last.toFixed(2)}</td>
                <td className="num">{pct(h.chg)}</td>
                <td className="num">{h.w.toFixed(1)}%</td>
                <td><SignalBar value={h.sig} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function Legend({ color, label }) {
  return <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--fg-2)' }}>
    <span style={{ width: 14, height: 3, borderRadius: 2, background: color }}></span>{label}</span>;
}

/* ---------- Data Management ---------- */
function DataManagement() {
  const [data, setData] = useState(DATASETS);
  const [busy, setBusy] = useState(null);
  const refresh = (name) => {
    setBusy(name);
    setTimeout(() => {
      setData(d => d.map(x => x.name === name ? { ...x, health: 'healthy', gaps: 0, updated: 'just now' } : x));
      setBusy(null);
    }, 1600);
  };
  return (
    <div>
      <PageHead title="Data Management" sub="数据管理 · market data sources & health checks"
        actions={<><Btn variant="secondary" icon="settings">Configure</Btn><Btn variant="primary" icon="plus">Add Source</Btn></>} />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 14 }}>
        <KPI k="Instruments" v="4,812" d="CSI 300 / 500 / 1000" dir="flat" />
        <KPI k="Total Storage" v="97.3 GB" d="binary qlib format" dir="flat" />
        <KPI k="Last Sync" v="2m ago" d="▲ healthy · 0 gaps" dir="up" />
        <KPI k="Coverage" v="2008→24" d="16y daily · 6y 1-min" dir="flat" />
      </div>

      <Card title="Data Sources" pad={false}
        action={<Btn variant="ghost" icon="heart-pulse">Run Health Check</Btn>}>
        <table className="data">
          <thead><tr>
            <th>Dataset</th><th>Region</th><th>Freq</th><th className="num">Instruments</th>
            <th>Range</th><th className="num">Size</th><th>Health</th><th className="num">Updated</th><th></th>
          </tr></thead>
          <tbody>
            {data.map(d => (
              <tr key={d.name}>
                <td className="tk" style={{ color: 'var(--fg-1)' }}>{d.name}</td>
                <td><span className="tag">{d.region}</span></td>
                <td className="muted">{d.freq}</td>
                <td className="num">{d.inst.toLocaleString()}</td>
                <td className="muted mono" style={{ fontSize: 12 }}>{d.range}</td>
                <td className="num">{d.size}</td>
                <td><Chip status={busy === d.name ? 'running' : d.health}>{busy === d.name ? 'checking' : (d.health === 'warning' ? d.gaps + ' gaps' : d.health)}</Chip></td>
                <td className="num muted" style={{ fontSize: 12 }}>{d.updated}</td>
                <td className="num"><Btn variant="ghost" icon="refresh-cw" onClick={() => refresh(d.name)}>{busy === d.name ? '' : 'Sync'}</Btn></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ---------- Factor Lab ---------- */
function FactorLab() {
  const [sel, setSel] = useState(FACTORS[0]);
  return (
    <div>
      <PageHead title="Factor Lab" sub="特征管理 · Alpha158 / Alpha360 expression library"
        actions={<><Btn variant="secondary" icon="git-compare">Compare</Btn><Btn variant="primary" icon="plus">New Factor</Btn></>} />
      <div className="grid" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
        <Card title="Factors" meta={FACTORS.length + ' · Alpha158'} pad={false}>
          <table className="data">
            <thead><tr><th>Factor</th><th>Category</th><th className="num">IC</th><th className="num">IR</th><th className="num">Cov%</th></tr></thead>
            <tbody>
              {FACTORS.map(f => (
                <tr key={f.name} className={sel.name === f.name ? 'sel' : ''} onClick={() => setSel(f)}>
                  <td className="tk" style={{ color: 'var(--fg-1)' }}>{f.name}</td>
                  <td><span className="tag">{f.cat}</span></td>
                  <td className="num up">{f.ic.toFixed(3)}</td>
                  <td className="num">{f.ir.toFixed(2)}</td>
                  <td className="num muted">{f.cov}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title={sel.name} meta={sel.cat}>
          <div className="k" style={{ font: 'var(--text-label)', textTransform: 'uppercase', color: 'var(--fg-2)', letterSpacing: '.04em' }}>Expression</div>
          <pre style={{ font: 'var(--text-mono)', background: 'var(--bg-1)', border: '1px solid var(--line-1)', borderRadius: 'var(--r-md)', padding: 12, margin: '8px 0 16px', color: 'var(--cyan)', whiteSpace: 'pre-wrap', overflow: 'auto' }}>{sel.expr}</pre>
          <div style={{ display: 'flex', gap: 24, marginBottom: 16 }}>
            <Stat label="IC" value={sel.ic.toFixed(3)} cls="up" />
            <Stat label="Rank IR" value={sel.ir.toFixed(2)} />
            <Stat label="Coverage" value={sel.cov + '%'} />
          </div>
          <div className="k" style={{ font: 'var(--text-label)', textTransform: 'uppercase', color: 'var(--fg-2)', letterSpacing: '.04em', marginBottom: 8 }}>Monthly IC</div>
          <BarChart data={MONTHLY_IC} height={120} />
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value, cls }) {
  return <div><div style={{ font: 'var(--text-label)', textTransform: 'uppercase', color: 'var(--fg-2)', letterSpacing: '.04em' }}>{label}</div>
    <div className={'mono ' + (cls || '')} style={{ fontSize: 22, fontWeight: 600, marginTop: 4, color: cls ? '' : 'var(--fg-1)' }}>{value}</div></div>;
}

Object.assign(window, { PageHead, CapitalPool, DataManagement, FactorLab, Stat, Legend });
