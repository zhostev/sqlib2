/* mock.jsx — SQLib mock data + helpers (exposed on window) */

// Deterministic pseudo-series generator for charts
function genSeries(n, start, vol, drift) {
  const out = []; let v = start;
  let seed = 42;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < n; i++) { v = Math.max(0.1, v + drift + (rnd() - 0.5) * vol); out.push(v); }
  return out;
}

// Capital pool KPIs
const KPIS = [
  { k: 'Net Asset Value', v: '¥48.21M', d: '▲ +2.34% today', dir: 'up' },
  { k: 'Total Return', v: '+62.7%', d: '▲ since 2021-01', dir: 'up' },
  { k: 'Annualized', v: '17.83%', d: '▲ vs CSI300 +6.1%', dir: 'up' },
  { k: 'Sharpe', v: '1.996', d: 'IR 1.44 · Calmar 2.18', dir: 'flat' },
  { k: 'Max Drawdown', v: '−8.21%', d: '▼ within −10% limit', dir: 'down' },
  { k: 'Cash', v: '¥6.04M', d: '12.5% of NAV', dir: 'flat' },
];

const NAV_CURVE = genSeries(180, 30, 0.6, 0.10);
const BENCH_CURVE = genSeries(180, 30, 0.5, 0.045);

// Holdings (China A-shares; remember red=up, green=down)
const HOLDINGS = [
  { tk: 'SH600519', name: '贵州茅台', last: 1682.0, chg: 1.84, w: 4.2, sig: 0.91 },
  { tk: 'SZ000858', name: '五粮液',   last: 142.80, chg: 2.61, w: 3.8, sig: 0.88 },
  { tk: 'SH600036', name: '招商银行', last: 36.41,  chg: -0.92, w: 3.1, sig: 0.40 },
  { tk: 'SH601318', name: '中国平安', last: 48.07,  chg: 0.00, w: 2.9, sig: 0.55 },
  { tk: 'SZ300750', name: '宁德时代', last: 198.4,  chg: 3.42, w: 2.7, sig: 0.84 },
  { tk: 'SH600900', name: '长江电力', last: 27.85,  chg: -1.16, w: 2.5, sig: 0.33 },
  { tk: 'SZ000333', name: '美的集团', last: 64.20,  chg: 1.05, w: 2.3, sig: 0.71 },
  { tk: 'SH601899', name: '紫金矿业', last: 16.92,  chg: -2.04, w: 2.1, sig: 0.28 },
];

// Datasets
const DATASETS = [
  { name: 'cn_data (1d)',   region: 'CN', freq: 'Daily',  inst: 4812, range: '2008-01 → 2024-03', size: '3.2 GB', health: 'healthy', gaps: 0, updated: '2m ago' },
  { name: 'cn_data (1min)', region: 'CN', freq: '1-min',  inst: 4812, range: '2018-01 → 2024-03', size: '88.4 GB', health: 'healthy', gaps: 0, updated: '8m ago' },
  { name: 'csi500_pool',    region: 'CN', freq: 'Daily',  inst: 500,  range: '2010-01 → 2024-03', size: '0.6 GB', health: 'stale', gaps: 3, updated: '2d ago' },
  { name: 'us_data (1d)',   region: 'US', freq: 'Daily',  inst: 8211, range: '2004-01 → 2024-02', size: '5.1 GB', health: 'warning', gaps: 142, updated: '5d ago' },
];

// Factors / features (Alpha158 / Alpha360 expressions)
const FACTORS = [
  { name: 'MOM20',     expr: '($close - Ref($close, 20)) / Ref($close, 20)', cat: 'Momentum',   ic: 0.043, ir: 0.62, cov: 99.8 },
  { name: 'KMID',      expr: '($close - $open) / $open',                     cat: 'K-line',     ic: 0.031, ir: 0.48, cov: 100 },
  { name: 'VSTD20',    expr: 'Std($volume, 20) / Mean($volume, 20)',         cat: 'Volume',     ic: 0.028, ir: 0.41, cov: 99.5 },
  { name: 'RSV10',     expr: '($close - Min($low,10))/(Max($high,10)-Min($low,10))', cat: 'Reversal', ic: 0.038, ir: 0.55, cov: 99.9 },
  { name: 'WVMA',      expr: 'Std($amount,20)/Mean($amount,20)',             cat: 'Volatility', ic: 0.022, ir: 0.33, cov: 98.7 },
  { name: 'CORR_CV',   expr: 'Corr($close, Log($volume+1), 20)',             cat: 'Correlation',ic: 0.019, ir: 0.29, cov: 97.2 },
];

