/* screens-d.jsx — Strategy (策略管理), Live Trading (实盘交易), Risk Control (风控) */

/* ---------- Strategy Management ---------- */
function StrategyMgmt() {
  const [strats, setStrats] = useState(STRATEGY_LIST);
  const toggle = (name) => setStrats(s => s.map(x => x.name === name
    ? { ...x, status: x.status === 'live' ? 'paused' : 'live' } : x));
  const totalAlloc = strats.reduce((a, s) => a + s.alloc, 0);

  return (
    <div>
      <PageHead title="Strategy Management" sub="策略管理 · capital allocation across live strategies"
        actions={<><Btn variant="secondary" icon="git-compare">Compare</Btn><Btn variant="primary" icon="plus">New Strategy</Btn></>} />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 14 }}>
        <KPI k="Live Strategies" v={strats.filter(s => s.status === 'live').length.toString()} d={'▲ of ' + strats.length + ' total'} dir="up" />
        <KPI k="Allocated" v={totalAlloc + '%'} d={(100 - totalAlloc) + '% reserve'} dir="flat" />
        <KPI k="Blended Sharpe" v="2.04" d="▲ portfolio level" dir="up" />
        <KPI k="Deployed Capital" v="¥42.5M" d="of ¥48.2M NAV" dir="flat" />
      </div>

      <Card title="Strategies" meta={strats.length + ' configured'} pad={false}>
        <table className="data">
          <thead><tr>
            <th>Strategy</th><th>Class</th><th>Model</th><th>Universe</th>
            <th className="num">Alloc</th><th className="num">Capital</th><th className="num">Ann.%</th><th className="num">Sharpe</th>
            <th>Status</th><th></th>
          </tr></thead>
          <tbody>
            {strats.map(s => (
              <tr key={s.name}>
                <td style={{ color: 'var(--fg-1)', fontWeight: 500 }}>{s.name}<span className="muted mono" style={{ fontSize: 11, marginLeft: 7 }}>{s.ver}</span></td>
                <td className="muted mono" style={{ fontSize: 12 }}>{s.cls}</td>
                <td className="muted mono" style={{ fontSize: 12 }}>{s.model}</td>
                <td className="muted">{s.universe}</td>
                <td className="num" style={{ minWidth: 120 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                    <div style={{ width: 56, height: 5, borderRadius: 3, background: 'var(--bg-4)', overflow: 'hidden' }}>
                      <div style={{ width: s.alloc + '%', height: '100%', background: 'var(--accent)' }}></div>
                    </div>
                    <span style={{ width: 30 }}>{s.alloc}%</span>
                  </div>
                </td>
                <td className="num">{s.capital}</td>
                <td className="num up">{s.ann ? '+' + s.ann.toFixed(1) : '—'}</td>
                <td className="num" style={{ color: 'var(--fg-1)' }}>{s.sharpe.toFixed(2)}</td>
                <td><Chip status={s.status === 'live' ? 'running' : s.status === 'paused' ? 'warning' : 'queued'}>{s.status}</Chip></td>
                <td className="num">
                  {s.status !== 'draft'
                    ? <Btn variant="ghost" icon={s.status === 'live' ? 'pause' : 'play'} onClick={() => toggle(s.name)}>{s.status === 'live' ? 'Pause' : 'Resume'}</Btn>
                    : <Btn variant="ghost" icon="rocket">Deploy</Btn>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

/* ---------- Live Trading / Execution ---------- */
function LiveTrading() {
  const [orders, setOrders] = useState(LIVE_ORDERS);
  const [positions, setPositions] = useState(LIVE_POSITIONS);
  const [tick, setTick] = useState(0);
  const [flash, setFlash] = useState({});

  // simulate live price ticks
  useEffect(() => {
    const t = setInterval(() => setTick(x => x + 1), 1800);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (tick === 0) return;
    setPositions(ps => ps.map((p, i) => {
      if ((tick + i) % 3 !== 0) return p;
      const drift = (Math.random() - 0.48) * p.last * 0.004;
      const last = +(p.last + drift).toFixed(2);
      const upnl = Math.round((last - p.avg) * p.qty);
      const upct = +(((last - p.avg) / p.avg) * 100).toFixed(2);
      setFlash(f => ({ ...f, [p.tk]: drift >= 0 ? 'up' : 'down' }));
      return { ...p, last, upnl, upct };
    }));
  }, [tick]);

  const cancel = (id) => setOrders(os => os.map(o => o.id === id ? { ...o, status: 'cancelled' } : o));
  const totalUpnl = positions.reduce((a, p) => a + p.upnl, 0);
  const working = orders.filter(o => o.status === 'working' || o.status === 'partial').length;

  const OSTATUS = { filled: 'completed', partial: 'running', working: 'queued', rejected: 'failed', cancelled: 'queued' };

  return (
    <div>
      <PageHead title="Live Trading" sub="实盘交易 · 订单执行 · real-time positions & order routing"
        actions={<><span className="chip running pulse" style={{ marginRight: 4 }}><span className="d"></span>market open</span><Btn variant="danger" icon="octagon-pause">Halt All</Btn><Btn variant="primary" icon="plus">New Order</Btn></>} />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(5,1fr)', marginBottom: 14 }}>
        <KPI k="Unrealized P&L" v={(totalUpnl >= 0 ? '+¥' : '−¥') + Math.abs(totalUpnl / 1000).toFixed(1) + 'k'} d="▲ intraday" dir={totalUpnl >= 0 ? 'up' : 'down'} />
        <KPI k="Day P&L" v="+¥124.8k" d="▲ +1.34%" dir="up" />
        <KPI k="Working Orders" v={working.toString()} d="2 algos active" dir="flat" />
        <KPI k="Buying Power" v="¥6.04M" d="12.5% cash" dir="flat" />
        <KPI k="Positions" v={positions.length.toString()} d="net long" dir="flat" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr', marginBottom: 14 }}>
        <Card title="Intraday NAV" meta="% from open · live">
          <div style={{ display: 'flex', gap: 18, marginBottom: 8 }}>
            <Legend color="var(--up)" label="Today +1.34%" />
            <span className="mono" style={{ fontSize: 11, color: 'var(--fg-3)', marginLeft: 'auto' }}>09:30 → 15:00 · CST</span>
          </div>
          <LineChart height={150} yFmt={v => (v >= 0 ? '+' : '') + v.toFixed(1)} series={[{ data: INTRADAY, color: 'var(--up)', fill: true }]} />
        </Card>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <Card title="Positions" meta={positions.length + ' open'} pad={false}>
          <table className="data">
            <thead><tr><th>Instrument</th><th className="num">Qty</th><th className="num">Avg</th><th className="num">Last</th><th className="num">uP&L</th></tr></thead>
            <tbody>
              {positions.map(p => (
                <tr key={p.tk}>
                  <td><span className="tk">{p.tk}</span> <span className="muted">{p.name}</span></td>
                  <td className="num">{p.qty.toLocaleString()}</td>
                  <td className="num muted">{p.avg.toFixed(2)}</td>
                  <td className={'num ' + (flash[p.tk] === 'up' ? 'flash-up' : flash[p.tk] === 'down' ? 'flash-down' : '')} style={{ color: 'var(--fg-1)' }}>{p.last.toFixed(2)}</td>
                  <td className={'num ' + (p.upnl > 0 ? 'up' : p.upnl < 0 ? 'down' : 'flat')}>{p.upnl >= 0 ? '+' : ''}{(p.upnl / 1000).toFixed(1)}k <span style={{ fontSize: 11, opacity: .7 }}>({p.upct >= 0 ? '+' : ''}{p.upct.toFixed(2)}%)</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Order Blotter" meta="today" pad={false}>
          <table className="data">
            <thead><tr><th>Time</th><th>Instrument</th><th>Side</th><th className="num">Filled</th><th>Algo</th><th>Status</th><th></th></tr></thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td className="muted mono" style={{ fontSize: 12 }}>{o.time}</td>
                  <td><span className="tk">{o.tk}</span></td>
                  <td><span className="tag" style={{ color: o.side === 'buy' ? 'var(--up)' : 'var(--down)' }}>{o.side}</span></td>
                  <td className="num mono" style={{ fontSize: 12 }}>{o.filled}/{o.qty}</td>
                  <td className="muted">{o.algo}</td>
                  <td><Chip status={OSTATUS[o.status]}>{o.status}</Chip></td>
                  <td className="num">{(o.status === 'working' || o.status === 'partial') && <Btn variant="ghost" icon="x" onClick={() => cancel(o.id)}></Btn>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

/* ---------- Risk Control ---------- */
function RiskControl() {
  const [rules, setRules] = useState(RISK_RULES);
  const toggle = (name) => setRules(r => r.map(x => x.name === name ? { ...x, on: !x.on } : x));
  const breaches = RISK_LIMITS.filter(l => l.status === 'warn').length;
  const SEV = { warning: 'warning', error: 'failed', success: 'completed' };
  const SEV_ICON = { warning: 'triangle-alert', error: 'octagon-x', success: 'circle-check' };
  const SEV_COLOR = { warning: 'var(--status-warning)', error: 'var(--status-error)', success: 'var(--status-success)' };

  return (
    <div>
      <PageHead title="Risk Control" sub="风控 · exposure limits, stop-loss rules & compliance"
        actions={<><Btn variant="secondary" icon="file-text">Risk Report</Btn><Btn variant="primary" icon="shield-check">Run Checks</Btn></>} />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 14 }}>
        <KPI k="Risk Status" v={breaches ? 'Caution' : 'Healthy'} d={breaches ? '▼ ' + breaches + ' near limit' : '▲ all within limits'} dir={breaches ? 'down' : 'up'} />
        <KPI k="Gross Exposure" v="87.5%" d="of 100% limit" dir="flat" />
        <KPI k="VaR (95%, 1d)" v="−1.8%" d="▼ ¥0.87M" dir="down" />
        <KPI k="Active Rules" v={rules.filter(r => r.on).length + '/' + rules.length} d="auto-enforced" dir="flat" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
        <Card title="Exposure & Limits" meta="live utilization">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {RISK_LIMITS.map(l => {
              const ratio = Math.min(100, (l.cur / l.limit) * 100);
              const color = l.status === 'warn' ? 'var(--status-warning)' : ratio > 90 ? 'var(--status-warning)' : 'var(--accent)';
              return (
                <div key={l.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13, gap: 12, whiteSpace: 'nowrap' }}>
                    <span className="muted" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.name}</span>
                    <span className="mono" style={{ color: 'var(--fg-1)' }}>{l.cur}{l.unit} <span style={{ color: 'var(--fg-3)' }}>/ {l.limit}{l.unit}</span></span>
                  </div>
                  <div style={{ height: 6, borderRadius: 3, background: 'var(--bg-4)', overflow: 'hidden', position: 'relative' }}>
                    <div style={{ width: ratio + '%', height: '100%', background: color, transition: 'width .3s' }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Card title="Risk Alerts" meta="today" pad={false}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {RISK_ALERTS.map((a, i) => (
                <div key={i} style={{ display: 'flex', gap: 11, padding: '12px 18px', borderBottom: i < RISK_ALERTS.length - 1 ? '1px solid var(--line-1)' : 0 }}>
                  <Icon name={SEV_ICON[a.sev]} size={16} style={{ color: SEV_COLOR[a.sev], flexShrink: 0, marginTop: 2 }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: 'var(--fg-1)', lineHeight: 1.4 }}>{a.msg}</div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--fg-3)', marginTop: 3 }}>{a.time} · {a.src}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Stop-loss & Rules" pad={false}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {rules.map((r, i) => (
                <div key={r.name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 18px', borderBottom: i < rules.length - 1 ? '1px solid var(--line-1)' : 0 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, color: 'var(--fg-1)' }}>{r.name}</div>
                    <div className="mono" style={{ fontSize: 11, color: 'var(--fg-3)', marginTop: 3 }}>if {r.cond} → {r.action}</div>
                  </div>
                  <button onClick={() => toggle(r.name)} style={{ width: 38, height: 22, borderRadius: 11, border: 0, cursor: 'pointer', background: r.on ? 'var(--accent)' : 'var(--bg-4)', position: 'relative', transition: 'background .2s', flexShrink: 0 }}>
                    <span style={{ position: 'absolute', top: 3, left: r.on ? 19 : 3, width: 16, height: 16, borderRadius: '50%', background: '#fff', transition: 'left .2s' }}></span>
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { StrategyMgmt, LiveTrading, RiskControl });
