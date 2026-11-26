"use client";

import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  DoughnutController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from "chart.js";
import { Doughnut, Line } from "react-chartjs-2";

ChartJS.register(
  ArcElement,
  DoughnutController,
  Tooltip,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement
);

interface TempGaugeProps {
  temperature: number;
  history: number[];
  isPending?: boolean;
}

export function TempGauge({
  temperature,
  history,
  isPending = false
}: TempGaugeProps): JSX.Element {
  const recent = history.slice(-10);
  const max = 80;
  const bounded = Math.min(temperature, max);
  const hasVariation =
    recent.length > 1 &&
    recent.some((value) => value !== recent[0]);

  return (
    <div className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="text-sm text-white/55">
            Thermal envelope
          </p>
          <h3 className="mt-2 text-xl font-semibold text-white">
            Cabinet temperature and drift
          </h3>
        </div>
        <div className="rounded-full bg-[#2DD4BF]/10 px-3 py-1 text-xs text-[#2DD4BF]">
          {isPending ? "Awaiting live data" : "Active sensing"}
        </div>
      </div>

      {isPending ? (
        <div className="flex h-52 items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/5 text-sm text-white/45">
          Waiting for live temperature readings from Firebase.
        </div>
      ) : (
      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-center">
        <div className="relative mx-auto h-52 w-52">
          <Doughnut
            data={{
              labels: ["Temperature", "Headroom"],
              datasets: [
                {
                  data: [bounded, Math.max(max - bounded, 0)],
                  backgroundColor: ["#2DD4BF", "rgba(255,255,255,0.08)"],
                  borderWidth: 0
                }
              ]
            }}
            options={{
              animation: false,
              cutout: "72%",
              plugins: {
                legend: {
                  display: false
                }
              },
              maintainAspectRatio: false
            }}
          />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <p className="numeric-value text-4xl font-semibold text-white">{temperature.toFixed(1)}</p>
            <p className="text-sm uppercase tracking-[0.22em] text-white/55">C</p>
          </div>
        </div>

        <div className="h-52">
          <Line
            data={{
              labels: recent.map((_, index) => String(index + 1)),
              datasets: [
                {
                  data: recent,
                  borderColor: "#2DD4BF",
                  backgroundColor: "rgba(45,212,191,0.14)",
                  fill: true,
                  pointRadius: hasVariation ? 1.5 : 0,
                  tension: hasVariation ? 0.12 : 0
                }
              ]
            }}
            options={{
              animation: false,
              maintainAspectRatio: false,
              plugins: {
                legend: {
                  display: false
                }
              },
              scales: {
                x: {
                  title: {
                    display: true,
                    text: `Last ${recent.length} live readings`,
                    color: "rgba(255,255,255,0.55)",
                    font: { size: 8 }
                  },
                  grid: {
                    display: false
                  },
                  ticks: {
                    color: "rgba(255,255,255,0.55)",
                    callback: (_value, index) =>
                      index === 0
                        ? "1"
                        : index === recent.length - 1
                          ? String(recent.length)
                          : ""
                  }
                },
                y: {
                  grid: {
                    color: "rgba(255,255,255,0.05)"
                  },
                  ticks: {
                    color: "rgba(255,255,255,0.55)",
                    callback: (value) => `${value} C`
                  },
                  suggestedMax: hasVariation ? undefined : temperature + 1
                }
              }
            }}
          />
        </div>
      </div>
      )}
      {!isPending ? (
        <p className="mt-4 text-xs text-white/55">
          {hasVariation
            ? "Thermal trend reflects true sample changes only."
            : "Temperature trace is flat because the incoming sensor reading is unchanged."}
        </p>
      ) : null}
    </div>
  );
}
