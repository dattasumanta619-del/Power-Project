export interface VoltageCondition {
  label: string;
  subtitle: string;
  status: "normal" | "warning";
}

export const NOMINAL_VOLTAGE = 12;
export const VOLTAGE_TOLERANCE = 0.1;

export function getVoltageCondition(voltage: number): VoltageCondition {
  const tolerance = NOMINAL_VOLTAGE * VOLTAGE_TOLERANCE;
  const sagThreshold = NOMINAL_VOLTAGE - tolerance;
  const swellThreshold = NOMINAL_VOLTAGE + tolerance;

  if (voltage < sagThreshold) {
    return {
      label: "Sag",
      subtitle: `Below ${sagThreshold.toFixed(1)} V threshold for nominal ${NOMINAL_VOLTAGE} V line`,
      status: "warning"
    };
  }

  if (voltage > swellThreshold) {
    return {
      label: "Swell",
      subtitle: `Above ${swellThreshold.toFixed(1)} V threshold for nominal ${NOMINAL_VOLTAGE} V line`,
      status: "warning"
    };
  }

  return {
    label: "Normal",
    subtitle: `Within +/-${VOLTAGE_TOLERANCE * 100}% band around ${NOMINAL_VOLTAGE} V nominal`,
    status: "normal"
  };
}
