"use client";

import { useState } from "react";
import {
  CategoryScale,
  Chart as ChartJS,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from "chart.js";
import { Line } from "react-chartjs-2";
import { VoltageCondition } from "@/lib/voltageCondition";

ChartJS.register(CategoryScale, LineElement, LinearScale, PointElement, Tooltip);

interface ElectricalQualityCardProps {
  voltage: number;
  voltageHistory: number[];
  frequencyHistory: number[];
  powerFactorHistory: number[];
  voltageCondition: VoltageCondition;
  frequency?: number;
  powerFactor: number;
  isLive: boolean;
}

const statusColors = {
  normal: "#22C55E",
  warning: "#F5A524",
  critical: "#EF4444"
};

function VoltageTrend({ values }: { values: number[] }): JSX.Element {
  if (values.length === 0) {
    return (
      <p className="flex h-24 items-center justify-center text-xs text-white/50">
        Awaiting historical voltage readings
      </p>
    );
  }

  return (
    <div className="h-24">
      <Line
        data={{
          labels: values.map((_, index) => String(index + 1)),
          datasets: [
            {
              data: values,
              borderColor: "#2DD4BF",
              backgroundColor: "transparent",
              borderWidth: 2,
              pointRadius: values.length === 1 ? 2 : 1,
              tension: 0.12
            }
          ]
        }}
        options={{
          animation: false,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: {
            x: {
              title: {
                display: true,
                text: `Last ${values.length} readings`,
                color: "rgba(255,255,255,0.55)",
                font: { size: 8 }
              },
              ticks: {
                autoSkip: false,
                maxRotation: 0,
                minRotation: 0,
                color: "rgba(255,255,255,0.55)",
                font: { size: 8 },
                callback: (_value, index) =>
                  index === 0
                    ? "1"
                    : index === values.length - 1
                      ? String(values.length)
                      : ""
              },
              grid: { display: false }
            },
            y: {
              title: { display: false },
              ticks: {
                color: "rgba(255,255,255,0.55)",
                font: { size: 8 },
                callback: (value) => `${value} V`
              },
              grid: { color: "rgba(255,255,255,0.05)" }
            }
          }
        }}
      />
    </div>
  );
}

function SensorTrend({
  values,
  unit,
  label
}: {
  values: number[];
  unit: string;
  label: string;
}): JSX.Element {
  if (values.length === 0) {
    return (
      <p className="flex h-24 items-center justify-center text-xs text-white/50">
        Awaiting live {label} readings
      </p>
    );
  }

  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const isFlat = minValue === maxValue;
  const padding = Math.max(Math.abs(minValue) * 0.05, 0.1);

  return (
    <div className="h-24">
      <Line
        data={{
          labels: values.map((_, index) => String(index + 1)),
          datasets: [
            {
              label,
              data: values,
              borderColor: "#2DD4BF",
              backgroundColor: "transparent",
              borderWidth: 2,
              pointRadius: values.length === 1 ? 2 : 0,
              tension: 0
            }
          ]
        }}
        options={{
          animation: false,
          maintainAspectRatio: false,
          plugins: { legend: { display: false }, tooltip: { enabled: false } },
          scales: {
            x: {
              title: {
                display: true,
                text: `Last ${values.length} readings`,
                color: "rgba(255,255,255,0.55)",
                font: { size: 8 }
              },
              ticks: {
                autoSkip: false,
                maxRotation: 0,
                minRotation: 0,
                color: "rgba(255,255,255,0.55)",
                font: { size: 8 },
                callback: (_value, index) =>
                  index === 0
                    ? "1"
                    : index === values.length - 1
                      ? String(values.length)
                      : ""
              },
              grid: { display: false }
            },
            y: {
              ticks: {
                color: "rgba(255,255,255,0.55)",
                font: { size: 8 },
                callback: (value) => unit ? `${value} ${unit}` : String(value)
              },
              suggestedMin: isFlat ? minValue - padding : undefined,
              suggestedMax: isFlat ? maxValue + padding : undefined,
              grid: { color: "rgba(255,255,255,0.05)" }
            }
          }
        }}
      />
    </div>
  );
}

export function ElectricalQualityCard({
  voltage,
  voltageHistory,
  frequencyHistory,
  powerFactorHistory,
  voltageCondition,
  frequency,
  powerFactor,
  isLive
}: ElectricalQualityCardProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        aria-haspopup="dialog"
        className="w-full rounded-2xl border border-white/10 border-l-4 bg-powerCard p-4 text-left shadow-glow transition hover:border-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2DD4BF]"
        onClick={() => setIsOpen(true)}
        style={{ borderLeftColor: statusColors[voltageCondition.status] }}
        type="button"
      >
        <span className="flex items-center justify-between gap-3">
          <span className="text-base font-semibold text-white">
            Electrical Quality
          </span>
          <span
            className="rounded-full border px-2.5 py-1 text-xs font-semibold"
            style={{
              borderColor: statusColors[voltageCondition.status],
              color: statusColors[voltageCondition.status]
            }}
          >
            {voltageCondition.label}
          </span>
        </span>
        <span className="mt-4 grid grid-cols-3 gap-2">
          <span>
            <span className="block text-xs text-white/50">Voltage</span>
            <span
              className="numeric-value mt-1 block text-lg font-semibold"
              style={{ color: statusColors[voltageCondition.status] }}
            >
              {voltage.toFixed(2)} V
            </span>
          </span>
          <span>
            <span className="block text-xs text-white/50">Frequency</span>
            {isLive && frequency !== undefined ? (
              <span className="numeric-value mt-1 block text-lg font-semibold text-white">
                {frequency.toFixed(2)} Hz
              </span>
            ) : (
              <span className="mt-1 block text-xs text-white/55">Awaiting live data</span>
            )}
          </span>
          <span>
            <span className="block text-xs text-white/50">Power Factor</span>
            {isLive ? (
              <span className="numeric-value mt-1 block text-lg font-semibold text-white">
                {powerFactor.toFixed(2)}
              </span>
            ) : (
              <span className="mt-1 block text-xs text-white/55">Awaiting live data</span>
            )}
          </span>
        </span>
        <span className="mt-4 block text-xs font-medium text-white/65">
          Click for details <span aria-hidden="true">→</span>
        </span>
      </button>

      {isOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4"
          role="presentation"
        >
          <section
            aria-labelledby="electrical-quality-title"
            aria-modal="true"
            className="my-auto w-full max-w-5xl rounded-2xl border border-white/10 bg-powerCard p-6 shadow-2xl"
            role="dialog"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2
                  className="text-xl font-semibold text-white"
                  id="electrical-quality-title"
                >
                  Electrical Quality
                </h2>
                <p className="mt-1 text-sm text-white/55">
                  Live readings and available trends
                </p>
              </div>
              <button
                className="rounded-lg border border-white/10 px-3 py-2 text-sm text-white/70 hover:bg-white/10"
                onClick={() => setIsOpen(false)}
                type="button"
              >
                Close
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <article className="rounded-xl border border-white/10 bg-powerCard p-4">
                <h3 className="text-sm text-white/60">Voltage</h3>
                <p
                  className="numeric-value mt-2 text-2xl font-semibold"
                  style={{ color: statusColors[voltageCondition.status] }}
                >
                  {voltage.toFixed(2)} V
                </p>
                <p
                  className="mt-2 text-sm"
                  style={{ color: statusColors[voltageCondition.status] }}
                >
                  {voltageCondition.label}
                </p>
                <VoltageTrend values={voltageHistory} />
                <p className="mt-3 text-xs leading-5 text-white/60">
                  {voltageCondition.subtitle}. A sag means voltage is below this
                  system’s normal band; a swell means it is above the band.
                </p>
              </article>

              <article className="rounded-xl border border-white/10 bg-powerCard p-4">
                <h3 className="text-sm text-white/60">Frequency</h3>
                <p className="numeric-value mt-2 text-2xl font-semibold text-white">
                  {isLive && frequency !== undefined
                    ? `${frequency.toFixed(2)} Hz`
                    : "Awaiting live data"}
                </p>
                {isLive && frequency !== undefined ? (
                  <p className="mt-2 text-sm text-white/60">Live reading</p>
                ) : null}
                <SensorTrend
                  values={frequencyHistory}
                  unit="Hz"
                  label="frequency"
                />
                <p className="mt-3 text-xs leading-5 text-white/60">
                  50 Hz is the nominal reference. A sustained deviation could
                  indicate grid or generator instability.
                </p>
              </article>

              <article className="rounded-xl border border-white/10 bg-powerCard p-4">
                <h3 className="text-sm text-white/60">Power Factor</h3>
                <p className="numeric-value mt-2 text-2xl font-semibold text-white">
                  {isLive ? powerFactor.toFixed(2) : "Awaiting live data"}
                </p>
                {isLive ? (
                  <p className="mt-2 text-sm text-white/60">Live reading</p>
                ) : null}
                <SensorTrend
                  values={powerFactorHistory}
                  unit=""
                  label="power factor"
                />
                <p className="mt-3 text-xs leading-5 text-white/60">
                  A low value can indicate reactive load. A mostly resistive
                  load generally has a power factor closer to 1.
                </p>
              </article>
            </div>
          </section>
        </div>
      ) : null}
    </>
  );
}
