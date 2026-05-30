/* shell.jsx — Sidebar, TopBar, and app frame */

const NAV = [
  { group: 'Trading' },
  { id: 'pool', label: 'Capital Pool', cn: '资金池', icon: 'wallet' },
  { id: 'strategy', label: 'Strategies', cn: '策略管理', icon: 'layers' },
  { id: 'live', label: 'Live Trading', cn: '实盘交易', icon: 'radio', badge: '2' },
  { id: 'risk', label: 'Risk Control', cn: '风控', icon: 'shield' },
  { group: 'Research' },
  { id: 'data', label: 'Data', cn: '数据管理', icon: 'database' },
  { id: 'factors', label: 'Factor Lab', cn: '特征管理', icon: 'function-square' },
  { id: 'models', label: 'Models', cn: '模型管理', icon: 'box', badge: '5' },
  { id: 'training', label: 'Training', cn: '训练任务', icon: 'cpu', badge: '2' },
  { group: 'Backtest' },
  { id: 'backtest', label: 'Backtest', cn: '回测', icon: 'history' },
  { id: 'returns', label: 'Returns & P&L', cn: '收益损失', icon: 'trending-up' },
  { id: 'evaluation', label: 'Evaluation', cn: '效果评估', icon: 'line-chart' },
  { group: 'System' },
  { id: 'config', label: 'Config', cn: '配置管理', icon: 'sliders-horizontal' },
];

function Sidebar({ active, onNav }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <img src="../../assets/logo-mark.svg" alt="" />
        <span className="wm">SQ<b>Lib</b></span>
      </div>
      {NAV.map((item, i) => item.group
        ? <div className="nav-group" key={'g' + i}>{item.group}</div>
        : (
          <div key={item.id} className={'nav-item' + (active === item.id ? ' active' : '')} onClick={() => onNav(item.id)}>
            <Icon name={item.icon} size={17} />
            <span>{item.label}</span>
            {item.badge && <span className="badge">{item.badge}</span>}
          </div>
        )
      )}
      <div className="spacer"></div>
      <div className="gpu-widget">
        <div className="top"><Icon name="cpu" size={13} /><span>GPU 0 · A100</span></div>
        <div className="val">84% · 23.1 / 24 GB</div>
        <div className="meter"><i style={{ width: '84%' }}></i></div>
      </div>
    </aside>
  );
}

const TITLES = {
  pool: ['Capital Pool', '资金池 · live portfolio overview'],
  strategy: ['Strategy Management', '策略管理 · capital allocation'],
  live: ['Live Trading', '实盘交易 · 订单执行'],
  risk: ['Risk Control', '风控 · limits & compliance'],
  data: ['Data Management', '数据管理 · ingestion & health'],
  factors: ['Factor Lab', '特征管理 · alpha factor library'],
  models: ['Model Management', '模型管理 · model zoo & versions'],
  training: ['Training Tasks', '训练任务 · GPU job queue'],
  backtest: ['Backtest', '回测 · configure & launch'],
  returns: ['Returns & P&L', '收益损失 · post-backtest analysis'],
  evaluation: ['Backtest & Evaluation', '效果评估 · signal & portfolio analysis'],
  config: ['Config Management', '配置管理 · qrun workflow YAML'],
};

function TopBar({ active, universe, onUniverse }) {
  const [t] = TITLES[active] || ['', ''];
  return (
    <header className="topbar">
      <div className="crumb">{t}</div>
      <div className="right">
        <Search placeholder="Search instruments, models…" />
        <div className="universe" onClick={onUniverse}>
          <Icon name="layers" size={14} />{universe}<Icon name="chevron-down" size={14} />
        </div>
        <div className="icon-btn"><Icon name="bell" size={18} /><span className="dot"></span></div>
        <div className="icon-btn"><Icon name="settings" size={18} /></div>
        <div className="avatar">SQ</div>
      </div>
    </header>
  );
}

Object.assign(window, { Sidebar, TopBar, NAV, TITLES });
