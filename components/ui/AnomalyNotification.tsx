"use client";

import { useEffect, useRef, useState } from "react";

import { writeRelayCutCommand } from "@/lib/firebaseWrites";
import { VoltageCondition } from "@/lib/voltageCondition";

interface AnomalyNotificationProps {
  isConnected: boolean;
  isDetected: boolean;
  probabilityPercent: number | null;
  voltage: number;
  voltageCondition: VoltageCondition;
}

export function AnomalyNotification({
  isConnected,
  isDetected,
  probabilityPercent,
  voltage,
  voltageCondition
}: AnomalyNotificationProps): JSX.Element | null {
  const [isOpen, setIsOpen] = useState(false);
  const [commandState, setCommandState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const wasAlertActive = useRef(false);
  const isVoltageWarning = isConnected && voltageCondition.status === "warning";
  const hasAlert = isDetected || isVoltageWarning;
  const alertColor = isDetected ? "#EF4444" : "#F5A524";

  const handleTurnOffGrid = async (): Promise<void> => {
    if (commandState === "sending" || commandState === "sent") {
      return;
    }

    setCommandState("sending");
    try {
      const wasWritten = await writeRelayCutCommand();
      if (!wasWritten) {
        throw new Error("Firebase is unavailable");
      }
      setCommandState("sent");
    } catch {
      setCommandState("error");
    }
  };

  useEffect(() => {
    if (hasAlert && !wasAlertActive.current) {
      setIsOpen(true);
    }

    wasAlertActive.current = hasAlert;
  }, [hasAlert]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="presentation"
    >
      <section
        aria-labelledby="anomaly-notification-title"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl border border-white/10 border-l-4 bg-powerCard p-6 shadow-2xl"
        style={{ borderLeftColor: alertColor }}
        role="dialog"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold" style={{ color: alertColor }}>
              {isDetected ? "Critical alert" : "Voltage warning"}
            </p>
            <h2
              className="mt-2 text-xl font-semibold text-white"
              id="anomaly-notification-title"
            >
              {isDetected
                ? "Theft anomaly detected"
                : `Voltage ${voltageCondition.label.toLowerCase()} detected`}
            </h2>
          </div>
          <button
            aria-label="Close notification"
            className="rounded-lg border border-white/10 px-3 py-1 text-white/70 transition hover:bg-white/10 hover:text-white"
            onClick={() => setIsOpen(false)}
            type="button"
          >
            Close
          </button>
        </div>

        <p className="mt-4 text-sm text-white/70">
          {isDetected
            ? `ML theft probability: ${probabilityPercent === null ? "Unavailable" : `${probabilityPercent.toFixed(1)}%`}`
            : `Current voltage is ${voltage.toFixed(2)} V. ${voltageCondition.subtitle}. Please review the Electrical Quality details.`}
        </p>

        {isDetected ? (
          <button
            className="mt-6 w-full rounded-xl bg-[#EF4444] px-4 py-3 font-medium text-white transition hover:bg-[#EF4444]/85 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={commandState === "sending" || commandState === "sent"}
            onClick={() => void handleTurnOffGrid()}
            type="button"
          >
            {commandState === "sending"
              ? "Shutting off..."
              : commandState === "sent"
                ? "Command sent"
                : commandState === "error"
                  ? "Retry turn off grid"
                  : "Turn off grid"}
          </button>
        ) : null}
        {commandState === "error" ? (
          <p className="mt-2 text-sm text-[#EF4444]" role="alert">
            Could not send the relay command. Check the connection and retry.
          </p>
        ) : null}
      </section>
    </div>
  );
}
