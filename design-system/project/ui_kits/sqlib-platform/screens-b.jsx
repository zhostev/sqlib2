/* screens-b.jsx — Evaluation (Model Management & Training Tasks moved to screens-f.jsx) */

/* ---------- Evaluation ---------- */
function Evaluation() {
  const [view, setView] = useState('Cumulative');
  return (
    <div>
      <PageHead title="Backtest & Evaluation" sub="效果评估 · GATs_Alpha360 · CSI300 · 2018–2023"
        actions={<><Btn variant="secondary" icon="download">Report</Btn><Btn variant="primary" icon="play">Run Backtest</Btn></>} />
      <div className="grid" style={{ gridTemplateColumns: 'repeat(6,1fr)', marginBottom: 14 }}>
        <KPI k="Ann. Return" v="+19.6%" d="▲ excess +9.1%" dir="up" />
        <KPI k="Sharpe" v="2.11" d="IR 1.62" dir="flat" />
        <KPI k="Max DD" v="−7.4%" d="▼ recovery 24d" dir="down" />
        <KPI k="IC" v="0.051" d="Rank IC 0.048" dir="up" />
        <KPI k="Win Rate" v="56.2%" d="▲ 2,841 / 5,052" dir="up" />
        <KPI k="Turnover" v="142%" d="annualized" dir="flat" />
      </div>
      <div className="grid" style={{ gridTemplateColumns: '2fr 1fr' }}>
        <Card title="Performance" meta="2018 → 2023"
          action={<Segmented options={['Cumulative','Excess','Drawdown']} value={view} onChange={setView} />}>
          <div style={{ display: 'flex', gap: 18, marginBottom: 8 }}>
            <Legend color="var(--accent)" label="Strategy" />
            <Legend color="var(--fg-3)" label="CSI 300" />
            <Legend color="var(--up)" label="Excess" />
          </div>
          <LineChart height={250} yFmt={v => v.toFixed(2)} series={
            view === 'Excess'
              ? [{ data: EVAL_GROUPS.excess, color: 'var(--up)', fill: true }]
              : view === 'Drawdown'
              ? [{ data: EVAL_GROUPS.strategy.map((v, i) => v - Math.max(...EVAL_GROUPS.strategy.slice(0, i + 1))), color: 'var(--down)', fill: true }]
              : [
                  { data: EVAL_GROUPS.strategy, color: 'var(--accent)', fill: true },
                  { data: EVAL_GROUPS.bench, color: 'var(--fg-3)', width: 1.5 },
                ]
          } />
        </Card>
        <Card title="Monthly IC" meta="rolling">
          <BarChart data={MONTHLY_IC} height={150} />
          <div style={{ marginTop: 18 }} className="k"></div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <RiskRow label="Information Ratio" value="1.62" />
            <RiskRow label="Sortino Ratio" value="2.94" />
            <RiskRow label="Calmar Ratio" value="2.65" />
            <RiskRow label="Volatility (ann.)" value="11.8%" />
          </div>
        </Card>
      </div>
    </div>
  );
}

function RiskRow({ label, value }) {
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--line-1)', paddingTop: 10, fontSize: 13 }}>
    <span className="muted">{label}</span><span className="mono" style={{ color: 'var(--fg-1)' }}>{value}</span></div>;
}

Object.assign(window, { Evaluation, RiskRow });
