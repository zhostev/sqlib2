/* screens-f.jsx — Detailed Model Management (模型管理) & Training Tasks (训练任务) */

/* =================== MODEL MANAGEMENT =================== */
function ModelManagement() {
  const [sel, setSel] = useState(MODELS[1]);
  const d = MODEL_DETAIL[sel.name] || MODEL_DETAIL_DEFAULT;
  const STAGE = { production: 'success', staging: 'warning', archived: 'queued' };

  return (
    <div>
      <PageHead title="Model Management" sub="模型管理 · forecast model zoo & versioning"
        actions={<><Btn variant="secondary" icon="git-compare">Compare</Btn><Btn variant="primary" icon="plus">Register Model</Btn></>} />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 14 }}>
        <KPI k="Models" v={MODELS.length.toString()} d="2 staging · 1 production" dir="flat" />
        <KPI k="Best Sharpe" v="2.11" d="▲ GATs_Alpha360" dir="up" />
        <KPI k="Best IC" v="0.051" d="▲ GATs_Alpha360" dir="up" />
        <KPI k="Inference" v="8.4 ms" d="GATs · batch 800" dir="flat" />
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1.1fr 1.3fr', alignItems: 'start' }}>
        {/* zoo list */}
        <Card title="Model Zoo" meta={MODELS.length + ' models'} pad={false} style={{ minWidth: 0 }}>
          <table className="data">
            <thead><tr><th>Model</th><th>Type</th><th className="num">Sharpe</th><th className="num">IC</th><th>Stage</th></tr></thead>
            <tbody>
              {MODELS.map(m => (
                <tr key={m.name} className={sel.name === m.name ? 'sel' : ''} onClick={() => setSel(m)}>
                  <td style={{ color: 'var(--fg-1)' }}><span className="mono" style={{ fontSize: 12.5 }}>{m.name}</span><span className="muted mono" style={{ fontSize: 10, marginLeft: 6 }}>{m.ver}</span></td>
                  <td><span className="tag">{m.type}</span></td>
                  <td className="num" style={{ color: 'var(--fg-1)' }}>{m.sharpe.toFixed(2)}</td>
                  <td className="num up">{m.ic.toFixed(3)}</td>
                  <td><Chip status={STAGE[m.status]}>{m.status}</Chip></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {/* detail pane */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <Card>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
              <div style={{ width: 40, height: 40, borderRadius: 'var(--r-md)', background: 'var(--accent-ghost)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Icon name="box" size={20} style={{ color: 'var(--accent-bright)' }} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="sq-h3 mono">{sel.name}</span>
                  <Chip status={STAGE[sel.status]}>{sel.status}</Chip>
                  <span className="tag">{sel.ver}</span>
                </div>
                <div className="sq-body-sm" style={{ marginTop: 6, color: 'var(--fg-2)' }}>{d.desc}</div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {sel.status !== 'production' && <Btn variant="primary" icon="rocket">Promote to production</Btn>}
              <Btn variant="secondary" icon="play">Backtest</Btn>
              <Btn variant="secondary" icon="download">Download</Btn>
              <Btn variant="ghost" icon="archive">Archive</Btn>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 1, marginTop: 16, background: 'var(--line-1)', borderRadius: 'var(--r-md)', overflow: 'hidden', border: '1px solid var(--line-1)' }}>
              {[['Framework', d.framework], ['Params', d.params], ['Size', d.size], ['Inference', d.infer]].map(([k, v]) => (
                <div key={k} style={{ background: 'var(--bg-2)', padding: '10px 12px' }}>
                  <div className="sq-caption">{k}</div>
                  <div className="mono" style={{ fontSize: 12.5, color: 'var(--fg-1)', marginTop: 3 }}>{v}</div>
                </div>
              ))}
            </div>
          </Card>

          <Card title="Performance" meta={sel.dataset + ' · test'}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 16 }}>
              <Stat label="Sharpe" value={d.metrics.sharpe.toFixed(2)} />
              <Stat label="Ann. Return" value={'+' + d.metrics.ann.toFixed(1) + '%'} cls="up" />
              <Stat label="IC" value={d.metrics.ic.toFixed(3)} cls="up" />
              <Stat label="Rank IC" value={d.metrics.ricIC.toFixed(3)} cls="up" />
              <Stat label="ICIR" value={d.metrics.icir.toFixed(2)} />
              <Stat label="Max DD" value={d.metrics.mdd.toFixed(1) + '%'} cls="down" />
              <Stat label="Calmar" value={d.metrics.calmar.toFixed(2)} />
              <div style={{ alignSelf: 'center' }}><Sparkline data={MODEL_CUMRET} color="var(--accent)" height={40} fill /></div>
            </div>
          </Card>

          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <Card title="Feature Importance" meta="top 8">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {d.fi.map(([name, val]) => {
                  const max = d.fi[0][1];
                  return (
                    <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}>
                      <span className="mono muted" style={{ width: 64, flexShrink: 0 }}>{name}</span>
                      <div style={{ flex: 1, height: 8, background: 'var(--bg-4)', borderRadius: 3, overflow: 'hidden' }}>
                        <div style={{ width: (val / max * 100) + '%', height: '100%', background: 'var(--cyan)' }}></div>
                      </div>
                      <span className="mono" style={{ width: 38, textAlign: 'right', color: 'var(--fg-2)' }}>{val.toFixed(3)}</span>
                    </div>
                  );
                })}
              </div>
            </Card>
            <Card title="Hyperparameters" meta="task.model.kwargs" pad={false}>
              <div style={{ maxHeight: 220, overflow: 'auto' }}>
                <table className="data">
                  <tbody>
                    {Object.entries(d.hp).map(([k, v]) => (
                      <tr key={k} style={{ cursor: 'default' }}>
                        <td className="muted mono" style={{ fontSize: 12 }}>{k}</td>
                        <td className="num mono" style={{ color: 'var(--cyan)', fontSize: 12 }}>{v}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <Card title="Version Lineage" meta={d.lineage.length + ' versions'} pad={false}>
            <table className="data">
              <thead><tr><th>Ver</th><th>Stage</th><th className="num">Sharpe</th><th className="num">IC</th><th>Note</th><th className="num">Date</th></tr></thead>
              <tbody>
                {d.lineage.map(l => (
                  <tr key={l.ver} style={{ cursor: 'default' }}>
                    <td><span className="tag" style={{ color: l.active ? 'var(--accent-bright)' : 'var(--fg-2)' }}>{l.ver}</span></td>
                    <td><Chip status={STAGE[l.stage]}>{l.stage}</Chip></td>
                    <td className="num" style={{ color: 'var(--fg-1)' }}>{l.sharpe.toFixed(2)}</td>
                    <td className="num up">{l.ic.toFixed(3)}</td>
                    <td className="muted" style={{ fontSize: 12.5 }}>{l.note}</td>
                    <td className="num muted mono" style={{ fontSize: 12 }}>{l.when}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* =================== TRAINING TASKS =================== */
function TrainingTasks() {
  const [jobs, setJobs] = useState(JOBS);
  const [selName, setSelName] = useState(JOBS.find(j => j.status === 'running')?.name || JOBS[0].name);
  const [tick, setTick] = useState(0);
  const [log, setLog] = useState(TRAIN_LOG);
  const logRef = useRef(null);

  useEffect(() => { const t = setInterval(() => setTick(x => x + 1), 1300); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (tick === 0) return;
    setJobs(js => js.map(j => {
      if (j.status !== 'running') return j;
      const pct = Math.min(100, j.pct + 3);
      const epoch = Math.round(pct / 100 * j.total);
      return { ...j, pct, epoch, status: pct >= 100 ? 'completed' : 'running', loss: Math.max(0.014, j.loss - 0.0004) };
    }));
    // append a log line for the running job
    const r = jobs.find(j => j.status === 'running');
    if (r) {
      const ep = Math.min(r.total, r.epoch + 1);
      const tl = (0.018 + Math.random() * 0.004).toFixed(4);
      setLog(L => [...L.slice(-40), `[14:${(32 + L.length % 20).toString().padStart(2, '0')}:${(L.length * 7 % 60).toString().padStart(2, '0')}] INFO  Epoch ${ep}/${r.total} · train_loss=${tl} · ic=${(0.044 + Math.random() * 0.006).toFixed(3)}`]);
    }
  }, [tick]);
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [log]);

  const stop = (name) => setJobs(js => js.map(j => j.name === name ? { ...j, status: 'failed' } : j));
  const start = (name) => setJobs(js => js.map(j => j.name === name ? { ...j, status: 'running', pct: 1, epoch: 0, loss: 0.12 } : j));

  const sel = jobs.find(j => j.name === selName) || jobs[0];
  const hp = JOB_HP[sel.name] || {};
  const nEpoch = Math.max(2, sel.status === 'completed' ? TRAIN_LOSS.length : sel.epoch || 2);

  return (
    <div>
      <PageHead title="Training Tasks" sub="训练任务 · GPU-accelerated qrun workflow queue"
        actions={<><Btn variant="secondary" icon="sliders-horizontal">qrun Config</Btn><Btn variant="primary" icon="play">New Job</Btn></>} />

      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 14 }}>
        <KPI k="Running" v={jobs.filter(j => j.status === 'running').length.toString()} d="2 GPUs active" dir="flat" />
        <KPI k="Queued" v={jobs.filter(j => j.status === 'queued').length.toString()} d="waiting for GPU" dir="flat" />
        <KPI k="Cluster Util" v="45%" d="4× A100 80GB" dir="flat" />
        <KPI k="Avg Epoch" v="0.34s" d="A100 · batch 800" dir="flat" />
      </div>

      {/* GPU cluster cards */}
      <div className="grid" style={{ gridTemplateColumns: 'repeat(4,1fr)', marginBottom: 14 }}>
        {GPU_CLUSTER.map(g => (
          <div key={g.id} className="card" style={{ padding: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
              <Icon name="cpu" size={15} style={{ color: g.util > 0 ? 'var(--gpu)' : 'var(--fg-3)' }} />
              <span className="mono" style={{ fontSize: 13, color: 'var(--fg-1)' }}>{g.id}</span>
              <span className="tag" style={{ marginLeft: 'auto', fontSize: 10 }}>{g.model}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--fg-2)', marginBottom: 5 }}>
              <span>Util {g.util}%</span><span className="mono">{g.mem}/{g.memTot}GB</span>
            </div>
            <div style={{ height: 5, background: 'var(--bg-4)', borderRadius: 3, overflow: 'hidden', marginBottom: 8 }}>
              <div style={{ width: g.util + '%', height: '100%', background: g.util > 90 ? 'var(--status-warning)' : 'var(--gpu)' }}></div>
            </div>
            <div className="mono" style={{ fontSize: 10.5, color: 'var(--fg-3)', display: 'flex', justifyContent: 'space-between' }}>
              <span>{g.temp}°C · {g.power}W</span>
              <span style={{ color: g.job ? 'var(--accent-bright)' : 'var(--fg-3)' }}>{g.job ? g.job.split('_')[0] : 'idle'}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1.25fr', alignItems: 'start' }}>
        {/* queue */}
        <Card title="Job Queue" meta={jobs.length + ' jobs'} pad={false} style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {jobs.map(j => (
              <div key={j.name} onClick={() => setSelName(j.name)}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', borderBottom: '1px solid var(--line-1)', cursor: 'pointer', background: selName === j.name ? 'var(--accent-ghost)' : 'transparent' }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="mono" style={{ fontSize: 12.5, color: 'var(--fg-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{j.name}</div>
                  <div className="mono muted" style={{ fontSize: 10.5, marginTop: 3 }}>{j.gpu} · ep {j.epoch}/{j.total}</div>
                  <div style={{ marginTop: 7 }}><ProgressBar pct={j.pct} color={j.status === 'completed' ? 'var(--status-success)' : j.status === 'failed' ? 'var(--status-error)' : 'var(--accent)'} /></div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                  <Chip status={j.status} />
                  {j.status === 'running' && <Btn variant="danger" icon="square" onClick={(e) => { e.stopPropagation(); stop(j.name); }}></Btn>}
                  {(j.status === 'failed' || j.status === 'completed') && <Btn variant="ghost" icon="rotate-ccw" onClick={(e) => { e.stopPropagation(); start(j.name); }}></Btn>}
                  {j.status === 'queued' && <Btn variant="ghost" icon="play" onClick={(e) => { e.stopPropagation(); start(j.name); }}></Btn>}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* detail */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <Card title="Loss Curve" meta={sel.name + (sel.status === 'running' ? ' · live' : '')}
            action={<Chip status={sel.status} />}>
            <div style={{ display: 'flex', gap: 22, marginBottom: 12 }}>
              <Stat label="Epoch" value={sel.epoch + '/' + sel.total} />
              <Stat label="Train loss" value={(sel.loss || TRAIN_LOSS[nEpoch - 1] || 0.018).toFixed(4)} cls="down" />
              <Stat label="Valid loss" value={(VALID_LOSS[nEpoch - 1] || 0.020).toFixed(4)} />
              <Stat label="Best IC" value="0.048" cls="up" />
            </div>
            <div style={{ display: 'flex', gap: 16, marginBottom: 8 }}>
              <Legend color="var(--cyan)" label="train" /><Legend color="var(--gpu)" label="valid" />
            </div>
            <LineChart height={170} yFmt={v => v.toFixed(3)} series={[
              { data: TRAIN_LOSS.slice(0, nEpoch), color: 'var(--cyan)', fill: true },
              { data: VALID_LOSS.slice(0, nEpoch), color: 'var(--gpu)', width: 1.5 },
            ]} />
          </Card>

          <div className="grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
            <Card title="Hyperparameters" pad={false}>
              <div style={{ maxHeight: 180, overflow: 'auto' }}>
                <table className="data"><tbody>
                  {Object.entries(hp).map(([k, v]) => (
                    <tr key={k} style={{ cursor: 'default' }}>
                      <td className="muted mono" style={{ fontSize: 12 }}>{k}</td>
                      <td className="num mono" style={{ color: 'var(--cyan)', fontSize: 12 }}>{v}</td>
                    </tr>
                  ))}
                </tbody></table>
              </div>
            </Card>
            <Card title="Epoch Metrics" meta="recent" pad={false}>
              <div style={{ maxHeight: 180, overflow: 'auto' }}>
                <table className="data">
                  <thead><tr><th className="num">Ep</th><th className="num">Train</th><th className="num">Valid</th><th className="num">IC</th></tr></thead>
                  <tbody>
                    {EPOCH_METRICS.map(e => (
                      <tr key={e.ep} style={{ cursor: 'default' }}>
                        <td className="num mono" style={{ color: 'var(--fg-2)', fontSize: 12 }}>{e.ep}</td>
                        <td className="num mono" style={{ fontSize: 12 }}>{e.train.toFixed(4)}</td>
                        <td className="num mono muted" style={{ fontSize: 12 }}>{e.valid.toFixed(4)}</td>
                        <td className="num up" style={{ fontSize: 12 }}>{e.ic.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>

          <Card title="Training Log" meta={sel.status === 'running' ? 'streaming' : 'stdout'} pad={false}>
            <div ref={logRef} style={{ maxHeight: 160, overflow: 'auto', padding: '12px 16px', font: 'var(--text-mono)', fontSize: 11.5, lineHeight: 1.7, background: 'var(--bg-1)', borderRadius: '0 0 var(--r-lg) var(--r-lg)' }}>
              {log.map((l, i) => {
                const isCkpt = l.includes('checkpoint') || l.includes('scheduler');
                return <div key={i} style={{ color: isCkpt ? 'var(--cyan)' : 'var(--fg-2)', whiteSpace: 'nowrap' }}>{l}</div>;
              })}
              {sel.status === 'running' && <div style={{ color: 'var(--accent-bright)' }}>▍</div>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ModelManagement, TrainingTasks });
