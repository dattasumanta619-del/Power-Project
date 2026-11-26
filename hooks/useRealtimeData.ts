"use client";

import { Dispatch, SetStateAction, useEffect, useRef, useState } from "react";

import {
  DecisionReading,
  subscribeToManualTheftOverride,
  subscribeToLatestReading,
  subscribeToLatestTheft,
  subscribeToDecision
} from "@/lib/firebaseReads";
import {
  getMockSnapshot,
  resumeMockReadings,
  subscribeToMockData,
  syncExternalReading
} from "@/lib/mockData";
import { ConnectionStatus, Reading, TheftProbabilityPoint } from "@/lib/types";

interface UseRealtimeDataResult {
  latest: Reading;
  isLoading: boolean;
  connectionStatus: ConnectionStatus;
  hasLiveClimateReadings: boolean;
  temperatureTrend: number[];
  humidityTrend: number[];
  frequencyTrend: number[];
  powerFactorTrend: number[];
  theftDetected: boolean | null;
  manualTheftOverride: boolean | null;
  mlTheftProbabilityPercent: number | null;
  mlProbabilityUpdatedAt: number | null;
  mlProbabilityHistory: TheftProbabilityPoint[];
}

export function useRealtimeData(): UseRealtimeDataResult {
  const [latest, setLatest] = useState<Reading>(getMockSnapshot().latest);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("demo");
  const [hasLiveClimateReadings, setHasLiveClimateReadings] = useState(false);
  const [temperatureTrend, setTemperatureTrend] = useState<number[]>([]);
  const [humidityTrend, setHumidityTrend] = useState<number[]>([]);
  const [frequencyTrend, setFrequencyTrend] = useState<number[]>([]);
  const [powerFactorTrend, setPowerFactorTrend] = useState<number[]>([]);
  const [theftDetected, setTheftDetected] = useState<boolean | null>(null);
  const [manualTheftOverride, setManualTheftOverride] = useState<boolean | null>(null);
  const [mlTheftProbabilityPercent, setMlTheftProbabilityPercent] = useState<number | null>(null);
  const [mlProbabilityUpdatedAt, setMlProbabilityUpdatedAt] = useState<number | null>(null);
  const [mlProbabilityHistory, setMlProbabilityHistory] = useState<TheftProbabilityPoint[]>([]);
  const energyTotal = useRef(0);
  const previousReadingTimestamp = useRef<number | null>(null);
  const liveVoltage = useRef<number | null>(null);
  const lastPlottedDecisionTimestamp = useRef<number | null>(null);

  useEffect(() => {
    let cleanup = () => {};
    let theftCleanup = () => {};
    let overrideCleanup = () => {};

    const startMockMode = (): void => {
      liveVoltage.current = null;
      setHasLiveClimateReadings(false);
      setTemperatureTrend([]);
      setHumidityTrend([]);
      setFrequencyTrend([]);
      setPowerFactorTrend([]);
      resumeMockReadings();
      setConnectionStatus("demo");
      cleanup = subscribeToMockData((snapshot) => {
        setLatest(snapshot.latest);
        setIsLoading(false);
      });
    };

    const firebaseUnsubscribe = subscribeToLatestReading(
      (reading) => {
        liveVoltage.current = reading.voltage;
        const previousTimestamp = previousReadingTimestamp.current;
        const timestampDelta =
          previousTimestamp === null ? 0 : reading.timestamp - previousTimestamp;
        const hoursSinceLastReading =
          Number.isFinite(timestampDelta) && timestampDelta > 0
            ? timestampDelta / 3600
            : 0;
        const power = reading.voltage * reading.current1;
        const energyPower = Number.isFinite(power) ? Math.abs(power) : 0;

        energyTotal.current = Math.max(
          0,
          energyTotal.current + (energyPower * hoursSinceLastReading) / 1000
        );
        previousReadingTimestamp.current =
          previousTimestamp === null
            ? Number.isFinite(reading.timestamp)
              ? reading.timestamp
              : null
            : Number.isFinite(reading.timestamp)
              ? Math.max(previousTimestamp, reading.timestamp)
              : previousTimestamp;

        const baseReading: Reading = {
          ...getMockSnapshot().latest,
          voltage: reading.voltage,
          current_ct1: reading.current1,
          current_ct2: reading.current2,
          power,
          power_factor: reading.powerFactorReal,
          energy_kwh: energyTotal.current,
          differential_percent: reading.diffPercent,
          ...(reading.frequency !== undefined
            ? { frequency: reading.frequency }
            : {}),
          temperature: reading.temperature,
          humidity: reading.humidity,
          timestamp: reading.timestamp
        };

        setLatest(baseReading);
        setHasLiveClimateReadings(true);
        setTemperatureTrend((current) => [...current.slice(-11), reading.temperature]);
        setHumidityTrend((current) => [...current.slice(-11), reading.humidity]);
        setFrequencyTrend((current) =>
          reading.frequency === undefined
            ? []
            : [...current.slice(-11), reading.frequency]
        );
        setPowerFactorTrend((current) =>
          [...current.slice(-11), reading.powerFactorReal]
        );
        syncExternalReading(baseReading);
        setConnectionStatus("connected");
        setIsLoading(false);
      },
      () => {
        startMockMode();
      }
    );

    if (firebaseUnsubscribe) {
      cleanup = firebaseUnsubscribe;
    } else {
      startMockMode();
    }

    const theftUnsubscribe = subscribeToLatestTheft(
      (theft) => {
        setTheftDetected(theft);
      },
      () => setTheftDetected(null)
    );

    if (theftUnsubscribe) {
      theftCleanup = theftUnsubscribe;
    }

    const overrideUnsubscribe = subscribeToManualTheftOverride(
      setManualTheftOverride,
      () => {}
    );
    if (overrideUnsubscribe) overrideCleanup = overrideUnsubscribe;

    const decisionUnsubscribe = subscribeToDecision(
      (decision) => {
        updateMlProbability(decision, liveVoltage.current, {
          lastPlottedDecisionTimestamp,
          setMlTheftProbabilityPercent,
          setMlProbabilityUpdatedAt,
          setMlProbabilityHistory
        });
      },
      () => {
        setMlTheftProbabilityPercent(null);
        setMlProbabilityUpdatedAt(null);
      }
    );

    return () => {
      cleanup();
      theftCleanup();
      overrideCleanup();
      decisionUnsubscribe?.();
    };
  }, []);

  return {
    latest,
    isLoading,
    connectionStatus,
    hasLiveClimateReadings,
    temperatureTrend,
    humidityTrend,
    frequencyTrend,
    powerFactorTrend,
    theftDetected: manualTheftOverride ?? theftDetected,
    manualTheftOverride,
    mlTheftProbabilityPercent,
    mlProbabilityUpdatedAt,
    mlProbabilityHistory
  };
}

