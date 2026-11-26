"use client";

import {
  CategoryScale,
  Chart as ChartJS,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip
} from "chart.js";
import { Line } from "react-chartjs-2";

import { getVoltageCondition } from "@/lib/voltageCondition";

ChartJS.register(CategoryScale, LineElement, LinearScale, PointElement, Tooltip);

interface SineWaveProps {
  voltage: number;
  isLive: boolean;
}

const statusColors = {
  normal: "#22C55E",
  warning: "#F5A524"
};

export function SineWave({ voltage, isLive }: SineWaveProps): JSX.Element {
  const voltageCondition = getVoltageCondition(voltage);
  const statusColor = statusColors[voltageCondition.status];
  const yLimit = Math.max(15, Math.ceil(Math.abs(voltage) / 5) * 5);
  const waveform = Array.from({ length: 121 }, (_, index) => {
    const angle = (index / 120) * Math.PI * 4;
    return Number((voltage * Math.sin(angle)).toFixed(2));
  });

  return (
    <div className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm text-white/55">Voltage profile</p>
          <h3 className="mt-2 text-xl font-semibold text-white">
            AC voltage waveform
          </h3>
        </div>
        <span
          className="shrink-0 rounded-full px-3 py-1 text-xs"
          style={{
            backgroundColor: `${statusColor}20`,
            color: statusColor
          }}
        >
          {voltageCondition.label}
        </span>
      </div>

      <div className="h-72">
        <Line
          data={{
            labels: waveform.map((_, index) => String(index)),
            datasets: [
              {
                label: "Voltage waveform",
                data: waveform,
                borderColor: statusColor,
                backgroundColor: "transparent",
                borderWidth: 2,
                pointRadius: 0,
                tension: 0
              }
            ]
          }}
          options={{
            animation: false,
            maintainAspectRatio: false,
            plugins: {
              legend: { display: false },
              tooltip: { enabled: false }
            },
            scales: {
              x: {
                title: {
                  display: true,
                  text: "AC cycle",
                  color: "rgba(255,255,255,0.55)"
                },
                grid: { color: "rgba(255,255,255,0.05)" },
                ticks: { display: false }
              },
              y: {
                min: -yLimit,
                max: yLimit,
                title: {
                  display: true,
                  text: "Voltage (V)",
                  color: "rgba(255,255,255,0.55)"
                },
                grid: { color: "rgba(255,255,255,0.08)" },
                ticks: {
                  color: "rgba(255,255,255,0.55)",
                  callback: (value) => `${value} V`
                }
              }
            }
          }}
        />
      </div>
      <p className="mt-3 text-xs leading-5 text-white/55">
        {isLive ? "Live" : "Demo"} voltage: {voltage.toFixed(2)} V. Waveform amplitude
        follows this reading; the normal range is 10.8–13.2 V.
      </p>
    </div>
  );
}
