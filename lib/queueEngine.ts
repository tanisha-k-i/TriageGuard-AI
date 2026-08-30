import type { Patient, Priority } from "@/types/patient";
import { finalPriority } from "./riskEngine";

const priorityWeight: Record<Priority, number> = {
  RED: 4000,
  YELLOW: 2500,
  UNCERTAIN: 1800,
  GREEN: 800
};

export function getOperationalPriority(patient: Patient): Priority {
  if (patient.clinicianDecision !== "Pending" && patient.clinicianPriority) {
    return patient.clinicianPriority;
  }

  return finalPriority(patient);
}

export function calculateQueuePriority(patient: Patient): number {
  const final = getOperationalPriority(patient);
  const safety = patient.safetyResult.priority === "RED" ? 900 : 0;
  const deterioration = patient.trend === "Worsening" ? 420 : 0;
  const overdue = patient.reassessmentOverdue ? 230 : 0;
  const waiting = Math.min(patient.waitingMinutes, 180);
  const confidence = patient.aiRecommendation.confidence;

  return priorityWeight[final] + safety + deterioration + overdue + confidence + waiting;
}

export function sortPatientsByQueue(patients: Patient[]): Patient[] {
  return [...patients].sort((a, b) => calculateQueuePriority(b) - calculateQueuePriority(a));
}
