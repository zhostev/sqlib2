"use client";

import ReactECharts from "echarts-for-react";

const AXIS = "#5D6675";
const GRID = "rgba(255,255,255,0.06)";
const MONO = "IBM Plex Mono, monospace";

const base = (extra: any) => ({
  backgroundColor: "transparent",
  grid: { left: 44, right: 16, top: 16, bottom: 28 },
  textStyle: { color: AXIS, fontFamily: MONO, fontSize: 11 },
  ...extra,
});

export function LossChart({ losses }: { losses: { epoch: number; loss: number }[] }) {
  const option = base({
    xAxis: {
      type: "category",
      data: losses.map((d) => d.epoch),
      axisLine: { lineStyle: { color: GRID } },
      axisLabel: { color: AXIS },
    },
    yAxis: {
      type: "value",
      scale: true,
      splitLine: { lineStyle: { color: GRID } },
      axisLabel: { color: AXIS },
    },
    tooltip: { trigger: "axis" },
    series: [
      {
        type: "line",
        data: losses.map((d) => d.loss),
        smooth: true,
        symbol: "none",
        lineStyle: { color: "#3B82F6", width: 2 },
        areaStyle: {
          color: {
            type: "linear", x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: "rgba(59,130,246,0.25)" },
              { offset: 1, color: "rgba(59,130,246,0)" },
            ],
          },
        },
      },
    ],
  });
  return <ReactECharts option={option} style={{ height: 260 }} notMerge />;
}

// Monthly IC bars — red positive / green negative (China convention).
export function MonthlyICChart({ values }: { values: number[] }) {
  const option = base({
    xAxis: {
      type: "category",
      data: values.map((_, i) => i + 1),
      axisLine: { lineStyle: { color: GRID } },
      axisLabel: { color: AXIS },
    },
    yAxis: { type: "value", splitLine: { lineStyle: { color: GRID } }, axisLabel: { color: AXIS } },
    tooltip: { trigger: "axis" },
    series: [
      {
        type: "bar",
        data: values.map((v) => ({
          value: v,
          itemStyle: { color: v >= 0 ? "#F6465D" : "#16C784" },
        })),
      },
    ],
  });
  return <ReactECharts option={option} style={{ height: 220 }} notMerge />;
}