// Models (Model Zoo)
const MODELS = [
  { name: 'LightGBM_Alpha158', type: 'GBDT', dataset: 'Alpha158', sharpe: 1.99, ic: 0.043, ann: 17.8, status: 'production', ver: 'v7', trained: '2024-03-14' },
  { name: 'GATs_Alpha360',     type: 'GNN',  dataset: 'Alpha360', sharpe: 2.11, ic: 0.051, ann: 19.6, status: 'staging',    ver: 'v3', trained: '2024-03-15' },
  { name: 'LSTM_Alpha158',     type: 'RNN',  dataset: 'Alpha158', sharpe: 1.62, ic: 0.037, ann: 14.2, status: 'archived',   ver: 'v2', trained: '2024-02-28' },
  { name: 'XGBoost_Alpha158',  type: 'GBDT', dataset: 'Alpha158', sharpe: 1.74, ic: 0.039, ann: 15.1, status: 'staging',    ver: 'v4', trained: '2024-03-10' },
  { name: 'TFT_Alpha360',      type: 'Transformer', dataset: 'Alpha360', sharpe: 1.88, ic: 0.046, ann: 16.9, status: 'archived', ver: 'v1', trained: '2024-02-15' },
];

// Training jobs
const JOBS = [
  { name: 'GATs_Alpha360', type: 'GNN', gpu: 'GPU 0 · A100', epoch: 42, total: 100, loss: 0.0182, status: 'running', pct: 42, eta: '14m', started: '12m ago' },
  { name: 'TabNet_Alpha158', type: 'DNN', gpu: 'GPU 1 · A100', epoch: 0, total: 80, loss: null, status: 'queued', pct: 0, eta: '—', started: 'queued' },
  { name: 'LightGBM_Alpha158', type: 'GBDT', gpu: 'CPU ·64c', epoch: 100, total: 100, loss: 0.0156, status: 'completed', pct: 100, eta: '—', started: '38m ago' },
  { name: 'Transformer_Alpha360', type: 'Transformer', gpu: 'GPU 0 · A100', epoch: 23, total: 60, loss: NaN, status: 'failed', pct: 38, eta: '—', started: '1h ago' },
];

// Loss curve for the running job
const LOSS_CURVE = genSeries(42, 0.12, 0.006, -0.0023).map(v => Math.max(0.015, v));

// IC bar series (monthly IC)
const MONTHLY_IC = [0.031,0.044,0.028,0.051,0.039,-0.012,0.047,0.055,0.033,0.041,0.029,0.048];

// Evaluation: cumulative return groups
const EVAL_GROUPS = {
  strategy: genSeries(120, 1.0, 0.012, 0.0052),
  bench:    genSeries(120, 1.0, 0.010, 0.0026),
  excess:   genSeries(120, 0.0, 0.006, 0.0026),
};

/* ---------- Backtest ---------- */
// Trading strategies available to backtest (qlib portfolio strategies)
const STRATEGIES = [
  { id: 'TopkDropout', name: 'TopkDropoutStrategy', params: 'topk=50 · n_drop=5' },
  { id: 'WeightOpt',   name: 'EnhancedIndexingStrategy', params: 'risk λ=2.0' },
  { id: 'TWAP',        name: 'TWAP Execution', params: 'intraday · 1min' },
];

// Backtest run history
const BACKTEST_RUNS = [
  { id: 'bt-1042', model: 'GATs_Alpha360', strategy: 'TopkDropout', universe: 'CSI 300', period: '2018→2023', cost: 5, status: 'completed', ann: 19.6, sharpe: 2.11, mdd: -7.4, ran: '8m ago' },
  { id: 'bt-1041', model: 'LightGBM_Alpha158', strategy: 'TopkDropout', universe: 'CSI 500', period: '2018→2023', cost: 5, status: 'completed', ann: 17.8, sharpe: 1.99, mdd: -8.2, ran: '1h ago' },
  { id: 'bt-1040', model: 'XGBoost_Alpha158', strategy: 'WeightOpt', universe: 'CSI 300', period: '2019→2023', cost: 8, status: 'completed', ann: 15.1, sharpe: 1.74, mdd: -9.6, ran: '3h ago' },
  { id: 'bt-1039', model: 'LSTM_Alpha158', strategy: 'TopkDropout', universe: 'CSI 300', period: '2018→2023', cost: 5, status: 'failed', ann: null, sharpe: null, mdd: null, ran: '5h ago' },
];

