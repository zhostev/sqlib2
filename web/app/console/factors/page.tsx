"use client";

// Factor Lab (E6-4): factor list + selected detail (expression, IC/IR, monthly IC).

import { useState } from "react";
import { MonthlyICChart } from "@/components/Charts";
import { Card, Empty, KPI, num, PageHead } from "@/components/ui";
import { useFactor, useFactors } from "@/lib/hooks";

export default function FactorsPage() {
  const { data: factors, isLoading } = useFactors();
  const [selId, setSelId] = useState<string | null>(null);
  const { data: factor, isFetching } = useFactor(selId);

  return (
    <>
      <PageHead title="Factor Lab" sub="特征管理 · Alpha158 / Alpha360 因子与 IC 检验" />
      <div className="grid" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1.4fr)" }}>
        <Card title="Factors" meta={`${factors?.length ?? 0}`}>
          {isLoading ? (
            <Empty>Loading…</Empty>
          ) : (
            <div style={{ maxHeight: 560, overflowY: "auto", margin: -18 }}>
              <table className="data">
                <thead><tr><th>Name</th><th>Dataset</th></tr></thead>
                <tbody>
                  {factors?.map((f) => (
                    <tr key={f.id} className={selId === f.id ? "sel" : ""} onClick={() => setSelId(f.id)}>
                      <td className="tk">{f.name}</td>
                      <td><span className="tag">{f.dataset}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title={factor ? factor.name : "Detail"} meta={isFetching ? "computing IC…" : factor?.dataset}>
          {!factor ? (
            <Empty>Select a factor to compute its IC/IR.</Empty>
          ) : (
            <>
              <div className="muted" style={{ fontFamily: "var(--font-mono)", fontSize: 13, marginBottom: 16,
                background: "var(--bg-1)", padding: "10px 12px", borderRadius: "var(--r-md)",
                border: "1px solid var(--line-1)" }}>
                {factor.expression}
              </div>
              <div className="grid" style={{ gridTemplateColumns: "repeat(3,1fr)", marginBottom: 18 }}>
                <KPI k="IC" v={num(factor.ic)} />
                <KPI k="Rank IC" v={num(factor.rank_ic)} />
                <KPI k="IR" v={num(factor.ir)} />
              </div>
              <div className="muted" style={{ font: "var(--text-label)", textTransform: "uppercase",
                letterSpacing: ".04em", marginBottom: 8 }}>Monthly IC</div>
              {factor.monthly_ic.length ? (
                <MonthlyICChart values={factor.monthly_ic} />
              ) : (
                <Empty>No IC series (data unavailable in this environment).</Empty>
              )}
            </>
          )}
        </Card>
      </div>
    </>
  );
}
