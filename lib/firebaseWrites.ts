import { ref, set, update } from "firebase/database";

import { database, firebaseAuthReady } from "@/lib/firebase";
import { AlertEvent, AppConfig, Reading } from "@/lib/types";

export async function writeRelayState(nextState: boolean): Promise<boolean> {
  if (!database) {
    return false;
  }

  await firebaseAuthReady;
  await set(ref(database, "/device_status/relay_state"), nextState);
  return true;
}

export async function writeRelayCutCommand(): Promise<boolean> {
  if (!database) {
    return false;
  }

  await firebaseAuthReady;
  await update(ref(database, "/devices/esp32_01/control/"), {
    relayMode: "manual",
    relayState: false,
    lastOperatorAction: Date.now()
  });
  return true;
}

export async function writeResumeAutomaticCommand(): Promise<boolean> {
  if (!database) {
    return false;
  }

  await firebaseAuthReady;
  await update(ref(database, "/devices/esp32_01/control/"), {
    relayMode: "auto",
    relayState: true,
    lastOperatorAction: Date.now()
  });
  return true;
}

export async function writeManualTheftOverride(
  theft: boolean | null
): Promise<boolean> {
  if (!database) {
    return false;
  }

  await firebaseAuthReady;
  await set(ref(database, "/config/manualTheftOverride"), theft);
  return true;
}

export async function writeConfig(nextConfig: AppConfig): Promise<boolean> {
  if (!database) {
    return false;
  }

  await firebaseAuthReady;
  const { manualTheftOverride: _override, ...configFields } = nextConfig as AppConfig & {
    manualTheftOverride?: boolean | null;
  };
  await update(ref(database, "/config/"), configFields);
  return true;
}

export async function writeLatestReading(reading: Reading): Promise<boolean> {
  if (!database) {
    return false;
  }

  await firebaseAuthReady;
  await set(ref(database, "/readings/latest/"), reading);
  return true;
}

export async function writeHistory(history: Reading[]): Promise<boolean> {
  if (!database) {
    return false;
  }

  await firebaseAuthReady;
  await set(ref(database, "/readings/history/"), history);
  return true;
}

export async function writeAlerts(alerts: AlertEvent[]): Promise<boolean> {
  if (!database) {
    return false;
  }

  await firebaseAuthReady;
  await set(ref(database, "/alerts/"), alerts);
  return true;
}