// Daily P&L (signed daily returns, %). 64 trading days. Red up / green down.
const DAILY_PNL = (() => {
  let seed = 7; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  return Array.from({ length: 64 }, () => +(((rnd() - 0.5) * 2.2 + 0.14).toFixed(2)));
})();

// Cumulative equity curve (indexed to 100) derived from daily P&L
const EQUITY = (() => {
  let v = 100; return DAILY_PNL.map(d => { v = v * (1 + d / 100); return +v.toFixed(2); });
})();

// Underwater drawdown series (<= 0, %)
const DRAWDOWN = (() => {
  let peak = -Infinity; return EQUITY.map(v => { peak = Math.max(peak, v); return +(((v - peak) / peak) * 100).toFixed(2); });
})();

// Trade log
const TRADES = [
  { date: '2023-12-29', tk: 'SH600519', name: '贵州茅台', side: 'buy',  qty: 1200, price: 1668.0, pnl: 41200 },
  { date: '2023-12-29', tk: 'SZ300750', name: '宁德时代', side: 'sell', qty: 3000, price: 201.4,  pnl: -8600 },
  { date: '2023-12-28', tk: 'SZ000858', name: '五粮液',   side: 'buy',  qty: 2400, price: 139.2,  pnl: 18900 },
  { date: '2023-12-28', tk: 'SH601318', name: '中国平安', side: 'sell', qty: 5000, price: 47.8,   pnl: -3100 },
  { date: '2023-12-27', tk: 'SH600036', name: '招商银行', side: 'buy',  qty: 8000, price: 35.9,   pnl: 12400 },
  { date: '2023-12-27', tk: 'SZ000333', name: '美的集团', side: 'sell', qty: 3600, price: 63.5,   pnl: 6800 },
];

// Return attribution by sector (contribution to total return, %)
const ATTRIBUTION = [
  { label: 'Consumer',    value: 7.2,  color: 'var(--up)' },
  { label: 'Financials',  value: 4.1,  color: 'var(--up)' },
  { label: 'Industrials', value: 3.4,  color: 'var(--up)' },
  { label: 'Materials',   value: -1.8, color: 'var(--down)' },
  { label: 'Tech',        value: 5.9,  color: 'var(--up)' },
  { label: 'Energy',      value: -0.9, color: 'var(--down)' },
];

/* ---------- Strategy management (策略管理) ---------- */
const STRATEGY_LIST = [
  { name: 'CSI300 Momentum', cls: 'TopkDropoutStrategy', model: 'GATs_Alpha360', universe: 'CSI 300', alloc: 42, capital: '¥20.3M', status: 'live', ann: 19.6, sharpe: 2.11, mdd: -7.4, ver: 'v7', updated: '2026-05-28' },
  { name: 'CSI500 Enhanced', cls: 'EnhancedIndexingStrategy', model: 'LightGBM_Alpha158', universe: 'CSI 500', alloc: 28, capital: '¥13.5M', status: 'live', ann: 17.8, sharpe: 1.99, mdd: -8.2, ver: 'v5', updated: '2026-05-27' },
  { name: 'Mean Reversion 10d', cls: 'WeightStrategyBase', model: 'XGBoost_Alpha158', universe: 'CSI 300', alloc: 18, capital: '¥8.7M', status: 'paused', ann: 14.2, sharpe: 1.62, mdd: -9.1, ver: 'v3', updated: '2026-05-20' },
  { name: 'Pair Trading β', cls: 'WeightStrategyBase', model: 'LSTM_Alpha158', universe: 'CSI 1000', alloc: 0, capital: '¥0', status: 'draft', ann: 11.4, sharpe: 1.31, mdd: -11.8, ver: 'v1', updated: '2026-05-15' },
];