function updateMlProbability(
  decision: DecisionReading,
  voltage: number | null,
  setters: {
    lastPlottedDecisionTimestamp: { current: number | null };
    setMlTheftProbabilityPercent: (value: number | null) => void;
    setMlProbabilityUpdatedAt: (value: number | null) => void;
    setMlProbabilityHistory: Dispatch<SetStateAction<TheftProbabilityPoint[]>>;
  }
): void {
  const confidencePercent = decision.confidence <= 1
    ? decision.confidence * 100
    : decision.confidence;
  const probabilityPercent = decision.theftDetected
    ? confidencePercent
    : 100 - confidencePercent;
  const timestamp = decision.lastUpdated < 1_000_000_000_000
    ? decision.lastUpdated * 1000
    : decision.lastUpdated;

  if (
    !Number.isFinite(probabilityPercent) ||
    probabilityPercent < 0 ||
    probabilityPercent > 100 ||
    !Number.isFinite(timestamp) ||
    timestamp <= 0
  ) {
    setters.setMlTheftProbabilityPercent(null);
    setters.setMlProbabilityUpdatedAt(null);
    return;
  }

  setters.setMlTheftProbabilityPercent(probabilityPercent);
  setters.setMlProbabilityUpdatedAt(timestamp);

  if (
    voltage === null ||
    !Number.isFinite(voltage) ||
    voltage <= 0 ||
    (setters.lastPlottedDecisionTimestamp.current !== null &&
      timestamp <= setters.lastPlottedDecisionTimestamp.current)
  ) {
    return;
  }

  setters.lastPlottedDecisionTimestamp.current = timestamp;
  setters.setMlProbabilityHistory((current) => [
    ...current.slice(-49),
    { timestamp, probabilityPercent }
  ]);
}
