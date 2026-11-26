"use client";

import clsx from "clsx";
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LineElement, LinearScale, PointElement, Filler, Tooltip);

interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  status?: "normal" | "warning" | "critical" | "neutral";
  unit: string;
  sparkline: number[];
  isPending?: boolean;
}

const statusColors: Record<NonNullable<MetricCardProps["status"]>, string> = {
  normal: "#22C55E",
  warning: "#F5A524",
  critical: "#EF4444",
  neutral: "#2DD4BF"
};

export function MetricCard({
  title,
  value,
  subtitle,
  status = "neutral",
  unit,
  sparkline,
  isPending = false
}: MetricCardProps): JSX.Element {
  const sparklineValues = sparkline;
  const minValue = sparklineValues.length > 0 ? Math.min(...sparklineValues) : 0;
  const maxValue = sparklineValues.length > 0 ? Math.max(...sparklineValues) : 0;
  const valueRange = Number((maxValue - minValue).toFixed(4));
  const isStable = valueRange === 0;
  const borderColor = statusColors[status];

  return (
    <div
      className={clsx(
        "rounded-2xl border border-white/10 border-l-4 bg-powerCard p-4 shadow-glow transition-transform duration-300 hover:-translate-y-1"
      )}
      style={{ borderLeftColor: borderColor }}
    >
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-white/65">{title}</p>
          <p className="numeric-value mt-2 text-3xl font-semibold tracking-tight text-white">
            {isPending ? "--" : value}
          </p>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/70">
          {isPending ? "Awaiting live data" : "Live"}
        </span>
      </div>

      <div className="h-20">
        {isPending ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/5 text-xs text-white/40">
            Awaiting Firebase field
          </div>
        ) : (
          <Line
            data={{
              labels: sparklineValues.map((_, index) => (index + 1).toString()),
              datasets: [
                {
                  data: sparklineValues,
                  borderColor: "#2DD4BF",
                  backgroundColor: "transparent",
                  fill: false,
                  borderWidth: 2,
                  pointRadius: sparklineValues.length === 1 ? 2 : isStable ? 0 : 1.5,
                  pointHoverRadius: 2,
                  tension: isStable ? 0 : 0.12
                }
              ]
            }}
            options={{
              animation: false,
              plugins: {
                legend: {
                  display: false
                },
                tooltip: {
                  enabled: false
                }
              },
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                x: {
                  display: true,
                  title: {
                    display: true,
                    text:
                      sparklineValues.length > 0
                        ? `Last ${sparklineValues.length} readings`
                        : "No historical readings",
                    color: "rgba(255,255,255,0.55)",
                    font: { size: 8 }
                  },
                  ticks: {
                    color: "rgba(255,255,255,0.55)",
                    font: { size: 8 },
                    autoSkip: false,
                    maxRotation: 0,
                    minRotation: 0,
                    callback: (_value, index) => {
                      const lastIndex = sparklineValues.length - 1;
                      if (index === 0) return "1";
                      if (index === lastIndex) {
                        return String(sparklineValues.length);
                      }
                      return "";
                    }
                  },
                  grid: { display: false }
                },
                y: {
                  display: true,
                  title: {
                    display: false
                  },
                  ticks: {
                    color: "rgba(255,255,255,0.55)",
                    font: { size: 8 },
                    callback: (value) =>
                      unit.length > 0 ? `${value} ${unit}` : String(value)
                  },
                  grid: {
                    color: "rgba(255,255,255,0.05)"
                  },
                  suggestedMin: isStable
                    ? minValue - Math.max(Math.abs(minValue) * 0.01, 0.25)
                    : undefined,
                  suggestedMax: isStable
                    ? maxValue + Math.max(Math.abs(maxValue) * 0.01, 0.25)
                    : undefined
                }
              }
            }}
          />
        )}
      </div>

      <p className="mt-3 text-xs text-white/65">
        {isPending ? "Waiting for live Firebase data." : subtitle}
      </p>
      {!isPending ? (
        <p className="mt-1 text-[11px] text-white/40">
          {isStable ? "Stable trace" : `Observed range ${valueRange.toFixed(2)}`}
        </p>
      ) : null}
    </div>
  );
}
