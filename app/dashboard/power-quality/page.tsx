"use client";

import { ConsumptionBar } from "@/components/charts/ConsumptionBar";
import { DualCurrentChart } from "@/components/charts/DualCurrentChart";
import { SineWave } from "@/components/charts/SineWave";
import { TempGauge } from "@/components/charts/TempGauge";
import { MetricCard } from "@/components/ui/MetricCard";
import { ElectricalQualityCard } from "@/components/ui/ElectricalQualityCard";
import { useDataContext } from "@/context/DataContext";
import { getVoltageCondition } from "@/lib/voltageCondition";

function getSeries(history: number[], count = 12): number[] {
  return history.slice(-count);
}

export default function PowerQualityPage(): JSX.Element {
  const {
    latest,
    history,
    realtimeLoading,
    historyLoading,
    alertsLoading,
    connectionStatus,
    hasLiveClimateReadings,
    temperatureTrend,
    humidityTrend,
    frequencyTrend,
    powerFactorTrend
  } =
    useDataContext();
  const voltageCondition = getVoltageCondition(latest.voltage);

  const metrics = [
    {
      title: "Power",
      unit: "W",
      value: `${latest.power.toFixed(2)} W`,
      subtitle: "Real-time active load",
      sparkline: getSeries(history.map((item) => item.power)),
      status: "neutral" as const
    },
    {
      title: "Energy",
      unit: "kWh",
      value: `${latest.energy_kwh.toFixed(4)} kWh`,
      subtitle: "Accumulated feeder energy",
      sparkline: getSeries(history.map((item) => item.energy_kwh)),
      status: "neutral" as const
    },
    {
      title: "Temperature",
      unit: "\u00B0C",
      value: `${latest.temperature.toFixed(1)} C`,
      subtitle: "Cabinet thermal profile",
      sparkline: temperatureTrend,
      status: "neutral" as const,
      isPending: !hasLiveClimateReadings
    },
    {
      title: "Humidity",
      unit: "%",
      value: `${latest.humidity.toFixed(1)} %`,
      subtitle: "Ambient enclosure moisture",
      sparkline: humidityTrend,
      status: "neutral" as const,
      isPending: !hasLiveClimateReadings
    }
  ];

  const isLoading = realtimeLoading || historyLoading || alertsLoading;

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-powerCard p-6 shadow-glow">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm text-white/45">
              Power quality overview
            </p>
            <h2 className="mt-2 text-3xl font-semibold text-white">
              Live feeder health and waveform insight
            </h2>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/65">
            {isLoading
              ? "Loading telemetry..."
              : `Live ESP32 update: ${new Date(latest.timestamp).toLocaleString()}`}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <ElectricalQualityCard
          voltage={latest.voltage}
          voltageHistory={getSeries(history.map((item) => item.voltage))}
          frequencyHistory={frequencyTrend}
          powerFactorHistory={powerFactorTrend}
          voltageCondition={voltageCondition}
          frequency={latest.frequency}
          powerFactor={latest.power_factor}
          isLive={connectionStatus === "connected"}
        />
        {metrics.map((metric) => (
          <MetricCard key={metric.title} {...metric} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        <SineWave
          voltage={latest.voltage}
          isLive={connectionStatus === "connected"}
        />
        <TempGauge
          temperature={latest.temperature}
          history={temperatureTrend}
          isPending={!hasLiveClimateReadings}
        />
      </section>

      <section className="grid gap-6 xl:grid-cols-2">
        <DualCurrentChart history={history} hasSecondary={false} />
        <ConsumptionBar history={history} />
      </section>

      <section className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-sm text-white/55">Event table</p>
            <h3 className="mt-2 text-xl font-semibold text-white">Recent grid events</h3>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">
            0 live events
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="text-white/45">
              <tr>
                <th className="px-3 py-3 font-medium">Time</th>
                <th className="px-3 py-3 font-medium">Title</th>
                <th className="px-3 py-3 font-medium">Severity</th>
                <th className="px-3 py-3 font-medium">Message</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-white/5 text-white/60">
                <td className="px-3 py-4">--</td>
                <td className="px-3 py-4">No event feed connected yet</td>
                <td className="px-3 py-4">Pending</td>
                <td className="px-3 py-4">
                  Voltage, current, power, energy, temperature, humidity, and
                  power factor are live. Event and anomaly feeds are still
                  waiting for real Firebase paths.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
