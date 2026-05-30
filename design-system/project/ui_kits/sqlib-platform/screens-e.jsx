/* screens-e.jsx — Config Management (配置管理 · qrun workflow YAML) */

// Build a qlib-style workflow YAML string from the config object
function buildYAML(c) {
  return `qlib_init:
    provider_uri: "~/.qlib/qlib_data/cn_data"
    region: cn
market: &market ${c.market}
benchmark: &benchmark ${c.benchmark}
data_handler_config: &data_handler_config
    start_time: ${c.start}
    end_time: ${c.end}
    fit_start_time: ${c.start}
    fit_end_time: ${c.fitEnd}
    instruments: *market
    infer_processors:
        - class: RobustZScoreNorm
          kwargs: {fields_group: feature, clip_outlier: true}
        - class: Fillna
          kwargs: {fields_group: feature}
task:
    model:
        class: ${c.modelClass}
        module_path: ${c.modulePath}
        kwargs:
            loss: ${c.loss}
            learning_rate: ${c.lr}
            num_leaves: ${c.numLeaves}
            n_estimators: ${c.nEstimators}
    dataset:
        class: DatasetH
        module_path: qlib.data.dataset
        kwargs:
            handler:
                class: ${c.handler}
                module_path: qlib.contrib.data.handler
                kwargs: *data_handler_config
            segments:
                train: [${c.start}, ${c.fitEnd}]
                valid: [${c.validStart}, ${c.validEnd}]
                test:  [${c.testStart}, ${c.end}]
port_analysis_config: &port_analysis_config
    strategy:
        class: ${c.strategy}
        module_path: qlib.contrib.strategy
        kwargs:
            signal: <PRED>
            topk: ${c.topk}
            n_drop: ${c.ndrop}
    backtest:
        start_time: ${c.testStart}
        end_time: ${c.end}
        account: ${c.account}
        benchmark: *benchmark
        exchange_kwargs:
            limit_threshold: 0.095
            deal_price: close
            open_cost: ${(c.cost / 10000).toFixed(4)}
            close_cost: ${(c.cost / 10000).toFixed(4)}
            min_cost: 5`;
}

