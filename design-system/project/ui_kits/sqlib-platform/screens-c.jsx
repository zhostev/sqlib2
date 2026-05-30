/* screens-c.jsx — Backtest (回测) and Returns / P&L (收益损失) */

/* ---------- Backtest ---------- */
function Backtest({ onOpenRun }) {
  const [model, setModel] = useState('GATs_Alpha360');
  const [strat, setStrat] = useState('TopkDropout');
  const [universe, setUniverse] = useState('CSI 300');
  const [topk, setTopk] = useState(50);
  const [ndrop, setNdrop] = useState(5);
  const [cost, setCost] = useState(5);
  const [runs, setRuns] = useState(BACKTEST_RUNS);
  const [running, setRunning] = useState(false);

  const run = () => {
    setRunning(true);
    const id = 'bt-' + (1043 + runs.filter(r => r.id.startsWith('bt-104')).length);
    const pending = { id, model, strategy: strat, universe, period: '2018→2023', cost, status: 'running', ann: null, sharpe: null, mdd: null, ran: 'now' };
    setRuns(r => [pending, ...r]);
    setTimeout(() => {
      setRuns(r => r.map(x => x.id === id ? { ...x, status: 'completed', ann: +(15 + Math.random() * 6).toFixed(1), sharpe: +(1.7 + Math.random() * 0.5).toFixed(2), mdd: +(-(6 + Math.random() * 4)).toFixed(1), ran: 'just now' } : x));
      setRunning(false);
    }, 2600);
  };

  return (
    <div>
      <PageHead title="Backtest" sub="回测 · configure & launch a portfolio backtest (qrun)"
        actions={<Btn variant="ghost" icon="file-code">View YAML</Btn>} />
      <div className="grid" style={{ gridTemplateColumns: '360px 1fr' }}>
        {/* Config panel */}
        <Card title="Configuration" meta="qrun">
          <Field label="Forecast Model">
            <Select value={model} onChange={setModel} options={MODELS.map(m => m.name)} />
          </Field>
          <Field label="Strategy">
            <Select value={strat} onChange={setStrat} options={STRATEGIES.map(s => s.id)} />
            <div className="mono" style={{ fontSize: 11, color: 'var(--fg-3)', marginTop: 4 }}>
              {(STRATEGIES.find(s => s.id === strat) || {}).params}
            </div>
          </Field>
          <Field label="Universe">
            <Select value={universe} onChange={setUniverse} options={['CSI 300', 'CSI 500', 'CSI 1000', 'All A-shares']} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Top K"><NumInput value={topk} onChange={setTopk} /></Field>
            <Field label="N Drop"><NumInput value={ndrop} onChange={setNdrop} /></Field>
          </div>
          <Field label="Cost (bps, round-trip)"><NumInput value={cost} onChange={setCost} /></Field>
          <Field label="Period">
            <div style={{ display: 'flex', gap: 8 }}>
              <Pill>2018-01-01</Pill><span style={{ color: 'var(--fg-3)', alignSelf: 'center' }}>→</span><Pill>2023-12-31</Pill>
            </div>
          </Field>
          <Field label="Benchmark"><Pill>SH000300 · CSI 300</Pill></Field>
          <Btn variant="primary" icon={running ? 'loader' : 'play'} onClick={run} style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}>
            {running ? 'Running backtest…' : 'Run Backtest'}
          </Btn>
        </Card>

        {/* Runs history */}
        <Card title="Backtest Runs" meta={runs.length + ' total'} pad={false}>
          <table className="data">
            <thead><tr>
              <th>Run</th><th>Model</th><th>Strategy</th><th>Universe</th>
              <th className="num">Ann.%</th><th className="num">Sharpe</th><th className="num">MaxDD</th><th>Status</th><th></th>
            </tr></thead>
            <tbody>
              {runs.map(r => (
                <tr key={r.id} onClick={() => r.status === 'completed' && onOpenRun(r)}>
                  <td className="tk" style={{ color: 'var(--fg-1)' }}>{r.id}</td>
                  <td className="muted mono" style={{ fontSize: 12 }}>{r.model}</td>
                  <td className="muted">{r.strategy}</td>
                  <td className="muted">{r.universe}</td>
                  <td className="num up">{r.ann != null ? '+' + r.ann.toFixed(1) : '—'}</td>
                  <td className="num" style={{ color: 'var(--fg-1)' }}>{r.sharpe != null ? r.sharpe.toFixed(2) : '—'}</td>
                  <td className="num down">{r.mdd != null ? r.mdd.toFixed(1) : '—'}</td>
                  <td><Chip status={r.status} /></td>
                  <td className="num">{r.status === 'completed' && <Btn variant="ghost" icon="arrow-right" onClick={(e) => { e.stopPropagation(); onOpenRun(r); }}>P&L</Btn>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

function Field({ label, children }) {
  return <div style={{ marginBottom: 14 }}>
    <div style={{ font: 'var(--text-label)', textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--fg-2)', marginBottom: 6 }}>{label}</div>
    {children}
  </div>;
}
function Select({ value, onChange, options }) {
  return <div style={{ position: 'relative' }}>
    <select value={value} onChange={e => onChange(e.target.value)}
      style={{ width: '100%', appearance: 'none', background: 'var(--bg-1)', border: '1px solid var(--line-2)', borderRadius: 'var(--r-md)', padding: '9px 30px 9px 12px', color: 'var(--fg-1)', font: 'var(--text-body-sm)', cursor: 'pointer' }}>
      {options.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
    <span style={{ position: 'absolute', right: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--fg-3)', pointerEvents: 'none', fontSize: 11 }}>▾</span>
  </div>;
}
function NumInput({ value, onChange }) {
  return <input type="number" value={value} onChange={e => onChange(+e.target.value)}
    style={{ width: '100%', background: 'var(--bg-1)', border: '1px solid var(--line-2)', borderRadius: 'var(--r-md)', padding: '9px 12px', color: 'var(--fg-1)', font: 'var(--font-mono)', fontSize: 13 }} />;
}
function Pill({ children }) {
  return <span className="tag" style={{ padding: '7px 11px', fontSize: 12 }}>{children}</span>;
}

/* ---------- Returns / P&L (回测后收益损失展示) ---------- */
function Returns({ run, onBack }) {
  const r = run || BACKTEST_RUNS[0];
  const totalRet = EQUITY[EQUITY.length - 1] - 100;
  const wins = DAILY_PNL.filter(d => d > 0).length;
  const winRate = (wins / DAILY_PNL.length * 100);
  const grossWin = DAILY_PNL.filter(d => d > 0).reduce((a, b) => a + b, 0);
  const grossLoss = Math.abs(DAILY_PNL.filter(d => d < 0).reduce((a, b) => a + b, 0));
  const pf = (grossWin / grossLoss);
  const best = Math.max(...DAILY_PNL), worst = Math.min(...DAILY_PNL);
  const minDD = Math.min(...DRAWDOWN);

  return (
    <div>
      <PageHead title="Returns & P&L" sub={'收益损失 · ' + r.id + ' · ' + r.model + ' · ' + r.universe}
        actions={<><Btn variant="ghost" icon="arrow-left" onClick={onBack}>Back to runs</Btn><Btn variant="secondary" icon="download">Export CSV</Btn></>} />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(6,1fr)', marginBottom: 14 }}>
        <KPI k="Total Return" v={(totalRet >= 0 ? '+' : '') + totalRet.toFixed(1) + '%'} d="▲ net of cost" dir="up" />
        <KPI k="Cum. P&L" v="¥9.84M" d="▲ realized ¥7.2M" dir="up" />
        <KPI k="Win Rate" v={winRate.toFixed(1) + '%'} d={'▲ ' + wins + ' / ' + DAILY_PNL.length + ' days'} dir="up" />
        <KPI k="Profit Factor" v={pf.toFixed(2)} d="gross win / loss" dir="flat" />
        <KPI k="Best / Worst" v={'+' + best.toFixed(1)} d={<span className="down">▼ {worst.toFixed(1)}% worst day</span>} dir="up" />
        <KPI k="Max Drawdown" v={minDD.toFixed(1) + '%'} d="▼ underwater 24d" dir="down" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr', marginBottom: 14 }}>
        <Card title="Equity Curve" meta="indexed to 100 · net of 5bps cost">
          <div style={{ display: 'flex', gap: 18, marginBottom: 8 }}>
            <Legend color="var(--accent)" label="Strategy equity" />
          </div>
          <LineChart height={220} yFmt={v => v.toFixed(0)} series={[{ data: EQUITY, color: 'var(--accent)', fill: true }]} />
        </Card>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', marginBottom: 14 }}>
        <Card title="Daily P&L" meta="last 64 trading days">
          <BarChart data={DAILY_PNL} height={180} />
          <div className="mono" style={{ fontSize: 11, color: 'var(--fg-3)', marginTop: 8 }}>red = gain · green = loss (A-share convention)</div>
        </Card>
        <Card title="Drawdown" meta="underwater %">
          <LineChart height={180} yFmt={v => v.toFixed(0)} series={[{ data: DRAWDOWN, color: 'var(--down)', fillTop: true }]} />
        </Card>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.5fr 1fr' }}>
        <Card title="Trade Log" meta={TRADES.length + ' recent fills'} pad={false}>
          <table className="data">
            <thead><tr><th>Date</th><th>Instrument</th><th>Side</th><th className="num">Qty</th><th className="num">Price</th><th className="num">P&L</th></tr></thead>
            <tbody>
              {TRADES.map((t, i) => (
                <tr key={i}>
                  <td className="muted mono" style={{ fontSize: 12 }}>{t.date}</td>
                  <td><span className="tk">{t.tk}</span> <span className="muted">{t.name}</span></td>
                  <td><span className="tag" style={{ color: t.side === 'buy' ? 'var(--up)' : 'var(--down)' }}>{t.side}</span></td>
                  <td className="num">{t.qty.toLocaleString()}</td>
                  <td className="num">{t.price.toFixed(2)}</td>
                  <td className={'num ' + (t.pnl >= 0 ? 'up' : 'down')}>{t.pnl >= 0 ? '+' : ''}{(t.pnl / 1000).toFixed(1)}k</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Return Attribution" meta="by sector">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            {ATTRIBUTION.map(a => {
              const max = Math.max(...ATTRIBUTION.map(x => Math.abs(x.value)));
              return (
                <div key={a.label} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}>
                  <span className="muted" style={{ width: 84 }}>{a.label}</span>
                  <div style={{ flex: 1, position: 'relative', height: 16 }}>
                    <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, background: 'var(--line-2)' }}></div>
                    <div style={{ position: 'absolute', left: a.value >= 0 ? '50%' : `calc(50% - ${Math.abs(a.value) / max * 50}%)`, top: 3, height: 10, width: `${Math.abs(a.value) / max * 50}%`, background: a.color, borderRadius: 2 }}></div>
                  </div>
                  <span className={'mono ' + (a.value >= 0 ? 'up' : 'down')} style={{ width: 46, textAlign: 'right' }}>{a.value >= 0 ? '+' : ''}{a.value.toFixed(1)}%</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

Object.assign(window, { Backtest, Returns, Field, Select, NumInput, Pill });
