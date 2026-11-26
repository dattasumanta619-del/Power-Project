"use client";

interface StatusBannerProps {
  theftDetected: boolean | null;
  isDisconnected: boolean;
}

export function StatusBanner({
  theftDetected,
  isDisconnected
}: StatusBannerProps): JSX.Element {
  const waiting = theftDetected === null && !isDisconnected;
  const statusColor = isDisconnected
    ? "#F5A524"
    : waiting
      ? "#2DD4BF"
      : theftDetected
        ? "#EF4444"
        : "#22C55E";

  return (
    <section
      className="rounded-2xl border border-white/10 border-l-4 bg-powerCard p-5 shadow-glow transition-colors duration-500"
      style={{ borderLeftColor: statusColor }}
    >
      <p className="text-sm text-white/55">Anomaly status</p>
      <h2 className="mt-2 text-2xl font-semibold" style={{ color: statusColor }}>
        {isDisconnected
          ? "NOT CONNECTED"
          : waiting
            ? "Waiting for live theft flag"
            : theftDetected
              ? "Anomaly detected"
              : "NORMAL"}
      </h2>
      <p className="mt-2 max-w-2xl text-sm text-white/70">
        {isDisconnected
          ? "Firebase reports 0 V, so the sensor is not connected."
          : waiting
            ? "Waiting for the boolean theft value from the latest Firebase reading."
            : theftDetected
              ? "The shared Firebase theft flag is active."
              : "The shared Firebase theft flag is clear."}
      </p>
    </section>
  );
}
