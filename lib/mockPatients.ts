import type { AuditEvent, Patient, Vitals } from "@/types/patient";
import { calculateDemoRisk } from "./riskEngine";
import { runSafetyGate } from "./safetyRules";

const baseTime = "10:";

type SeedPatient = Omit<Patient, "aiRecommendation" | "safetyResult" | "timelineEvents" | "riskTrend"> & {
  riskSeed: number[];
};

function buildPatient(seed: SeedPatient): Patient {
  const safetyResult = runSafetyGate(seed);
  const aiRecommendation = calculateDemoRisk(seed);
  return {
    ...seed,
    safetyResult,
    aiRecommendation,
    timelineEvents: [
      { time: `${baseTime}${String(5 + (seed.waitingMinutes % 8)).padStart(2, "0")}`, title: "Initial triage", detail: `${seed.triageLevel} priority assigned`, priority: seed.triageLevel },
      { time: `${baseTime}${String(12 + (seed.waitingMinutes % 8)).padStart(2, "0")}`, title: "Reassessment check", detail: seed.trend === "Worsening" ? "Trend requires attention" : "No major change recorded", priority: seed.triageLevel }
    ],
    riskTrend: seed.riskSeed.map((risk, index) => ({
      time: `${index * 5}m`,
      risk
    }))
  };
}

const patients: SeedPatient[] = [
  {
    id: "P-1042",
    age: 64,
    sex: "Male",
    arrivalMode: "Ambulance",
    chiefComplaint: "Chest pain",
    history: "Hypertension; prior cardiac admission",
    allergies: "No known allergies",
    diabetes: false,
    cardiacHistory: true,
    pregnancy: false,
    nurseObservations: "Pale, diaphoretic, chest pressure",
    arrivalMinutesAgo: 22,
    waitingMinutes: 18,
    vitals: { spo2: 87, heartRate: 118, respiratoryRate: 24, systolicBp: 96, diastolicBp: 62, temperature: 37.2, gcs: 15 },
    triageLevel: "RED",
    monitoringMode: "Connected",
    nextReassessmentMinutes: 2,
    reassessmentOverdue: false,
    trend: "Worsening",
    status: "Escalated",
    clinicianDecision: "Pending",
    riskSeed: [72, 86, 94]
  },
  {
    id: "P-1018",
    age: 72,
    sex: "Female",
    arrivalMode: "Referred",
    chiefComplaint: "Breathlessness",
    history: "COPD, diabetes",
    allergies: "Penicillin",
    diabetes: true,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "Severe breathlessness, speaking short phrases",
    arrivalMinutesAgo: 34,
    waitingMinutes: 30,
    vitals: { spo2: 90, heartRate: 122, respiratoryRate: 26, systolicBp: 150, diastolicBp: 92, temperature: 38.1, gcs: 15 },
    triageLevel: "RED",
    monitoringMode: "Connected",
    nextReassessmentMinutes: 1,
    reassessmentOverdue: false,
    trend: "Worsening",
    status: "In review",
    clinicianDecision: "Accepted",
    riskSeed: [66, 79, 90]
  },
  {
    id: "P-1028",
    age: 31,
    sex: "Female",
    arrivalMode: "Walk-in",
    chiefComplaint: "Breathlessness",
    history: "Asthma as a child",
    allergies: "No known allergies",
    diabetes: false,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "Mild wheeze, anxious but alert",
    arrivalMinutesAgo: 45,
    waitingMinutes: 42,
    vitals: { spo2: 96, heartRate: 88, respiratoryRate: 18, systolicBp: 124, diastolicBp: 78, temperature: 37.1, gcs: 15 },
    triageLevel: "YELLOW",
    monitoringMode: "Connected",
    nextReassessmentMinutes: 4,
    reassessmentOverdue: false,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [34, 38, 41]
  },
  {
    id: "P-1061",
    age: 72,
    sex: "Male",
    arrivalMode: "Walk-in",
    chiefComplaint: "Fever",
    history: "Diabetes; weakness for two days",
    allergies: "Sulfa",
    diabetes: true,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "Family reports confusion. BP unavailable at intake.",
    arrivalMinutesAgo: 58,
    waitingMinutes: 54,
    vitals: { spo2: 95, heartRate: 106, respiratoryRate: 21, temperature: 39.1, gcs: 14 },
    triageLevel: "YELLOW",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 0,
    reassessmentOverdue: true,
    trend: "Worsening",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [48, 55, 64]
  },
  {
    id: "P-1055",
    age: 49,
    sex: "Female",
    arrivalMode: "Walk-in",
    chiefComplaint: "Abdominal pain",
    history: "Complex surgical history",
    allergies: "Latex",
    diabetes: false,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "Borderline vitals; uncertain pain pattern",
    arrivalMinutesAgo: 77,
    waitingMinutes: 74,
    vitals: { spo2: 96, heartRate: 103, respiratoryRate: 20, systolicBp: 102, diastolicBp: 68, temperature: 37.8, gcs: 15 },
    triageLevel: "YELLOW",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 5,
    reassessmentOverdue: false,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [39, 45, 47]
  },
  {
    id: "P-1047",
    age: 68,
    sex: "Male",
    arrivalMode: "Walk-in",
    chiefComplaint: "Dizziness",
    history: "Hypertension",
    allergies: "No known allergies",
    diabetes: false,
    cardiacHistory: true,
    pregnancy: false,
    nurseObservations: "Light-headed while standing",
    arrivalMinutesAgo: 64,
    waitingMinutes: 61,
    vitals: { spo2: 97, heartRate: 98, respiratoryRate: 18, systolicBp: 94, diastolicBp: 58, temperature: 36.9, gcs: 15 },
    triageLevel: "YELLOW",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 0,
    reassessmentOverdue: true,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [36, 41, 48]
  },
  {
    id: "P-1035",
    age: 39,
    sex: "Female",
    arrivalMode: "Referred",
    chiefComplaint: "Allergic reaction",
    history: "Food allergy",
    allergies: "Peanuts",
    diabetes: false,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "Rash improving; no airway concern",
    arrivalMinutesAgo: 29,
    waitingMinutes: 25,
    vitals: { spo2: 98, heartRate: 96, respiratoryRate: 18, systolicBp: 118, diastolicBp: 72, temperature: 36.8, gcs: 15 },
    triageLevel: "YELLOW",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 6,
    reassessmentOverdue: false,
    trend: "Improving",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [44, 39, 34]
  },
  {
    id: "P-1070",
    age: 55,
    sex: "Male",
    arrivalMode: "Walk-in",
    chiefComplaint: "Head injury",
    history: "Fall at home",
    allergies: "No known allergies",
    diabetes: false,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "No loss of consciousness; headache",
    arrivalMinutesAgo: 50,
    waitingMinutes: 47,
    vitals: { spo2: 98, heartRate: 92, respiratoryRate: 17, systolicBp: 142, diastolicBp: 86, temperature: 36.7, gcs: 15 },
    triageLevel: "YELLOW",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 3,
    reassessmentOverdue: false,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [38, 41, 42]
  },
  {
    id: "P-1084",
    age: 24,
    sex: "Male",
    arrivalMode: "Walk-in",
    chiefComplaint: "Minor injury",
    history: "Ankle injury while playing sport",
    allergies: "No known allergies",
    diabetes: false,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "Pain with weight bearing, otherwise well",
    arrivalMinutesAgo: 38,
    waitingMinutes: 35,
    vitals: { spo2: 99, heartRate: 78, respiratoryRate: 14, systolicBp: 118, diastolicBp: 74, temperature: 36.8, gcs: 15 },
    triageLevel: "GREEN",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 14,
    reassessmentOverdue: false,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [14, 14, 13]
  },
  {
    id: "P-1092",
    age: 19,
    sex: "Female",
    arrivalMode: "Walk-in",
    chiefComplaint: "Vomiting",
    history: "One day nausea",
    allergies: "No known allergies",
    diabetes: false,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "Hydration advice requested",
    arrivalMinutesAgo: 26,
    waitingMinutes: 23,
    vitals: { spo2: 99, heartRate: 84, respiratoryRate: 16, systolicBp: 110, diastolicBp: 70, temperature: 37.3, gcs: 15 },
    triageLevel: "GREEN",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 16,
    reassessmentOverdue: false,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [18, 20, 19]
  },
  {
    id: "P-1103",
    age: 82,
    sex: "Female",
    arrivalMode: "Referred",
    chiefComplaint: "Weakness",
    history: "Lives alone; diabetes",
    allergies: "No known allergies",
    diabetes: true,
    cardiacHistory: true,
    pregnancy: false,
    nurseObservations: "Weakness with reduced intake",
    arrivalMinutesAgo: 71,
    waitingMinutes: 69,
    vitals: { spo2: 96, heartRate: 104, respiratoryRate: 20, systolicBp: 100, diastolicBp: 64, temperature: 37.7, gcs: 15 },
    triageLevel: "YELLOW",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 4,
    reassessmentOverdue: false,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [42, 49, 53]
  },
  {
    id: "P-1116",
    age: 7,
    sex: "Male",
    arrivalMode: "Walk-in",
    chiefComplaint: "Fever",
    history: "Fever since evening",
    allergies: "No known allergies",
    diabetes: false,
    cardiacHistory: false,
    pregnancy: false,
    nurseObservations: "Alert, drinking fluids",
    arrivalMinutesAgo: 18,
    waitingMinutes: 15,
    vitals: { spo2: 99, heartRate: 112, respiratoryRate: 20, systolicBp: 104, diastolicBp: 66, temperature: 38.6, gcs: 15 },
    triageLevel: "GREEN",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 10,
    reassessmentOverdue: false,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [23, 25, 26]
  }
];

