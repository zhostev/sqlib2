/* app.jsx — SQLib Platform shell + routing */

function App() {
  const [active, setActive] = useState('pool');
  const [universe, setUniverse] = useState('CSI 300');
  const [run, setRun] = useState(null); // selected backtest run for the Returns screen

  const cycleUniverse = () => {
    const opts = ['CSI 300', 'CSI 500', 'CSI 1000', 'All A-shares'];
    setUniverse(u => opts[(opts.indexOf(u) + 1) % opts.length]);
  };

  const openRun = (r) => { setRun(r); setActive('returns'); };

  let Screen;
  if (active === 'pool') Screen = <CapitalPool />;
  else if (active === 'strategy') Screen = <StrategyMgmt />;
  else if (active === 'live') Screen = <LiveTrading />;
  else if (active === 'risk') Screen = <RiskControl />;
  else if (active === 'data') Screen = <DataManagement />;
  else if (active === 'factors') Screen = <FactorLab />;
  else if (active === 'models') Screen = <ModelManagement />;
  else if (active === 'training') Screen = <TrainingTasks />;
  else if (active === 'backtest') Screen = <Backtest onOpenRun={openRun} />;
  else if (active === 'returns') Screen = <Returns run={run} onBack={() => setActive('backtest')} />;
  else if (active === 'evaluation') Screen = <Evaluation />;
  else if (active === 'config') Screen = <ConfigMgmt />;
  else Screen = <CapitalPool />;

  return (
    <div className="app">
      <Sidebar active={active} onNav={setActive} />
      <div className="main">
        <TopBar active={active} universe={universe} onUniverse={cycleUniverse} />
        <div className="content" key={active}>
          {Screen}
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
