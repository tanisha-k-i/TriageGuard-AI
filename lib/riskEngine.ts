import type { AiRecommendation, Patient, Priority, Vitals } from "@/types/patient";
import { runSafetyGate } from "./safetyRules";

type RiskInput = {
  age: number;
  chiefComplaint: Patient["chiefComplaint"];
  vitals: Vitals;
  previousVitals?: Vitals;
  diabetes: boolean;
  cardiacHistory: boolean;
  pregnancy: boolean;
  history: string;
  nurseObservations: string;
};

const requiredVitals: Array<[keyof Vitals, string]> = [
  ["spo2", "Oxygen saturation"],
  ["heartRate", "Heart rate"],
  ["respiratoryRate", "Respiratory rate"],
  ["systolicBp", "Blood pressure"],
  ["temperature", "Temperature"],
  ["gcs", "Consciousness level"]
];

function priorityFromScore(score: number, missingCount: number): Priority {
  if (missingCount >= 4) return "UNCERTAIN";
  if (score >= 82) return "RED";
  if (score >= 45) return "YELLOW";
  if (score >= 34 && missingCount > 0) return "YELLOW";
  return "GREEN";
}

export function calculateDemoRisk(patient: RiskInput): AiRecommendation {
  const reasons: string[] = [];
  const missingData = requiredVitals.filter(([key]) => patient.vitals[key] === undefined).map(([, label]) => label);
  let score = 12;

  if (patient.age < 12) {
    score += 8;
    reasons.push(`Pediatric age band (${patient.age})`);
  }
  if (patient.age >= 70) {
    score += 16;
    reasons.push(`Geriatric age band (${patient.age})`);
  } else if (patient.age >= 60) {
    score += 9;
    reasons.push(`Older adult risk context`);
  }

  if (patient.chiefComplaint === "Chest pain") {
    score += 24;
    reasons.push("Chest pain presentation");
  }
  if (patient.chiefComplaint === "Breathlessness") {
    score += 22;
    reasons.push("Breathlessness reported");
  }
  if (patient.chiefComplaint === "Fever") {
    score += 12;
    reasons.push("Fever or infection-like presentation");
  }
  if (patient.chiefComplaint === "Head injury") {
    score += 17;
    reasons.push("Head injury needs reassessment");
  }

  const { vitals, previousVitals } = patient;
  if (vitals.spo2 !== undefined) {
    if (vitals.spo2 < 92) {
      score += 34;
      reasons.push(`Low oxygen saturation (${vitals.spo2}%)`);
    } else if (vitals.spo2 < 95) {
      score += 13;
      reasons.push(`Borderline oxygen saturation (${vitals.spo2}%)`);
    }
  }
  if (vitals.heartRate !== undefined) {
    if (vitals.heartRate >= 120) {
      score += 20;
      reasons.push(`Marked tachycardia (${vitals.heartRate})`);
    } else if (vitals.heartRate >= 105) {
      score += 10;
      reasons.push(`Heart rate trending high (${vitals.heartRate})`);
    }
  }
  if (vitals.respiratoryRate !== undefined) {
    if (vitals.respiratoryRate >= 24) {
      score += 20;
      reasons.push(`Elevated respiratory rate (${vitals.respiratoryRate})`);
    } else if (vitals.respiratoryRate >= 21) {
      score += 8;
      reasons.push("Respiratory rate above normal range");
    }
  }
  if (vitals.temperature !== undefined) {
    if (patient.age < 12 && vitals.temperature >= 38.5) {
      score += 15;
      reasons.push(`Pediatric fever (${vitals.temperature.toFixed(1)}C)`);
    } else if (patient.age >= 70 && vitals.temperature >= 38) {
      score += 16;
      reasons.push(`Older adult fever (${vitals.temperature.toFixed(1)}C)`);
    } else if (vitals.temperature >= 39) {
      score += 13;
      reasons.push(`High fever (${vitals.temperature.toFixed(1)}C)`);
    }
  }
  if (vitals.systolicBp !== undefined && (vitals.systolicBp < 95 || vitals.systolicBp > 190)) {
    score += 14;
    reasons.push(`Abnormal blood pressure (${vitals.systolicBp})`);
  }
  if (vitals.gcs !== undefined && vitals.gcs < 15) {
    score += 14;
    reasons.push(`Altered consciousness level (GCS ${vitals.gcs})`);
  }
  if (patient.diabetes) {
    score += 6;
    reasons.push("Diabetes in clinical context");
  }
  if (patient.cardiacHistory) {
    score += 8;
    reasons.push("Cardiac history");
  }
  if (patient.pregnancy) {
    score += 9;
    reasons.push("Pregnancy context");
  }

  if (previousVitals?.spo2 !== undefined && vitals.spo2 !== undefined && previousVitals.spo2 - vitals.spo2 >= 4) {
    score += 22;
    reasons.push("Oxygen saturation decreased");
  }
  if (
    previousVitals?.respiratoryRate !== undefined &&
    vitals.respiratoryRate !== undefined &&
    vitals.respiratoryRate - previousVitals.respiratoryRate >= 5
  ) {
    score += 16;
    reasons.push("Respiratory rate increased");
  }
  if (patient.nurseObservations.toLowerCase().includes("confusion")) {
    score += 14;
    reasons.push("Recent confusion reported");
  }
  if (patient.history.toLowerCase().includes("first-time") || patient.history.toLowerCase().includes("unknown history")) {
    score += 6;
    reasons.push("Limited or zero prior record");
  }

  score -= missingData.length * 4;
  score = Math.max(8, Math.min(97, score));

  const priority = priorityFromScore(score, missingData.length);
  const confidence = Math.max(42, Math.min(92, score - missingData.length * 6 + (reasons.length > 3 ? 6 : 0)));
  const confidenceLabel = confidence >= 80 ? "High" : confidence >= 62 ? "Moderate" : "Low";
  const safety = runSafetyGate(patient);

  let suggestedRoute = "Standard ED pathway";
  if (priority === "RED" || safety.priority === "RED") suggestedRoute = "Immediate clinical review";
  if (priority === "YELLOW") suggestedRoute = "Urgent physician assessment";
  if (priority === "UNCERTAIN") suggestedRoute = "Clinician reassessment";

  return {
    priority: safety.priority === "RED" ? "RED" : priority,
    confidence,
    confidenceLabel,
    reasons: reasons.length ? reasons : ["Vitals and complaint currently appear stable"],
    missingData,
    suggestedRoute,
    uncertaintyNote:
      priority === "UNCERTAIN" || confidence < 58
        ? "Evidence is insufficient for reliable automated prioritization. Human reassessment is recommended."
        : undefined
  };
}

export function finalPriority(patient: Pick<Patient, "safetyResult" | "triageLevel" | "aiRecommendation">): Priority {
  if (patient.safetyResult.priority === "RED") return "RED";
  if (patient.triageLevel === "RED") return "RED";
  if (patient.aiRecommendation.priority === "RED") return "RED";
  if (patient.triageLevel === "YELLOW" || patient.aiRecommendation.priority === "YELLOW") return "YELLOW";
  if (patient.aiRecommendation.priority === "UNCERTAIN") return "YELLOW";
  return "GREEN";
}