/* ---------- Live trading / execution (实盘交易) ---------- */
const LIVE_POSITIONS = [
  { tk: 'SH600519', name: '贵州茅台', qty: 1200, avg: 1612.4, last: 1682.0, mv: '¥2.02M', upnl: 83520, upct: 4.32 },
  { tk: 'SZ000858', name: '五粮液',   qty: 8000, avg: 138.10, last: 142.80, mv: '¥1.14M', upnl: 37600, upct: 3.40 },
  { tk: 'SZ300750', name: '宁德时代', qty: 6500, avg: 192.30, last: 198.40, mv: '¥1.29M', upnl: 39650, upct: 3.17 },
  { tk: 'SH600036', name: '招商银行', qty: 30000, avg: 36.74, last: 36.41, mv: '¥1.09M', upnl: -9900, upct: -0.90 },
  { tk: 'SH601318', name: '中国平安', qty: 22000, avg: 48.07, last: 48.07, mv: '¥1.06M', upnl: 0, upct: 0.00 },
];

const LIVE_ORDERS = [
  { id: 'O-88142', time: '14:32:08', tk: 'SH600519', name: '贵州茅台', side: 'buy',  qty: 300,  filled: 300, price: 1681.5, status: 'filled', algo: 'TWAP' },
  { id: 'O-88141', time: '14:31:50', tk: 'SZ300750', name: '宁德时代', side: 'buy',  qty: 1500, filled: 900, price: 198.2, status: 'partial', algo: 'VWAP' },
  { id: 'O-88140', time: '14:30:12', tk: 'SH600036', name: '招商银行', side: 'sell', qty: 5000, filled: 0,   price: 36.40, status: 'working', algo: 'TWAP' },
  { id: 'O-88139', time: '14:28:44', tk: 'SZ000858', name: '五粮液',   side: 'buy',  qty: 2000, filled: 2000, price: 142.6, status: 'filled', algo: 'Market' },
  { id: 'O-88138', time: '14:25:01', tk: 'SH601318', name: '中国平安', side: 'sell', qty: 8000, filled: 0,   price: 48.20, status: 'rejected', algo: 'Limit' },
];

// Intraday NAV ticks (% from open) for the live mini-chart
const INTRADAY = (() => {
  let seed = 19, v = 0; const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  return Array.from({ length: 48 }, () => { v += (rnd() - 0.44) * 0.18; return +v.toFixed(3); });
})();

/* ---------- Risk control (风控) ---------- */
const RISK_LIMITS = [
  { name: 'Gross Exposure', cur: 87.5, limit: 100, unit: '%', status: 'ok' },
  { name: 'Single Name Weight', cur: 4.2, limit: 5.0, unit: '%', status: 'ok' },
  { name: 'Sector Concentration', cur: 28.0, limit: 30, unit: '%', status: 'warn' },
  { name: 'Daily Drawdown', cur: 2.1, limit: 3.0, unit: '%', status: 'ok' },
  { name: 'Max Drawdown', cur: 8.2, limit: 10, unit: '%', status: 'warn' },
  { name: 'Leverage', cur: 1.0, limit: 1.0, unit: '×', status: 'ok' },
  { name: 'Turnover (daily)', cur: 12.4, limit: 20, unit: '%', status: 'ok' },
  { name: 'VaR (95%, 1d)', cur: 1.8, limit: 2.5, unit: '%', status: 'ok' },
];

const RISK_ALERTS = [
  { sev: 'warning', time: '14:30', msg: 'Consumer sector weight 28.0% approaching 30% limit', src: 'CSI300 Momentum' },
  { sev: 'warning', time: '11:05', msg: 'Max drawdown 8.2% within 1.8% of −10% hard stop', src: 'Portfolio' },
  { sev: 'error',   time: '09:42', msg: 'Order O-88138 rejected: exceeds single-name limit', src: 'CSI500 Enhanced' },
  { sev: 'success', time: '09:30', msg: 'Pre-open risk checks passed · 4,812 instruments', src: 'System' },
];

// Stop-loss / risk rules
const RISK_RULES = [
  { name: 'Position stop-loss', cond: 'unrealized < −8%', action: 'Liquidate position', on: true },
  { name: 'Portfolio circuit breaker', cond: 'daily P&L < −3%', action: 'Halt new orders', on: true },
  { name: 'Volatility scaling', cond: 'realized vol > 25%', action: 'Scale gross to 60%', on: true },
  { name: 'Liquidity guard', cond: 'order > 5% ADV', action: 'Switch to VWAP', on: false },
];

/* ---------- Config Management (配置管理 / qrun YAML) ---------- */
const CONFIG_PRESETS = ['workflow_config_lightgbm_Alpha158', 'workflow_config_gats_Alpha360', 'workflow_config_xgboost_Alpha158', 'Custom (unsaved)'];

