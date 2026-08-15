import type { Patient, SafetyResult } from "@/types/patient";

export function runSafetyGate(patient: Pick<Patient, "vitals" | "chiefComplaint" | "nurseObservations">): SafetyResult {
  const flags: string[] = [];
  const vitals = patient.vitals;
  const observations = patient.nurseObservations.toLowerCase();

  if (vitals.spo2 !== undefined && vitals.spo2 < 90) flags.push(`SpO2 = ${vitals.spo2}%`);
  if (vitals.systolicBp !== undefined && vitals.systolicBp < 85) flags.push(`Systolic BP = ${vitals.systolicBp}`);
  if (vitals.systolicBp !== undefined && vitals.systolicBp > 220) flags.push(`Severely elevated systolic BP = ${vitals.systolicBp}`);
  if (vitals.respiratoryRate !== undefined && vitals.respiratoryRate >= 26) flags.push(`Respiratory rate = ${vitals.respiratoryRate}`);
  if (vitals.gcs !== undefined && vitals.gcs < 13) flags.push(`Altered consciousness, GCS = ${vitals.gcs}`);
  if (patient.chiefComplaint === "Chest pain" && vitals.spo2 !== undefined && vitals.spo2 < 92) flags.push("Time-critical chest pain presentation");
  if (observations.includes("airway") || observations.includes("cyanotic") || observations.includes("unresponsive")) {
    flags.push("Nurse observation indicates immediate airway or consciousness concern");
  }

  if (!flags.length) return { priority: "NONE", flags };

  return {
    priority: "RED",
    flags,
    message: "Immediate Clinical Review Required"
  };
}
