export type Sex = "Female" | "Male" | "Other";
export type ArrivalMode = "Walk-in" | "Ambulance" | "Referred";
export type Complaint =
  | "Chest pain"
  | "Breathlessness"
  | "Fever"
  | "Abdominal pain"
  | "Head injury"
  | "Weakness"
  | "Vomiting"
  | "Dizziness"
  | "Allergic reaction"
  | "Minor injury";

export type Priority = "RED" | "YELLOW" | "GREEN" | "UNCERTAIN";
export type MonitoringMode = "Connected" | "Scheduled";
export type Trend = "Improving" | "Stable" | "Worsening";
export type ClinicianDecision = "Pending" | "Accepted" | "Modified" | "Overridden";

export interface Vitals {
  spo2?: number;
  heartRate?: number;
  respiratoryRate?: number;
  systolicBp?: number;
  diastolicBp?: number;
  temperature?: number;
  gcs?: number;
}

export interface TimelineEvent {
  time: string;
  title: string;
  detail: string;
  priority?: Priority;
}

export interface RiskPoint {
  time: string;
  risk: number;
}

export interface AiRecommendation {
  priority: Priority;
  confidence: number;
  confidenceLabel: "High" | "Moderate" | "Low";
  reasons: string[];
  missingData: string[];
  suggestedRoute: string;
  uncertaintyNote?: string;
}

export interface SafetyResult {
  priority: "RED" | "NONE";
  flags: string[];
  message?: string;
}

export interface Patient {
  id: string;
  age: number;
  sex: Sex;
  arrivalMode: ArrivalMode;
  chiefComplaint: Complaint;
  freeText?: string;
  history: string;
  allergies: string;
  diabetes: boolean;
  cardiacHistory: boolean;
  pregnancy: boolean;
  nurseObservations: string;
  arrivalMinutesAgo: number;
  waitingMinutes: number;
  vitals: Vitals;
  previousVitals?: Vitals;
  triageLevel: Priority;
  aiRecommendation: AiRecommendation;
  safetyResult: SafetyResult;
  monitoringMode: MonitoringMode;
  nextReassessmentMinutes: number;
  reassessmentOverdue: boolean;
  trend: Trend;
  status: "Waiting" | "In review" | "Escalated" | "Routed";
  riskTrend: RiskPoint[];
  timelineEvents: TimelineEvent[];
  clinicianDecision: ClinicianDecision;
  clinicianPriority?: Priority;
  overrideReason?: string;
  recentlyEscalated?: boolean;
}

export interface AuditEvent {
  id: string;
  time: string;
  patientId: string;
  action: string;
  recommendation: string;
  reasons: string[];
  clinicianResponse: string;
  systemRecommendation?: Priority;
  clinicianPriority?: Priority;
  clinicianRole?: string;
  overrideReason?: string;
}
