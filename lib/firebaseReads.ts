import { DataSnapshot, onValue, ref, Unsubscribe } from "firebase/database";

import { database, firebaseAuthReady } from "@/lib/firebase";
import { getMockSnapshot } from "@/lib/mockData";
import { AlertEvent, AppConfig, LatestReading, Reading } from "@/lib/types";

function subscribeAfterAuth(
  path: string,
  onData: (snapshot: DataSnapshot) => void,
  onError: () => void
): Unsubscribe {
  let active = true;
  let unsubscribe: Unsubscribe | undefined;

  void firebaseAuthReady
    .then(() => {
      if (!active || !database) return;
      unsubscribe = onValue(
        ref(database, path),
        (snapshot) => {
          if (active) onData(snapshot);
        },
        () => {
          if (active) onError();
        }
      );
    })
    .catch(() => {
      if (active) onError();
    });

  return () => {
    active = false;
    unsubscribe?.();
  };
}

function normalizeReading(value: unknown): Reading | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const base = getMockSnapshot().latest;

  const voltage =
    typeof raw.voltage === "number" ? raw.voltage : base.voltage;
  const currentCt1 =
    typeof raw.current_ct1 === "number"
      ? raw.current_ct1
      : typeof raw.current === "number"
        ? raw.current
        : base.current_ct1;
  const currentCt2 =
    typeof raw.current_ct2 === "number" ? raw.current_ct2 : base.current_ct2;
  const power =
    typeof raw.power === "number" ? raw.power : base.power;
  const powerFactor =
    typeof raw.power_factor === "number" ? raw.power_factor : base.power_factor;
  const energyKwh =
    typeof raw.energy_kwh === "number"
      ? raw.energy_kwh
      : typeof raw.energy === "number"
        ? raw.energy / 1000
        : base.energy_kwh;
  const temperature =
    typeof raw.temperature === "number" ? raw.temperature : base.temperature;
  const humidity =
    typeof raw.humidity === "number" ? raw.humidity : base.humidity;
  const differentialPercent =
    typeof raw.differential_percent === "number"
      ? raw.differential_percent
      : base.differential_percent;
  const anomalyFlag =
    typeof raw.anomaly_flag === "boolean" ? raw.anomaly_flag : base.anomaly_flag;
  const anomalyScore =
    typeof raw.anomaly_score === "number" ? raw.anomaly_score : base.anomaly_score;
  const hasSensorChange =
    voltage !== base.voltage ||
    currentCt1 !== base.current_ct1 ||
    currentCt2 !== base.current_ct2 ||
    power !== base.power ||
    powerFactor !== base.power_factor ||
    energyKwh !== base.energy_kwh ||
    temperature !== base.temperature ||
    humidity !== base.humidity ||
    differentialPercent !== base.differential_percent ||
    anomalyFlag !== base.anomaly_flag ||
    anomalyScore !== base.anomaly_score;
  const timestamp =
    typeof raw.timestamp === "number"
      ? raw.timestamp
      : hasSensorChange
        ? Date.now()
        : base.timestamp;

  if (typeof temperature !== "number" || typeof humidity !== "number") {
    return null;
  }

  return {
    voltage,
    current_ct1: currentCt1,
    current_ct2: currentCt2,
    power,
    power_factor: powerFactor,
    energy_kwh: energyKwh,
    temperature,
    humidity,
    differential_percent: differentialPercent,
    anomaly_flag: anomalyFlag,
    anomaly_score: anomalyScore,
    timestamp
  };
}

function normalizeLatestReading(value: unknown): LatestReading | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const raw = value as Record<string, unknown>;
  const fields = [
    "voltage",
    "current1",
    "current2",
    "diffPercent",
    "powerFactorReal",
    "temperature",
    "humidity",
    "timestamp"
  ] as const;

  if (!fields.every((field) => typeof raw[field] === "number")) {
    return null;
  }

  return {
    voltage: raw.voltage as number,
    current1: raw.current1 as number,
    current2: raw.current2 as number,
    diffPercent: raw.diffPercent as number,
    powerFactorReal: raw.powerFactorReal as number,
    ...(typeof raw.frequency === "number" ? { frequency: raw.frequency } : {}),
    temperature: raw.temperature as number,
    humidity: raw.humidity as number,
    timestamp: raw.timestamp as number
  };
}

export type DecisionReading = {
  theftDetected: boolean;
  confidence: number;
  lastUpdated: number;
};

function normalizeDecision(value: unknown): DecisionReading | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const raw = value as Record<string, unknown>;
  if (
    typeof raw.theftDetected !== "boolean" ||
    typeof raw.confidence !== "number" ||
    typeof raw.lastUpdated !== "number"
  ) {
    return null;
  }

  return {
    theftDetected: raw.theftDetected,
    confidence: raw.confidence,
    lastUpdated: raw.lastUpdated
  };
}