function ConfigMgmt() {
  const [preset, setPreset] = useState(CONFIG_PRESETS[1]);
  const [tab, setTab] = useState('Form');
  const [saved, setSaved] = useState(true);
  const [toast, setToast] = useState(null);
  const [c, setC] = useState({
    market: 'csi300', benchmark: 'SH000300',
    start: '2018-01-01', end: '2023-12-31', fitEnd: '2021-12-31',
    validStart: '2022-01-01', validEnd: '2022-12-31', testStart: '2023-01-01',
    modelClass: 'GATs', modulePath: 'qlib.contrib.model.pytorch_gats_ts',
    handler: 'Alpha360', loss: 'mse', lr: '0.001', numLeaves: '210', nEstimators: '200',
    strategy: 'TopkDropoutStrategy', topk: '60', ndrop: '5', account: '100000000', cost: '5',
  });
  const set = (k, v) => { setC(p => ({ ...p, [k]: v })); setSaved(false); };

  const yaml = buildYAML(c);

  const save = () => { setSaved(true); setToast('Configuration saved · ' + preset); setTimeout(() => setToast(null), 2400); };
  const validate = () => { setToast('✓ Valid · 0 errors · schema draft-07'); setTimeout(() => setToast(null), 2400); };

  return (
    <div>
      <PageHead title="Config Management" sub="配置管理 · qrun workflow YAML"
        actions={<>
          <Btn variant="ghost" icon="copy" onClick={() => { navigator.clipboard && navigator.clipboard.writeText(yaml); setToast('YAML copied'); setTimeout(() => setToast(null), 1800); }}>Copy</Btn>
          <Btn variant="secondary" icon="circle-check" onClick={validate}>Validate</Btn>
          <Btn variant="primary" icon="save" onClick={save}>{saved ? 'Saved' : 'Save Config'}</Btn>
        </>} />

      {/* preset bar */}
      <div className="toolbar" style={{ justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="sq-label">Workflow</span>
          <div style={{ width: 320 }}><Select value={preset} onChange={setPreset} options={CONFIG_PRESETS} /></div>
          {!saved && <span className="chip warning"><span className="d"></span>unsaved changes</span>}
        </div>
        <Segmented options={['Form', 'YAML', 'Diff']} value={tab} onChange={setTab} />
      </div>

      {tab === 'Form' && (
        <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', alignItems: 'start' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Card title="General" meta="qlib_init · market">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label="Market"><Select value={c.market} onChange={v => set('market', v)} options={['csi300', 'csi500', 'csi1000', 'all']} /></Field>
                <Field label="Benchmark"><Select value={c.benchmark} onChange={v => set('benchmark', v)} options={['SH000300', 'SH000905', 'SH000852']} /></Field>
                <Field label="Account (¥)"><NumInput value={c.account} onChange={v => set('account', v)} /></Field>
                <Field label="Cost (bps)"><NumInput value={c.cost} onChange={v => set('cost', v)} /></Field>
              </div>
            </Card>
            <Card title="Data Handler" meta="segments">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label="Handler"><Select value={c.handler} onChange={v => set('handler', v)} options={['Alpha158', 'Alpha360']} /></Field>
                <Field label="Start"><TextIn value={c.start} onChange={v => set('start', v)} /></Field>
                <Field label="Train end"><TextIn value={c.fitEnd} onChange={v => set('fitEnd', v)} /></Field>
                <Field label="Valid end"><TextIn value={c.validEnd} onChange={v => set('validEnd', v)} /></Field>
                <Field label="Test start"><TextIn value={c.testStart} onChange={v => set('testStart', v)} /></Field>
                <Field label="End"><TextIn value={c.end} onChange={v => set('end', v)} /></Field>
              </div>
            </Card>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Card title="Model" meta="task.model">
              <Field label="Model class"><Select value={c.modelClass} onChange={v => set('modelClass', v)} options={['GATs', 'LGBModel', 'XGBModel', 'LSTM', 'TFTModel']} /></Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label="Loss"><Select value={c.loss} onChange={v => set('loss', v)} options={['mse', 'binary', 'mae']} /></Field>
                <Field label="Learning rate"><TextIn value={c.lr} onChange={v => set('lr', v)} /></Field>
                <Field label="Num leaves"><NumInput value={c.numLeaves} onChange={v => set('numLeaves', v)} /></Field>
                <Field label="N estimators"><NumInput value={c.nEstimators} onChange={v => set('nEstimators', v)} /></Field>
              </div>
            </Card>
            <Card title="Strategy & Backtest" meta="port_analysis_config">
              <Field label="Strategy"><Select value={c.strategy} onChange={v => set('strategy', v)} options={['TopkDropoutStrategy', 'EnhancedIndexingStrategy', 'WeightStrategyBase']} /></Field>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <Field label="Top K"><NumInput value={c.topk} onChange={v => set('topk', v)} /></Field>
                <Field label="N drop"><NumInput value={c.ndrop} onChange={v => set('ndrop', v)} /></Field>
              </div>
            </Card>
            <Card title="Version History" pad={false}>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {CONFIG_HISTORY.map((h, i) => (
                  <div key={h.ver} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 18px', borderBottom: i < CONFIG_HISTORY.length - 1 ? '1px solid var(--line-1)' : 0 }}>
                    <span className="tag" style={{ color: h.active ? 'var(--accent-bright)' : 'var(--fg-2)' }}>{h.ver}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, color: 'var(--fg-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{h.note}</div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--fg-3)', marginTop: 2 }}>{h.author} · {h.when}</div>
                    </div>
                    {h.active ? <span className="chip completed"><span className="d"></span>active</span> : <Btn variant="ghost" icon="rotate-ccw">Restore</Btn>}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'YAML' && (
        <Card title="workflow_config.yaml" meta={yaml.split('\n').length + ' lines'} pad={false}>
          <YAMLView text={yaml} />
        </Card>
      )}

      {tab === 'Diff' && (
        <Card title="Diff vs v6" meta="3 changes" pad={false}>
          <div style={{ padding: 18, fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 1.7 }}>
            <DiffLine type="ctx" text="    topk: " />
            <DiffLine type="del" text="    topk: 50" />
            <DiffLine type="add" text={'    topk: ' + c.topk} />
            <DiffLine type="del" text="    n_drop: 5" />
            <DiffLine type="add" text={'    n_drop: ' + c.ndrop} />
            <DiffLine type="del" text="benchmark: &benchmark SH000905" />
            <DiffLine type="add" text={'benchmark: &benchmark ' + c.benchmark} />
          </div>
        </Card>
      )}

      {toast && <div style={{ position: 'fixed', bottom: 28, left: '50%', transform: 'translateX(-50%)', background: 'var(--bg-3)', border: '1px solid var(--line-3)', borderRadius: 'var(--r-md)', padding: '11px 18px', font: 'var(--text-body-sm)', color: 'var(--fg-1)', boxShadow: 'var(--shadow-lg)', zIndex: 50 }}>{toast}</div>}
    </div>
  );
}

// Minimal YAML syntax highlighter (keys / anchors / values / comments)
function YAMLView({ text }) {
  const lines = text.split('\n');
  return (
    <pre style={{ margin: 0, padding: '16px 18px', font: 'var(--text-mono)', lineHeight: 1.65, overflow: 'auto', maxHeight: 560, background: 'var(--bg-1)', borderRadius: '0 0 var(--r-lg) var(--r-lg)' }}>
      {lines.map((ln, i) => {
        const m = ln.match(/^(\s*)([\w\-*&]+):?(.*)$/);
        let body;
        if (ln.trim().startsWith('-')) {
          body = <span style={{ color: 'var(--fg-2)' }}>{ln}</span>;
        } else if (m && ln.includes(':')) {
          const [, indent, key, rest] = m;
          const valColor = /SH\d|csi|cn|close|mse|TopkDropout|GATs|Alpha|DatasetH|Robust|Fillna/.test(rest) ? 'var(--cyan)' : 'var(--up-bright)';
          body = <>{indent}<span style={{ color: 'var(--accent-bright)' }}>{key}</span><span style={{ color: 'var(--fg-3)' }}>:</span><span style={{ color: valColor }}>{rest}</span></>;
        } else {
          body = <span style={{ color: 'var(--fg-2)' }}>{ln}</span>;
        }
        return (
          <div key={i} style={{ display: 'flex' }}>
            <span style={{ width: 34, flexShrink: 0, color: 'var(--fg-3)', textAlign: 'right', paddingRight: 14, userSelect: 'none', opacity: .6 }}>{i + 1}</span>
            <span style={{ whiteSpace: 'pre' }}>{body}</span>
          </div>
        );
      })}
    </pre>
  );
}

function DiffLine({ type, text }) {
  const bg = type === 'add' ? 'var(--down-ghost)' : type === 'del' ? 'var(--up-ghost)' : 'transparent';
  const col = type === 'add' ? 'var(--down-bright)' : type === 'del' ? 'var(--up-bright)' : 'var(--fg-3)';
  const sign = type === 'add' ? '+' : type === 'del' ? '−' : ' ';
  return <div style={{ background: bg, color: col, padding: '1px 8px', borderRadius: 3 }}><span style={{ opacity: .6, marginRight: 8 }}>{sign}</span>{text}</div>;
}

function TextIn({ value, onChange }) {
  return <input value={value} onChange={e => onChange(e.target.value)}
    style={{ width: '100%', background: 'var(--bg-1)', border: '1px solid var(--line-2)', borderRadius: 'var(--r-md)', padding: '9px 12px', color: 'var(--fg-1)', font: 'var(--font-mono)', fontSize: 13 }} />;
}

Object.assign(window, { ConfigMgmt, buildYAML, YAMLView, TextIn });
