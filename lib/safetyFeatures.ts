import type { Patient, Priority } from "@/types/patient";
import { finalPriority } from "./riskEngine";

export type IntegrationState = {
  monitorFeed: "connected" | "disconnected";
  ehr: "connected" | "disconnected";
};

export type SafetyClockState = "normal" | "due-soon" | "urgent" | "overdue";

export const defaultIntegrationState: IntegrationState = {
  monitorFeed: "connected",
  ehr: "connected"
};

export function isMonitorAffected(patient: Patient, integration: IntegrationState) {
  return integration.monitorFeed === "disconnected" && patient.monitoringMode === "Connected";
}

export function isEhrAffected(integration: IntegrationState) {
  return integration.ehr === "disconnected";
}

function confidenceLabel(confidence: number) {
  if (confidence >= 80) return "High";
  if (confidence >= 62) return "Moderate";
  return "Low";
}

export function getDisplayedConfidence(patient: Patient, integration: IntegrationState) {
  let confidence = patient.aiRecommendation.confidence;
  const reasons: string[] = [];

  if (isMonitorAffected(patient, integration)) {
    confidence -= 16;
    reasons.push("Live monitoring unavailable");
  }

  if (isEhrAffected(integration)) {
    confidence -= 10;
    reasons.push("Prior record access unavailable");
  }

  confidence = Math.max(42, confidence);
  return {
    confidence,
    confidenceLabel: confidenceLabel(confidence),
    changed: confidence !== patient.aiRecommendation.confidence,
    reasons
  };
}

function clockState(minutes: number): SafetyClockState {
  if (minutes <= 0) return "overdue";
  if (minutes <= 2) return "urgent";
  if (minutes <= 5) return "due-soon";
  return "normal";
}

function formatClock(minutes: number) {
  if (minutes <= 0) return "OVERDUE";
  return `${String(minutes).padStart(2, "0")}:00`;
}

export function getSafetyClock(patient: Patient, integration: IntegrationState) {
  const manualRequired = isMonitorAffected(patient, integration);
  const minutes = manualRequired ? Math.min(patient.nextReassessmentMinutes, 2) : patient.nextReassessmentMinutes;
  const state = clockState(minutes);

  return {
    minutes,
    state,
    manualRequired,
    label: state === "overdue" ? "OVERDUE" : manualRequired ? `Manual due in ${formatClock(minutes)}` : `Reassess in ${formatClock(minutes)}`,
    detail: state === "overdue" ? "Manual/clinical reassessment required" : manualRequired ? "Monitor unavailable; manual vitals required" : "Safety clock active"
  };
}

export function getLowerPriorityConstraints(patient: Patient, integration: IntegrationState) {
  const reasons: string[] = [];
  const priority = finalPriority(patient);
  const displayedConfidence = getDisplayedConfidence(patient, integration);

  if (patient.safetyResult.priority === "RED") {
    reasons.push(...patient.safetyResult.flags.map((flag) => `Safety Gate active: ${flag}`));
  }
  if (patient.trend === "Worsening") reasons.push("Worsening trajectory is present");
  if (patient.previousVitals?.spo2 !== undefined && patient.vitals.spo2 !== undefined && patient.vitals.spo2 < patient.previousVitals.spo2) {
    reasons.push("Oxygen saturation has decreased since the prior recording");
  }
  if (patient.aiRecommendation.missingData.length) {
    reasons.push(`Missing critical observations: ${patient.aiRecommendation.missingData.join(", ")}`);
  }
  if (displayedConfidence.confidenceLabel !== "High") {
    reasons.push(`Confidence is ${displayedConfidence.confidenceLabel.toLowerCase()}, so automated downgrading is not supported`);
  }
  if (isMonitorAffected(patient, integration)) {
    reasons.push("Live monitoring is unavailable; absence of new data is not evidence of improvement");
  }
  if (isEhrAffected(integration)) {
    reasons.push("Prior record access is unavailable; historical context cannot justify a downgrade");
  }
  if (patient.age < 12 || patient.age >= 70) {
    reasons.push("Age-aware threshold profile is active");
  }

  return {
    title: priority === "RED" ? "Why not YELLOW?" : "Why not lower?",
    minimumAutomatedPriority: priority,
    blocked: priority !== "GREEN" || reasons.length > 0,
    reasons: reasons.length ? reasons : ["No hard safety block is active, but clinician review remains required for any operational downgrade."],
    clinicianAuthority: "A licensed clinician may override with documented rationale."
  };
}

export function getShadowValidation(patients: Patient[]) {
  const sample = patients.length;
  const safetyGateCases = patients.filter((patient) => patient.safetyResult.priority === "RED").length;
  const clinicianReviewed = patients.filter((patient) => patient.clinicianDecision !== "Pending").length;
  const clinicianOverrides = patients.filter((patient) => patient.clinicianDecision === "Overridden" || patient.clinicianDecision === "Modified").length;
  const lowConfidence = patients.filter((patient) => patient.aiRecommendation.confidenceLabel === "Low").length;
  const geriatricRespiratory = patients.filter((patient) => patient.age >= 70 && (patient.chiefComplaint === "Breathlessness" || patient.chiefComplaint === "Weakness")).length;

  return {
    sample,
    safetyGateCases,
    clinicianReviewed,
    clinicianOverrides,
    lowConfidence,
    underTriageReview: patients.filter((patient) => patient.aiRecommendation.priority === "GREEN" && patient.aiRecommendation.confidenceLabel !== "High").length,
    overTriageReview: patients.filter((patient) => finalPriority(patient) !== patient.triageLevel).length,
    cohortSignals: [
      ["Pediatric", patients.filter((patient) => patient.age < 12).length],
      ["Adult", patients.filter((patient) => patient.age >= 12 && patient.age < 70).length],
      ["Geriatric", patients.filter((patient) => patient.age >= 70).length]
    ] as Array<[string, number]>,
    reviewSignal:
      geriatricRespiratory > 0
        ? "Geriatric respiratory/weakness presentations require focused local validation before operational use."
        : "No concentrated cohort review signal in the current synthetic sample."
  };
}

export function priorityRank(priority: Priority) {
  if (priority === "RED") return 3;
  if (priority === "YELLOW" || priority === "UNCERTAIN") return 2;
  return 1;
}