function normalizeAlerts(value: unknown): AlertEvent[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is AlertEvent => {
    const typed = item as Partial<AlertEvent>;
    return (
      typeof typed?.id === "string" &&
      typeof typed?.title === "string" &&
      typeof typed?.message === "string" &&
      typeof typed?.severity === "string" &&
      typeof typed?.timestamp === "number"
    );
  });
}

function normalizeHistory(value: unknown): Reading[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => normalizeReading(item))
    .filter((item): item is Reading => item !== null);
}

function normalizeConfig(value: unknown): AppConfig | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const raw = value as AppConfig;
  if (
    typeof raw.differentialThreshold !== "number" ||
    typeof raw.anomalyScoreThreshold !== "number" ||
    typeof raw.maxTemperature !== "number" ||
    typeof raw.humidityThreshold !== "number"
  ) {
    return null;
  }

  return raw;
}

export interface RelayControl {
  relayMode: string;
  relayState: boolean;
}

export function subscribeToLatestTheft(
  onData: (theft: boolean) => void,
  onError: () => void
): Unsubscribe | null {
  if (!database) {
    const databaseUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
    if (
      typeof databaseUrl !== "string" ||
      databaseUrl.trim().length === 0 ||
      databaseUrl.includes("your_project")
    ) {
      return null;
    }

    let isActive = true;
    const fetchTheft = async (): Promise<void> => {
      try {
        const response = await fetch(
          `${databaseUrl}/devices/esp32_01/latest/theft.json`,
          { cache: "no-store" }
        );
        if (!response.ok) throw new Error("Failed to fetch latest theft flag");

        const value: unknown = await response.json();
        if (typeof value !== "boolean" || !isActive) {
          throw new Error("Invalid latest theft flag");
        }
        onData(value);
      } catch {
        if (isActive) onError();
      }
    };

    void fetchTheft();
    const intervalId = setInterval(() => void fetchTheft(), 5000);
    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }

  return subscribeAfterAuth(
    "/devices/esp32_01/latest/theft",
    (snapshot) => {
      const value = snapshot.val();
      if (typeof value === "boolean") onData(value);
      else onError();
    },
    onError
  );
}

export function subscribeToManualTheftOverride(
  onData: (theft: boolean | null) => void,
  onError: () => void
): Unsubscribe | null {
  const path = "/config/manualTheftOverride";

  if (!database) {
    const databaseUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
    if (
      typeof databaseUrl !== "string" ||
      databaseUrl.trim().length === 0 ||
      databaseUrl.includes("your_project")
    ) {
      return null;
    }

    let isActive = true;
    const fetchOverride = async (): Promise<void> => {
      try {
        const response = await fetch(`${databaseUrl}${path}.json`, {
          cache: "no-store"
        });
        if (!response.ok) throw new Error("Failed to fetch manual theft override");

        const value: unknown = await response.json();
        if (value !== null && typeof value !== "boolean") {
          throw new Error("Invalid manual theft override");
        }
        if (isActive) onData(value);
      } catch {
        if (isActive) onError();
      }
    };

    void fetchOverride();
    const intervalId = setInterval(() => void fetchOverride(), 5000);
    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }

  return subscribeAfterAuth(
    path,
    (snapshot) => {
      const value: unknown = snapshot.val();
      if (value === null || typeof value === "boolean") onData(value);
      else onError();
    },
    onError
  );
}

function normalizeRelayControl(value: unknown): RelayControl | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const raw = value as Record<string, unknown>;
  if (
    typeof raw.relayMode !== "string" ||
    typeof raw.relayState !== "boolean"
  ) {
    return null;
  }

  return { relayMode: raw.relayMode, relayState: raw.relayState };
}

export function subscribeToRelayControl(
  onData: (value: RelayControl) => void,
  onError: () => void
): Unsubscribe | null {
  if (!database) {
    const databaseUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;
    if (
      typeof databaseUrl !== "string" ||
      databaseUrl.trim().length === 0 ||
      databaseUrl.includes("your_project")
    ) {
      return null;
    }

    let isActive = true;
    const fetchControl = async (): Promise<void> => {
      try {
        const response = await fetch(
          `${databaseUrl}/devices/esp32_01/control.json`,
          { cache: "no-store" }
        );
        if (!response.ok) {
          throw new Error("Failed to fetch relay control");
        }

        const control = normalizeRelayControl(await response.json());
        if (!control || !isActive) {
          throw new Error("Invalid relay control");
        }
        onData(control);
      } catch {
        if (isActive) onError();
      }
    };

    void fetchControl();
    const intervalId = setInterval(() => void fetchControl(), 5000);
    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }

  return subscribeAfterAuth(
    "/devices/esp32_01/control/",
    (snapshot) => {
      const control = normalizeRelayControl(snapshot.val());
      if (control) onData(control);
      else onError();
    },
    onError
  );
}