export function getMockPatients(): Patient[] {
  return patients.map(buildPatient);
}

export interface NewPatientInput {
  id: string;
  age: number;
  sex: Patient["sex"];
  arrivalMode: Patient["arrivalMode"];
  chiefComplaint: Patient["chiefComplaint"];
  history: string;
  allergies: string;
  diabetes: boolean;
  cardiacHistory: boolean;
  pregnancy: boolean;
  nurseObservations: string;
  vitals: Vitals;
}

export function buildNewPatient(input: NewPatientInput): Patient {
  return buildPatient({
    ...input,
    arrivalMinutesAgo: 0,
    waitingMinutes: 0,
    triageLevel: "GREEN",
    monitoringMode: "Scheduled",
    nextReassessmentMinutes: 12,
    reassessmentOverdue: false,
    trend: "Stable",
    status: "Waiting",
    clinicianDecision: "Pending",
    riskSeed: [20, 22, 24]
  });
}

export const initialAuditEvents: AuditEvent[] = [
  {
    id: "A-1001",
    time: "10:20:04",
    patientId: "P-1042",
    action: "Clinical Safety Gate escalated priority",
    recommendation: "RED - Immediate clinical review",
    reasons: ["SpO2 = 87%", "Time-critical chest pain presentation"],
    clinicianResponse: "Pending acknowledgement"
  },
  {
    id: "A-1002",
    time: "10:21:18",
    patientId: "P-1018",
    action: "Priority confirmed",
    recommendation: "RED - Immediate clinical review",
    reasons: ["Respiratory rate = 26", "Marked tachycardia"],
    clinicianResponse: "Accepted by Nurse Demo"
  }
];
