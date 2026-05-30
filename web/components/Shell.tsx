"use client";

// App shell: sidebar nav + topbar + live GPU widget (E6-1, E6-6).

import {
  Boxes,
  Cpu,
  Database,
  FunctionSquare,
  LogOut,
  Play,
  Search,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { getToken, setToken } from "@/lib/api";
import { useGpu } from "@/lib/hooks";

const NAV = [
  { group: "Research 研究", items: [
    { href: "/console/data", label: "Data Management 数据管理", icon: Database },
    { href: "/console/factors", label: "Factor Lab 特征管理", icon: FunctionSquare },
    { href: "/console/models", label: "Model Management 模型管理", icon: Boxes },
    { href: "/console/training", label: "Training Tasks 训练任务", icon: Play },
  ]},
];

function GpuWidget() {
  const { data } = useGpu();
  const g = data?.[0];
  const pct = g ? Math.round(g.util) : 0;
  return (
    <div className="gpu-widget">
      <div className="top"><Cpu /> GPU {g ? g.gpu_id : 0} · {g?.name ?? "—"}</div>
      <div className="val">
        {pct}% · {g ? `${g.mem_used.toFixed(1)} / ${g.mem_total.toFixed(0)} GB` : "—"}
      </div>
      <div className="meter"><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) router.replace("/login");
  }, [router]);

  const crumb = NAV[0].items.find((i) => pathname.startsWith(i.href))?.label ?? "SQLib";

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <img src="/logo-mark.svg" alt="SQLib" />
          <span className="wm">SQ<b>Lib</b></span>
        </div>
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="nav-group">{g.group}</div>
            {g.items.map((it) => {
              const Icon = it.icon;
              const active = pathname.startsWith(it.href);
              return (
                <a key={it.href} className={`nav-item ${active ? "active" : ""}`} href={it.href}>
                  <Icon />
                  <span>{it.label}</span>
                </a>
              );
            })}
          </div>
        ))}
        <div className="spacer" />
        <GpuWidget />
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="crumb">{crumb.split(" ")[0]}<small>{crumb.split(" ").slice(1).join(" ")}</small></div>
          <div className="right">
            <div className="universe"><Search style={{ width: 14, height: 14 }} /> CSI300</div>
            <div
              className="avatar"
              title="Logout"
              onClick={() => { setToken(null); router.replace("/login"); }}
            >
              <LogOut style={{ width: 16, height: 16 }} />
            </div>
          </div>
        </header>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
