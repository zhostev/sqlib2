"use client";

// Model Management (E6-5): Model Zoo with stage chips and metrics.

import { Card, Chip, Empty, num, PageHead, pct } from "@/components/ui";
import { useModels } from "@/lib/hooks";

export default function ModelsPage() {
  const { data, isLoading } = useModels();

  return (
    <>
      <PageHead title="Model Management" sub="模型管理 · Model Zoo、版本、阶段" />
      <Card title="Model Zoo" meta={`${data?.length ?? 0} models`}>
        {isLoading ? (
          <Empty>Loading…</Empty>
        ) : !data?.length ? (
          <Empty>No models yet. Train one from Training Tasks — it auto-registers here.</Empty>
        ) : (
          <table className="data">
            <thead>
              <tr>
                <th>Name</th><th>Type</th><th className="num">Ver</th><th>Stage</th>
                <th className="num">Sharpe</th><th className="num">IC</th><th className="num">Ann. Return</th>
              </tr>
            </thead>
            <tbody>
              {data.map((m) => {
                const ar = pct(m.annual_return != null ? m.annual_return * 100 : null);
                return (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td className="tk">{m.type}</td>
                    <td className="num">v{m.version}</td>
                    <td><Chip kind={m.stage}>{m.stage}</Chip></td>
                    <td className="num">{num(m.sharpe, 2)}</td>
                    <td className="num">{num(m.ic)}</td>
                    <td className={`num ${ar.cls}`}>{ar.text}</td>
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
