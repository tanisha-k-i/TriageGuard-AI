import type { Patient } from "@/types/patient";

export function getReassessmentInterval(patient: Pick<Patient, "triageLevel" | "monitoringMode">): number {
  if (patient.monitoringMode === "Connected") return 5;
  if (patient.triageLevel === "RED") return 3;
  if (patient.triageLevel === "YELLOW") return 8;
  return 18;
}

export function formatMinutes(minutes: number): string {
  if (minutes <= 0) return "Overdue";
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (!hrs) return `${mins}m`;
  return `${hrs}h ${mins}m`;
}

export function timestamp(offsetMinutes = 0): string {
  const date = new Date(Date.now() + offsetMinutes * 60_000);
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