export function subscribeToLatestReading(
  onData: (value: LatestReading) => void,
  onError: () => void
): Unsubscribe | null {
  if (!database) {
    const databaseUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;

    if (
      typeof databaseUrl !== "string" ||
      databaseUrl.trim().length === 0 ||
      databaseUrl.includes("your_project")
    ) {
      return null;
    }

    let isActive = true;

    const fetchLatestReading = async (): Promise<void> => {
      try {
        const response = await fetch(`${databaseUrl}/devices/esp32_01/latest.json`, {
          cache: "no-store"
        });

        if (!response.ok) {
          throw new Error("Failed to fetch public realtime reading");
        }

        const payload: unknown = await response.json();
        const reading = normalizeLatestReading(payload);

        if (!reading || !isActive) {
          throw new Error("Invalid realtime reading payload");
        }

        onData(reading);
      } catch {
        if (isActive) {
          onError();
        }
      }
    };

    void fetchLatestReading();
    const intervalId = setInterval(() => {
      void fetchLatestReading();
    }, 5000);

    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }

  return subscribeAfterAuth(
    "/devices/esp32_01/latest",
    (snapshot) => {
      const reading = normalizeLatestReading(snapshot.val());
      if (reading) {
        onData(reading);
      } else {
        onError();
      }
    },
    () => onError()
  );
}

export function subscribeToDecision(
  onData: (value: DecisionReading) => void,
  onError: () => void
): Unsubscribe | null {
  if (!database) {
    const databaseUrl = process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL;

    if (
      typeof databaseUrl !== "string" ||
      databaseUrl.trim().length === 0 ||
      databaseUrl.includes("your_project")
    ) {
      return null;
    }

    let isActive = true;

    const fetchDecision = async (): Promise<void> => {
      try {
        const response = await fetch(
          `${databaseUrl}/devices/esp32_01/decision.json`,
          { cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch public decision reading");
        }

        const payload: unknown = await response.json();
        const decision = normalizeDecision(payload);

        if (!decision || !isActive) {
          throw new Error("Invalid decision payload");
        }

        onData(decision);
      } catch {
        if (isActive) {
          onError();
        }
      }
    };

    void fetchDecision();
    const intervalId = setInterval(() => {
      void fetchDecision();
    }, 5000);

    return () => {
      isActive = false;
      clearInterval(intervalId);
    };
  }

  return subscribeAfterAuth(
    "/devices/esp32_01/decision",
    (snapshot) => {
      const decision = normalizeDecision(snapshot.val());
      if (decision) {
        onData(decision);
      } else {
        onError();
      }
    },
    () => onError()
  );
}

export function subscribeToHistory(
  onData: (value: Reading[]) => void,
  onError: () => void
): Unsubscribe | null {
  if (!database) {
    return null;
  }

  return subscribeAfterAuth(
    "/readings/history/",
    (snapshot) => {
      const history = normalizeHistory(snapshot.val());
      if (history.length > 0) {
        onData(history);
      } else {
        onError();
      }
    },
    () => onError()
  );
}

export function subscribeToAlerts(
  onData: (value: AlertEvent[]) => void,
  onError: () => void
): Unsubscribe | null {
  if (!database) {
    return null;
  }

  return subscribeAfterAuth(
    "/alerts/",
    (snapshot) => {
      const alerts = normalizeAlerts(snapshot.val());
      if (alerts.length > 0) {
        onData(alerts);
      } else {
        onError();
      }
    },
    () => onError()
  );
}

export function subscribeToRelayState(
  onData: (value: boolean) => void,
  onError: () => void
): Unsubscribe | null {
  if (!database) {
    return null;
  }

  return subscribeAfterAuth(
    "/device_status/relay_state",
    (snapshot) => {
      const value = snapshot.val();
      if (typeof value === "boolean") {
        onData(value);
      } else {
        onError();
      }
    },
    () => onError()
  );
}

export function subscribeToConfig(
  onData: (value: AppConfig) => void,
  onError: () => void
): Unsubscribe | null {
  if (!database) {
    return null;
  }

  return subscribeAfterAuth(
    "/config/",
    (snapshot) => {
      const config = normalizeConfig(snapshot.val());
      if (config) {
        onData(config);
      } else {
        onError();
      }
    },
    () => onError()
  );
}
