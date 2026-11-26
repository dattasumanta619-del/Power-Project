"use client";

import {
  Chart as ChartJS,
  ChartData,
  ChartOptions,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
} from "chart.js";
import { Scatter } from "react-chartjs-2";

import { TheftProbabilityPoint } from "@/lib/types";

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend);

interface TheftProbabilityChartProps {
  points: TheftProbabilityPoint[];
}

function formatTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

export function TheftProbabilityChart({ points }: TheftProbabilityChartProps): JSX.Element {
  const timestamps = points.map((point) => point.timestamp);
  const firstTimestamp = timestamps.length ? Math.min(...timestamps) : Date.now() - 60_000;
  const lastTimestamp = timestamps.length ? Math.max(...timestamps) : Date.now();
  const padding = Math.max((lastTimestamp - firstTimestamp) * 0.08, 15_000);
  const xMin = firstTimestamp - padding;
  const xMax = lastTimestamp + padding;

  const data: ChartData<"scatter", { x: number; y: number }[]> = {
    datasets: [
      {
        label: "ML inference",
        data: points.map((point) => ({
          x: point.timestamp,
          y: point.probabilityPercent
        })),
        backgroundColor: points.map((point) =>
          point.probabilityPercent >= 70 ? "#EF4444" : "#22C55E"
        ),
        borderColor: points.map((point) =>
          point.probabilityPercent >= 70 ? "#FCA5A5" : "#86EFAC"
        ),
        borderWidth: 1,
        pointRadius: 5,
        pointHoverRadius: 8
      },
      {
        label: "70% reference threshold",
        data: [
          { x: xMin, y: 70 },
          { x: xMax, y: 70 }
        ],
        showLine: true,
        borderColor: "#F5A524",
        borderDash: [6, 6],
        borderWidth: 1,
        pointRadius: 0,
        pointHoverRadius: 0
      }
    ]
  };

  const options: ChartOptions<"scatter"> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 350 },
    scales: {
      x: {
        type: "linear",
        min: xMin,
        max: xMax,
        title: {
          display: true,
          text: "Time",
          color: "rgba(255,255,255,0.55)",
          font: { family: "Arial", size: 11 }
        },
        ticks: {
          color: "rgba(255,255,255,0.5)",
          maxTicksLimit: 6,
          callback: (value) => formatTime(Number(value))
        },
        grid: { color: "rgba(255,255,255,0.055)" }
      },
      y: {
        min: 0,
        max: 100,
        title: {
          display: true,
          text: "ML theft probability (%)",
          color: "rgba(255,255,255,0.55)",
          font: { family: "Arial", size: 11 }
        },
        ticks: {
          stepSize: 20,
          color: "rgba(255,255,255,0.5)",
          callback: (value) => `${value}%`
        },
        grid: { color: "rgba(255,255,255,0.055)" }
      }
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        filter: (item) => item.datasetIndex === 0,
        callbacks: {
          title: (items) => items.length ? formatTime(Number(items[0].parsed.x)) : "",
          label: (item) => item.parsed.y == null
            ? "ML theft probability: unavailable"
            : `ML theft probability: ${item.parsed.y.toFixed(1)}%`
        }
      }
    }
  };

  return (
    <section className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm text-white/55">Inference history</p>
          <h3 className="mt-1 text-xl font-semibold text-white">Theft probability over time</h3>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/60">
          <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-[#22C55E]" />Below 70%</span>
          <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />70% and above</span>
          <span className="flex items-center gap-2"><i className="w-5 border-t border-dashed border-[#F5A524]" />Threshold</span>
        </div>
      </div>
      {points.length === 0 ? (
        <p className="mb-2 text-sm text-white/45">No valid inference points received while the ESP voltage is live.</p>
      ) : null}
      <div className="h-[280px] w-full sm:h-[320px]">
        <Scatter data={data} options={options} />
      </div>
    </section>
  );
}