const CONFIG_HISTORY = [
  { ver: 'v7', author: 'SQ', note: 'Bump topk 50→60, retrain GATs', when: '2026-05-28 14:22', active: true },
  { ver: 'v6', author: 'lz', note: 'Switch benchmark to CSI300', when: '2026-05-27 09:10', active: false },
  { ver: 'v5', author: 'SQ', note: 'Add dropout 0.1 to data handler', when: '2026-05-24 16:48', active: false },
];

/* ---------- Model detail (模型管理 deep-dive) ---------- */
// Keyed by model name. Hyperparams, metrics, feature importance, lineage, return curve.
const MODEL_DETAIL = {
  'GATs_Alpha360': {
    desc: 'Graph Attention network over Alpha360 features. Learns cross-sectional relations between instruments via attention.',
    framework: 'PyTorch 2.1 · CUDA 12.1', params: '1.2M', size: '14.8 MB', infer: '8.4 ms/batch',
    hp: { lr: '0.0001', batch_size: '800', hidden_size: '64', num_layers: '2', dropout: '0.7', n_epochs: '100', early_stop: '20', optimizer: 'Adam', loss: 'mse' },
    metrics: { sharpe: 2.11, ann: 19.6, ic: 0.051, ricIC: 0.048, icir: 0.62, mdd: -7.4, calmar: 2.65 },
    fi: [ ['RESI5', 0.082], ['WVMA60', 0.071], ['RSQR10', 0.064], ['CORR20', 0.058], ['KMID', 0.049], ['MA30', 0.041], ['STD20', 0.036], ['ROC60', 0.028] ],
    lineage: [
      { ver: 'v3', stage: 'staging', sharpe: 2.11, ic: 0.051, when: '2026-05-28', note: 'GAT 2-layer, dropout 0.7', active: true },
      { ver: 'v2', stage: 'archived', sharpe: 1.94, ic: 0.046, when: '2026-05-12', note: 'Added attention heads 4→8', active: false },
      { ver: 'v1', stage: 'archived', sharpe: 1.71, ic: 0.039, when: '2026-04-28', note: 'Initial GAT baseline', active: false },
    ],
  },
  'LightGBM_Alpha158': {
    desc: 'Gradient-boosted trees on Alpha158 hand-crafted factors. Fast, robust baseline in production.',
    framework: 'LightGBM 4.1 · CPU 64c', params: '— (210 leaves)', size: '3.1 MB', infer: '0.9 ms/batch',
    hp: { learning_rate: '0.02', num_leaves: '210', max_depth: '8', n_estimators: '200', subsample: '0.88', colsample: '0.88', lambda_l1: '90', lambda_l2: '250', loss: 'mse' },
    metrics: { sharpe: 1.99, ann: 17.8, ic: 0.043, ricIC: 0.041, icir: 0.55, mdd: -8.2, calmar: 2.17 },
    fi: [ ['KMID', 0.094], ['MOM20', 0.078], ['VSTD20', 0.066], ['RSV10', 0.052], ['WVMA', 0.044], ['ROC10', 0.038], ['BETA', 0.031], ['MA60', 0.024] ],
    lineage: [
      { ver: 'v7', stage: 'production', sharpe: 1.99, ic: 0.043, when: '2026-05-14', note: 'Tuned lambda_l2 250', active: true },
      { ver: 'v6', stage: 'archived', sharpe: 1.92, ic: 0.041, when: '2026-04-30', note: 'num_leaves 160→210', active: false },
    ],
  },
};
// default detail fallback for models without an explicit entry
const MODEL_DETAIL_DEFAULT = {
  desc: 'Forecast model registered in the SQLib model zoo.',
  framework: '—', params: '—', size: '—', infer: '—',
  hp: { learning_rate: '0.01', n_estimators: '150', loss: 'mse' },
  metrics: { sharpe: 1.7, ann: 14.0, ic: 0.037, ricIC: 0.035, icir: 0.44, mdd: -9.5, calmar: 1.5 },
  fi: [ ['KMID', 0.07], ['MOM20', 0.06], ['VSTD20', 0.05], ['RSV10', 0.04], ['WVMA', 0.03] ],
  lineage: [ { ver: 'v1', stage: 'archived', sharpe: 1.7, ic: 0.037, when: '2026-04-01', note: 'Baseline', active: true } ],
};
// per-model cumulative return curve (vs benchmark), indexed to 1.0
const MODEL_CUMRET = genSeries(120, 1.0, 0.012, 0.0048);

