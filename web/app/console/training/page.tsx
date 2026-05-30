"use client";

// Training Tasks (E6-6): job queue + live per-epoch loss curve over the WS hub,
// submit a qrun job, stop a running one. GPU widget lives in the shell sidebar.

import { Play, Square } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { LossChart } from "@/components/Charts";
import { Card, Chip, Empty, PageHead } from "@/components/ui";
import { useJobs, useStopJob, useSubmitJob } from "@/lib/hooks";
import { useWsTopic } from "@/lib/ws";
import type { Job } from "@/lib/types";

const EXAMPLE_YAML = `experiment_name: lightgbm_alpha158
qlib_init: { provider_uri: /data/qlib_cn_1d, region: cn }
task:
  model:
    class: LGBModel
    module_path: qlib.contrib.model.gbdt
    kwargs: { loss: mse, num_boost_round: 100, learning_rate: 0.05 }
  dataset:
    class: DatasetH
    module_path: qlib.data.dataset
    kwargs:
      handler: { class: Alpha158, module_path: qlib.contrib.data.handler,
                 kwargs: { instruments: csi300, start_time: 2010-01-01, end_time: 2020-12-31 } }
      segments: { train: [2010-01-01, 2017-12-31], valid: [2018-01-01, 2018-12-31], test: [2019-01-01, 2020-12-31] }`;

export default function TrainingPage() {
  const { data: jobs } = useJobs();
  const submit = useSubmitJob();
  const stop = useStopJob();
  const [selId, setSelId] = useState<string | null>(null);

  // live loss buffer, keyed off the selected running job
  const [live, setLive] = useState<{ epoch: number; loss: number }[]>([]);
  const selected = jobs?.find((j) => j.id === selId) ?? null;

  // seed the buffer from the job's persisted metrics when selection changes
  useEffect(() => {
    setLive(selected ? selected.metrics.map((m) => ({ epoch: m.epoch, loss: m.loss })) : []);
  }, [selId]); // eslint-disable-line react-hooks/exhaustive-deps

  const topic = selected && selected.status === "running" ? `training:${selected.id}` : null;
  useWsTopic(topic, (ev) => {
    if (ev.type === "progress") {
      setLive((cur) => [...cur, { epoch: ev.data.epoch, loss: ev.data.loss }]);
    }
  });

  async function onSubmit() {
    const job = await submit.mutateAsync({ name: "lgb-a158", qrun_yaml: EXAMPLE_YAML });
    setSelId(job.id);
  }

  const losses = useMemo(() => live.slice(-200), [live]);

  return (
    <>
      <PageHead
        title="Training Tasks"
        sub="训练任务 · GPU 队列、实时损失曲线"
        actions={
          <button className="btn primary" onClick={onSubmit} disabled={submit.isPending}>
            <Play /> Submit qrun
          </button>
        }
      />
      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1.3fr)" }}>
        <Card title="Job Queue" meta={`${jobs?.length ?? 0}`}>
          {!jobs?.length ? (
            <Empty>No jobs. Submit a qrun config to start training.</Empty>
          ) : (
            <table className="data">
              <thead><tr><th>Name</th><th>Status</th><th className="num">Epoch</th><th className="num">GPU</th></tr></thead>
              <tbody>
                {jobs.map((j: Job) => (
                  <tr key={j.id} className={selId === j.id ? "sel" : ""} onClick={() => setSelId(j.id)}>
                    <td>{j.name}<div className="tk" style={{ fontSize: 11 }}>{j.id}</div></td>
                    <td><Chip kind={j.status} pulse={j.status === "running"}>{j.status}</Chip></td>
                    <td className="num">{j.epoch ?? 0}/{j.total_epochs ?? "—"}</td>
                    <td className="num">{j.gpu_id ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card
          title={selected ? `Loss · ${selected.name}` : "Loss"}
          meta={selected ? `${Math.round((selected.progress ?? 0) * 100)}%` : undefined}
          action={
            selected?.status === "running" ? (
              <button className="btn danger" onClick={() => stop.mutate(selected.id)}>
                <Square /> Stop
              </button>
            ) : null
          }
        >
          {!selected ? (
            <Empty>Select a job to see its live loss curve.</Empty>
          ) : losses.length ? (
            <LossChart losses={losses} />
          ) : (
            <Empty>Waiting for first epoch…</Empty>
          )}
        </Card>
      </div>
    </>
  );
}
