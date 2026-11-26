"use client";

import { useEffect, useState } from "react";

import { TheftProbabilityChart } from "@/components/charts/TheftProbabilityChart";
import { RelayToggle } from "@/components/ui/RelayToggle";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { useDataContext } from "@/context/DataContext";
import {
  RelayControl,
  subscribeToRelayControl
} from "@/lib/firebaseReads";
import { getVoltageCondition, NOMINAL_VOLTAGE, VOLTAGE_TOLERANCE } from "@/lib/voltageCondition";

function ProbabilityCard({
  probability,
  updatedAt,
  isDisconnected
}: {
  probability: number | null;
  updatedAt: number | null;
  isDisconnected: boolean;
}): JSX.Element {
  const color = probability === null
    ? "#94A3B8"
    : probability >= 70
      ? "#EF4444"
      : probability >= 40
        ? "#F5A524"
        : "#22C55E";

  return (
    <section className="rounded-2xl border border-white/10 border-l-4 bg-powerCard p-5 shadow-glow" style={{ borderLeftColor: color }}>
      <p className="text-sm text-white/55">Theft probability</p>
      <div className="mt-5 flex items-end justify-between gap-3">
        <p className="numeric-value text-5xl font-semibold leading-none text-white">
          {isDisconnected || probability === null ? "--" : `${probability.toFixed(1)}%`}
        </p>
        {probability !== null && !isDisconnected ? (
          <span className="rounded-full px-3 py-1 text-xs font-medium" style={{ color, backgroundColor: `${color}20` }}>
            {probability >= 70 ? "Elevated" : probability >= 40 ? "Guarded" : "Low"}
          </span>
        ) : null}
      </div>
      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-[width] duration-500"
          style={{ width: `${isDisconnected || probability === null ? 0 : probability}%`, backgroundColor: color }}
        />
      </div>
      <p className="mt-4 text-sm text-white/65">
        {isDisconnected
          ? "Unavailable while the ESP voltage is 0 V."
          : probability === null
            ? "Unavailable until a valid model inference is received."
            : updatedAt === null
              ? "Latest valid model output."
              : `Last inference: ${new Date(updatedAt).toLocaleString()}`}
      </p>
    </section>
  );
}

function PowerQualityCard({
  voltage,
  isAvailable
}: {
  voltage: number;
  isAvailable: boolean;
}): JSX.Element {
  const condition = isAvailable ? getVoltageCondition(voltage) : null;
  const rows = [
    { label: "Voltage sag", detected: condition?.label === "Sag" },
    { label: "Voltage swell", detected: condition?.label === "Swell" }
  ];

  return (
    <section className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm text-white/55">Power quality condition</p>
          <h3 className="mt-2 text-xl font-semibold text-white">Voltage profile</h3>
        </div>
        <p className="numeric-value text-lg font-semibold text-white">
          {isAvailable ? `${voltage.toFixed(2)} V` : "Unavailable"}
        </p>
      </div>
      <div className="mt-5 space-y-3">
        {rows.map(({ label, detected }) => {
          const color = !isAvailable ? "#94A3B8" : detected ? "#EF4444" : "#22C55E";
          return (
            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.025] px-4 py-3" key={label}>
              <span className="text-sm text-white/75">{label}</span>
              <span className="flex items-center gap-2 text-sm font-medium" style={{ color }}>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                {!isAvailable ? "Unavailable" : detected ? "Detected" : "Not detected"}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-white/45">
        Nominal {NOMINAL_VOLTAGE} V · ±{VOLTAGE_TOLERANCE * 100}% operating band
      </p>
    </section>
  );
}

export default function AnomalyPage(): JSX.Element {
  const {
    latest,
    theftDetected,
    connectionStatus,
    mlTheftProbabilityPercent,
    mlProbabilityUpdatedAt,
    mlProbabilityHistory
  } = useDataContext();
  const [relayControl, setRelayControl] = useState<RelayControl | null>(null);
  const [isRelayLoading, setIsRelayLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = subscribeToRelayControl(
      (control) => {
        setRelayControl(control);
        setIsRelayLoading(false);
      },
      () => {
        setRelayControl(null);
        setIsRelayLoading(false);
      }
    );
    if (!unsubscribe) setIsRelayLoading(false);
    return () => unsubscribe?.();
  }, []);

  const isVoltageAvailable =
    connectionStatus === "connected" &&
    Number.isFinite(latest.voltage) &&
    latest.voltage > 0;
  const isDisconnected = connectionStatus === "connected" && latest.voltage === 0;

  return (
    <div className="space-y-6">
      <StatusBanner theftDetected={theftDetected} isDisconnected={isDisconnected} />

      <section className="grid gap-6 xl:grid-cols-3">
        <ProbabilityCard
          probability={mlTheftProbabilityPercent}
          updatedAt={mlProbabilityUpdatedAt}
          isDisconnected={isDisconnected}
        />
        <PowerQualityCard voltage={latest.voltage} isAvailable={isVoltageAvailable} />
        <RelayToggle control={relayControl} isLoading={isRelayLoading} />
      </section>

      <TheftProbabilityChart points={mlProbabilityHistory} />
    </div>
  );
}