/* ---------- Training detail (训练任务 deep-dive) ---------- */
// GPU cluster resource cards
const GPU_CLUSTER = [
  { id: 'GPU 0', model: 'A100 80GB', util: 84, mem: 23.1, memTot: 80, temp: 71, power: 312, powerMax: 400, job: 'GATs_Alpha360' },
  { id: 'GPU 1', model: 'A100 80GB', util: 0,  mem: 1.2,  memTot: 80, temp: 41, power: 58,  powerMax: 400, job: null },
  { id: 'GPU 2', model: 'A100 80GB', util: 96, mem: 61.4, memTot: 80, temp: 78, power: 388, powerMax: 400, job: 'Transformer_Alpha360' },
  { id: 'GPU 3', model: 'A100 80GB', util: 0,  mem: 0.0,  memTot: 80, temp: 38, power: 52,  powerMax: 400, job: null },
];

// Live training log lines (newest appended at runtime)
const TRAIN_LOG = [
  '[14:32:01] INFO  Epoch 40/100 · train_loss=0.0192 · valid_loss=0.0208 · ic=0.046',
  '[14:32:18] INFO  Epoch 41/100 · train_loss=0.0188 · valid_loss=0.0205 · ic=0.047',
  '[14:32:35] INFO  Epoch 42/100 · train_loss=0.0182 · valid_loss=0.0203 · ic=0.048',
  '[14:32:35] INFO  lr scheduler step → 8.0e-05',
  '[14:32:36] INFO  checkpoint saved → gats_a360_ep42.pt',
];

// Per-epoch metrics table (recent epochs)
const EPOCH_METRICS = [
  { ep: 38, train: 0.0204, valid: 0.0216, ic: 0.043, lr: '1.0e-04' },
  { ep: 39, train: 0.0198, valid: 0.0211, ic: 0.045, lr: '1.0e-04' },
  { ep: 40, train: 0.0192, valid: 0.0208, ic: 0.046, lr: '1.0e-04' },
  { ep: 41, train: 0.0188, valid: 0.0205, ic: 0.047, lr: '1.0e-04' },
  { ep: 42, train: 0.0182, valid: 0.0203, ic: 0.048, lr: '8.0e-05' },
];

// train vs valid loss curves
const TRAIN_LOSS = genSeries(42, 0.12, 0.005, -0.0023).map(v => Math.max(0.018, v));
const VALID_LOSS = TRAIN_LOSS.map((v, i) => +(v + 0.0015 + Math.sin(i / 5) * 0.0008).toFixed(4));

// per-job hyperparameters (keyed by job name)
const JOB_HP = {
  'GATs_Alpha360': { lr: '0.0001', batch: '800', hidden: '64', layers: '2', dropout: '0.7', epochs: '100', early_stop: '20', seed: '42' },
  'TabNet_Alpha158': { lr: '0.02', batch: '1024', n_d: '64', n_a: '64', steps: '5', epochs: '80', early_stop: '15', seed: '0' },
  'LightGBM_Alpha158': { lr: '0.02', num_leaves: '210', max_depth: '8', n_estimators: '200', subsample: '0.88', loss: 'mse', seed: '0' },
  'Transformer_Alpha360': { lr: '0.0002', batch: '512', d_model: '128', heads: '8', layers: '4', epochs: '60', early_stop: '12', seed: '7' },
};

Object.assign(window, { genSeries, KPIS, NAV_CURVE, BENCH_CURVE, HOLDINGS, DATASETS, FACTORS, MODELS, JOBS, LOSS_CURVE, MONTHLY_IC, EVAL_GROUPS, STRATEGIES, BACKTEST_RUNS, DAILY_PNL, EQUITY, DRAWDOWN, TRADES, ATTRIBUTION, STRATEGY_LIST, LIVE_POSITIONS, LIVE_ORDERS, INTRADAY, RISK_LIMITS, RISK_ALERTS, RISK_RULES, CONFIG_PRESETS, CONFIG_HISTORY, MODEL_DETAIL, MODEL_DETAIL_DEFAULT, MODEL_CUMRET, GPU_CLUSTER, TRAIN_LOG, EPOCH_METRICS, TRAIN_LOSS, VALID_LOSS, JOB_HP });
