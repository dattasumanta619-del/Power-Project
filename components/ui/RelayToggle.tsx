"use client";

import { useState } from "react";

import { RelayControl } from "@/lib/firebaseReads";
import { writeResumeAutomaticCommand } from "@/lib/firebaseWrites";

export function RelayToggle({
  control,
  isLoading = false
}: {
  control: RelayControl | null;
  isLoading?: boolean;
}): JSX.Element {
  const [commandState, setCommandState] = useState<
    "idle" | "sending" | "sent" | "error"
  >("idle");
  const isAutomatic = control?.relayMode === "auto";
  const isManualOff =
    control?.relayMode === "manual" && control.relayState === false;

  const resumeAutomatic = async (): Promise<void> => {
    if (commandState === "sending" || commandState === "sent") {
      return;
    }

    setCommandState("sending");
    try {
      if (!(await writeResumeAutomaticCommand())) {
        throw new Error("Firebase is unavailable");
      }
      setCommandState("sent");
    } catch {
      setCommandState("error");
    }
  };

  return (
    <div className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
      <p className="text-sm text-white/55">Relay control</p>
      <div className="mt-3 flex items-center gap-3">
        <span
          aria-hidden="true"
          className={`h-3 w-3 rounded-full ${
            isAutomatic
              ? "bg-[#22C55E]"
              : isManualOff
                ? "bg-[#EF4444]"
                : "bg-white/35"
          }`}
        />
        <h3 className="text-xl font-semibold text-white">
          {!control
            ? isLoading
              ? "Loading relay control…"
              : "Relay status unavailable"
            : isAutomatic
              ? "Automatic control active"
              : isManualOff
                ? "Manual override — relay OFF"
                : "Manual override — relay ON"}
        </h3>
      </div>
      {isManualOff ? (
        <>
          <button
            className="mt-5 rounded-xl bg-[#22C55E] px-4 py-3 font-medium text-slate-950 transition hover:bg-[#22C55E]/85 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={commandState === "sending" || commandState === "sent"}
            onClick={() => void resumeAutomatic()}
            type="button"
          >
            {commandState === "sending"
              ? "Resuming..."
              : commandState === "sent"
                ? "Command sent"
                : commandState === "error"
                  ? "Retry resume"
                  : "Resume automatic control"}
          </button>
          {commandState === "error" ? (
            <p className="mt-2 text-sm text-[#EF4444]" role="alert">
              Could not send the relay command. Check the connection and retry.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
