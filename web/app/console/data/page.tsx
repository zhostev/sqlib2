"use client";

// Data Management (E6-3): data-source table + health chips; Sync triggers an
// async job and the row reflects running -> completed via the WS hub.

import { RefreshCw } from "lucide-react";
import { useState } from "react";
import { Card, Chip, Empty, PageHead } from "@/components/ui";
import { useDataSources, useSyncSource } from "@/lib/hooks";
import { useWsTopic } from "@/lib/ws";

export default function DataPage() {
  const { data, isLoading } = useDataSources();
  const sync = useSyncSource();
  const [syncing, setSyncing] = useState<Record<string, string>>({});

  // Subscribe to each source's sync topic to show live status.
  // (One source at a time is typical; the hub multiplexes the rest.)
  const activeId = Object.keys(syncing)[0] ?? null;
  useWsTopic(activeId ? `data:${activeId}` : null, (ev) => {
    if (ev.type === "status") {
      setSyncing((s) => ({ ...s, [ev.topic.split(":")[1]]: ev.data.status }));
    }
  });

  async function onSync(id: string) {
    setSyncing((s) => ({ ...s, [id]: "running" }));
    await sync.mutateAsync(id);
  }

  return (
    <>
      <PageHead title="Data Management" sub="数据管理 · 行情数据源、健康检查、版本" />
      <Card title="Data Sources" meta={`${data?.length ?? 0} sources`}>
        {isLoading ? (
          <Empty>Loading…</Empty>
        ) : !data?.length ? (
          <Empty>No data sources. Create one via POST /api/data/sources.</Empty>
        ) : (
          <table className="data">
            <thead>
              <tr>
                <th>Name</th><th>Universe</th><th>Freq</th><th className="num">Instruments</th>
                <th className="num">Gaps</th><th>Health</th><th>Last update</th><th></th>
              </tr>
            </thead>
            <tbody>
              {data.map((ds) => {
                const live = syncing[ds.id];
                const health = live === "running" ? "running" : ds.health;
                return (
                  <tr key={ds.id}>
                    <td>{ds.name}</td>
                    <td className="tk">{ds.universe}</td>
                    <td className="tk">{ds.freq}</td>
                    <td className="num">{ds.instruments.toLocaleString()}</td>
                    <td className="num">{ds.gaps}</td>
                    <td>
                      <Chip kind={health} pulse={live === "running"}>
                        {live === "running" ? "syncing" : ds.health}
                      </Chip>
                    </td>
                    <td className="tk">{ds.last_update?.slice(0, 16).replace("T", " ") ?? "—"}</td>
                    <td>
                      <button
                        className="btn secondary"
                        disabled={live === "running"}
                        onClick={() => onSync(ds.id)}
                      >
                        <RefreshCw /> Sync
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
