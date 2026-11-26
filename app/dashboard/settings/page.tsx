"use client";

import { ChangeEvent, FormEvent, useEffect, useState } from "react";

import { useDataContext } from "@/context/DataContext";
import { writeManualTheftOverride } from "@/lib/firebaseWrites";
import { AnomalyDecisionMode, AppConfig } from "@/lib/types";

export default function SettingsPage(): JSX.Element {
  const {
    config,
    saveConfig,
    connectionStatus,
    anomalyDecisionMode,
    setAnomalyDecisionMode,
    theftDetected,
    manualTheftOverride
  } = useDataContext();
  const [form, setForm] = useState<AppConfig>(config);
  const [saved, setSaved] = useState<boolean>(false);
  const [theftWriteState, setTheftWriteState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [theftWriteError, setTheftWriteError] = useState<string | null>(null);

  useEffect(() => {
    setForm(config);
  }, [config]);

  const handleNumberChange =
    (
      key: keyof Pick<
        AppConfig,
        | "differentialThreshold"
        | "anomalyScoreThreshold"
        | "maxTemperature"
        | "humidityThreshold"
      >
    ) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      setSaved(false);
      setForm((current) => ({
        ...current,
        [key]: Number(event.target.value)
      }));
    };

  const handleFirebaseChange =
    (key: keyof AppConfig["firebase"]) =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      setSaved(false);
      setForm((current) => ({
        ...current,
        firebase: {
          ...current.firebase,
          [key]: event.target.value
        }
      }));
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    await saveConfig(form);
    setSaved(true);
  };

  const toggleSharedAnomaly = async (): Promise<void> => {
    setTheftWriteState("saving");
    setTheftWriteError(null);
    try {
      const written = await writeManualTheftOverride(theftDetected !== true);
      if (!written) throw new Error("Firebase database is not initialized. Check the app environment configuration.");
      setTheftWriteState("saved");
    } catch (error) {
      setTheftWriteError(getFirebaseErrorMessage(error));
      setTheftWriteState("error");
    }
  };

  const restoreLiveTheftFlag = async (): Promise<void> => {
    setTheftWriteState("saving");
    setTheftWriteError(null);
    try {
      const written = await writeManualTheftOverride(null);
      if (!written) throw new Error("Firebase database is not initialized. Check the app environment configuration.");
      setTheftWriteState("saved");
    } catch (error) {
      setTheftWriteError(getFirebaseErrorMessage(error));
      setTheftWriteState("error");
    }
  };

  const getFirebaseErrorMessage = (error: unknown): string => {
    const firebaseError = typeof error === "object" && error !== null
      ? error as { code?: unknown; message?: unknown }
      : null;
    const code = typeof firebaseError?.code === "string" ? firebaseError.code : "";
    const message = error instanceof Error
      ? error.message
      : typeof firebaseError?.message === "string"
        ? firebaseError.message
        : "";

    if (code === "PERMISSION_DENIED" || message.toUpperCase().includes("PERMISSION_DENIED")) {
      return "PERMISSION_DENIED at /config/manualTheftOverride. Allow authenticated reads and writes at this Firebase path.";
    }
    if (code === "auth/operation-not-allowed") {
      return "Anonymous sign-in is disabled in Firebase Authentication. Enable the Anonymous provider.";
    }
    if (code.startsWith("auth/")) {
      return `${code}: check Firebase Authentication configuration.`;
    }
    return code || message || "Firebase write failed for an unknown reason.";
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-white/10 bg-powerCard p-6 shadow-glow">
        <p className="text-sm text-white/45">Settings</p>
        <h2 className="mt-2 text-3xl font-semibold text-white">
          Configure thresholds and remote storage
        </h2>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">
          Save operational thresholds to <code>/config/</code> and keep your Firebase
          credentials aligned with the deployed realtime database.
        </p>
      </section>

      <section className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
        <h3 className="text-xl font-semibold text-white">Anomaly decision method</h3>
        <p className="mt-2 text-sm text-white/65">
          Choose a decision method for the future detector integration. The temporary
          shared anomaly control below stores a separate override so sensor updates do not replace it.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          {([
            ["ml", "ML"],
            ["differential", "Differential"]
          ] as const).map(([mode, label]) => (
            <button
              aria-pressed={anomalyDecisionMode === mode}
              className={`rounded-xl border px-4 py-2 text-sm transition ${
                anomalyDecisionMode === mode
                  ? "border-[#2DD4BF]/50 bg-[#2DD4BF]/15 text-white"
                  : "border-white/10 bg-white/5 text-white/65 hover:bg-white/10"
              }`}
              key={mode}
              onClick={() => setAnomalyDecisionMode(mode as AnomalyDecisionMode)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-white/50">
          These options do not change the current anomaly display, which follows
          <code> /devices/esp32_01/latest/theft</code> unless a manual test override is active.
        </p>
      </section>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="grid gap-6 xl:grid-cols-2"
      >
        <div className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
          <h3 className="text-xl font-semibold text-white">Thresholds</h3>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm text-white/60">Differential threshold (%)</span>
              <input
                type="number"
                step="0.1"
                value={form.differentialThreshold}
                onChange={handleNumberChange("differentialThreshold")}
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#2DD4BF]/40"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-white/60">Anomaly score threshold</span>
              <input
                type="number"
                step="0.01"
                value={form.anomalyScoreThreshold}
                onChange={handleNumberChange("anomalyScoreThreshold")}
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#2DD4BF]/40"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-white/60">Max temperature (°C)</span>
              <input
                type="number"
                step="0.1"
                value={form.maxTemperature}
                onChange={handleNumberChange("maxTemperature")}
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#2DD4BF]/40"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm text-white/60">Humidity threshold (%)</span>
              <input
                type="number"
                step="0.1"
                value={form.humidityThreshold}
                onChange={handleNumberChange("humidityThreshold")}
                className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#2DD4BF]/40"
              />
            </label>
          </div>

          <div className="mt-6 rounded-2xl border border-white/10 bg-powerCard p-4">
            <p className="text-sm font-medium text-white">Notification toggles</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              {[
                { label: "Email", value: form.notifications.email },
                { label: "SMS", value: form.notifications.sms },
                { label: "Webhook", value: form.notifications.webhook }
              ].map((item) => (
                <label
                  key={item.label}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-black/10 px-4 py-3 text-sm text-white/60"
                >
                  {item.label}
                  <input type="checkbox" checked={item.value} disabled readOnly />
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-white">Firebase config</h3>
            <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-white/60">
              {connectionStatus === "connected" ? "Live database" : "Demo fallback active"}
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            {(
              [
                ["apiKey", "API Key"],
                ["authDomain", "Auth Domain"],
                ["databaseURL", "Database URL"],
                ["projectId", "Project ID"],
                ["storageBucket", "Storage Bucket"],
                ["messagingSenderId", "Messaging Sender ID"],
                ["appId", "App ID"]
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="block">
                <span className="mb-2 block text-sm text-white/60">{label}</span>
                <input
                  value={form.firebase[key]}
                  onChange={handleFirebaseChange(key)}
                  className="w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-[#2DD4BF]/40"
                />
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 xl:col-span-2">
          <button
            type="submit"
            className="rounded-2xl bg-powerPrimary px-5 py-3 font-medium text-white transition hover:bg-[#2DD4BF]/80"
          >
            Save Configuration
          </button>
          {saved ? (
            <p className="rounded-2xl border border-[#22C55E]/30 bg-[#22C55E]/10 px-4 py-3 text-sm text-[#22C55E]">
              Configuration saved to <code>/config/</code>.
            </p>
          ) : (
            <p className="text-sm text-white/60">
              Changes are written with Firebase <code>set()</code> and mirrored locally for demo mode.
            </p>
          )}
        </div>
      </form>

      <section className="rounded-2xl border border-white/10 bg-powerCard p-5 shadow-glow">
        <h3 className="text-xl font-semibold text-white">Temporary shared anomaly control</h3>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/65">
          This writes a separate shared override at <code>/config/manualTheftOverride</code>.
          It stays active across sensor updates and is shared by everyone viewing this site.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button
            className={`rounded-2xl px-5 py-3 font-medium text-white transition disabled:cursor-wait disabled:opacity-60 ${
              theftDetected
                ? "bg-[#22C55E] hover:bg-[#22C55E]/80"
                : "bg-[#EF4444] hover:bg-[#EF4444]/80"
            }`}
            disabled={theftWriteState === "saving"}
            onClick={() => void toggleSharedAnomaly()}
            type="button"
          >
            {theftWriteState === "saving"
              ? "Updating shared status..."
              : theftDetected
                ? "Switch off anomaly (show NORMAL)"
                : "Show anomaly detected"}
          </button>
          {manualTheftOverride !== null ? (
            <button
              className="rounded-2xl border border-white/15 px-5 py-3 font-medium text-white/75 transition hover:bg-white/10 disabled:cursor-wait disabled:opacity-60"
              disabled={theftWriteState === "saving"}
              onClick={() => void restoreLiveTheftFlag()}
              type="button"
            >
              Resume live theft flag
            </button>
          ) : null}
          {theftWriteState === "saved" ? (
            <p className="text-sm text-[#22C55E]" role="status">Shared status updated.</p>
          ) : theftWriteState === "error" ? (
            <p className="text-sm text-[#EF4444]" role="alert">
              Firebase write failed: {theftWriteError}
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
