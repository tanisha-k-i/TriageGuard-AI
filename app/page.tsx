"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, Building2, CheckCircle2, ClipboardList, Gauge, HeartPulse, Info, Menu, PanelLeftClose, Plus, RefreshCw, Route, Settings, Siren, UserPlus } from "lucide-react";
import clsx from "clsx";
import type { NewPatientInput } from "@/lib/mockPatients";
import type { AuditEvent, Patient, Priority } from "@/types/patient";
import { getMockPatients, buildNewPatient, initialAuditEvents } from "@/lib/mockPatients";
import { calculateDemoRisk, finalPriority } from "@/lib/riskEngine";
import { runSafetyGate } from "@/lib/safetyRules";
import { getOperationalPriority, sortPatientsByQueue } from "@/lib/queueEngine";
import { getReassessmentInterval, timestamp } from "@/lib/reassessment";
import { defaultIntegrationState, getDisplayedConfidence, getSafetyClock, getShadowValidation } from "@/lib/safetyFeatures";
import { AuditLog } from "@/components/AuditLog";
import { PatientDetail } from "@/components/PatientDetail";
import { PatientForm } from "@/components/PatientForm";
import { PatientQueue } from "@/components/PatientQueue";
import { SafetyEnvelope } from "@/components/SafetyEnvelope";
import { Badge, Button, Panel, PriorityBadge } from "@/components/ui";

type PrototypeView = "command" | "patient" | "intake" | "audit" | "system";

const views: Array<{ id: PrototypeView; label: string; icon: typeof Route }> = [
  { id: "command", label: "Command", icon: Route },
  { id: "intake", label: "Intake", icon: UserPlus },
  { id: "audit", label: "Audit", icon: ClipboardList },
  { id: "system", label: "System", icon: Settings }
];

const coverageGroups = [
  ["Patient Diversity", ["18 synthetic patients", "Pediatric, adult, and geriatric cases", "Ambiguous presentations", "Zero-history and first-time patients"]],
  ["Safety", ["Age-aware threshold profile", "Deterministic Clinical Safety Gate", "Escalation bias under uncertainty", "Risk layer cannot suppress hard red flags"]],
  ["Operations", ["5-minute reassessment", "Deterioration detection", "Queue reprioritization", "3x surge simulation"]],
  ["Clinician Control", ["Accept recommendation", "Modify priority", "Override recommendation", "Audit event with rationale"]],
  ["Governance", ["Synthetic data only", "HIPAA-oriented design assumption", "Role-based access principle", "Audit-first governance"]]
];

function priorityCounts(patients: Patient[]) {
  return patients.reduce(
    (acc, patient) => {
      const priority = getOperationalPriority(patient);
      if (priority === "RED") acc.red += 1;
      else if (priority === "YELLOW" || priority === "UNCERTAIN") acc.yellow += 1;
      else acc.green += 1;
      if (patient.reassessmentOverdue) acc.overdue += 1;
      return acc;
    },
    { red: 0, yellow: 0, green: 0, overdue: 0 }
  );
}

function compactPriorityChange(patient: Patient) {
  if (!patient.recentlyEscalated) return null;
  return {
    patientId: patient.id,
    detail: "YELLOW -> RED",
    vitals: ["SpO2 96 -> 88%", "RR 18 -> 27", "HR 88 -> 112"]
  };
}

function cloneWithRisk(patient: Patient, patch: Partial<Patient>): Patient {
  const merged = { ...patient, ...patch };
  const safetyResult = runSafetyGate(merged);
  const aiRecommendation = calculateDemoRisk(merged);
  return {
    ...merged,
    safetyResult,
    aiRecommendation,
    triageLevel: safetyResult.priority === "RED" || aiRecommendation.priority === "RED" ? "RED" : merged.triageLevel
  };
}

function auditId() {
  return `A-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isSurgePatient(patient: Patient) {
  return patient.id.includes("-S");
}

function cloneForSurge(patient: Patient, wave: 1 | 2, index: number): Patient {
  const waitingOffset = wave * 11 + (index % 6) * 3;
  return {
    ...patient,
    id: `${patient.id}-S${wave}`,
    arrivalMode: index % 4 === 0 ? "Ambulance" : patient.arrivalMode,
    waitingMinutes: patient.waitingMinutes + waitingOffset,
    arrivalMinutesAgo: patient.arrivalMinutesAgo + waitingOffset,
    nextReassessmentMinutes: Math.max(0, patient.nextReassessmentMinutes - wave * 2),
    reassessmentOverdue: patient.reassessmentOverdue || patient.nextReassessmentMinutes <= wave * 2,
    status: patient.status === "Routed" ? "Waiting" : patient.status,
    clinicianDecision: "Pending",
    clinicianPriority: undefined,
    overrideReason: undefined,
    recentlyEscalated: false,
    timelineEvents: [
      ...patient.timelineEvents.slice(-1),
      {
        time: timestamp(),
        title: `Surge duplicate wave ${wave}`,
        detail: "Synthetic patient added to simulate 3x emergency-department volume",
        priority: finalPriority(patient)
      }
    ],
    riskTrend: patient.riskTrend.map((point) => ({ ...point, risk: Math.min(97, point.risk + wave * 3) }))
  };
}

function reassessPatient(patient: Patient): { patient: Patient; escalated: boolean; becameOverdue: boolean } {
  const wasRed = finalPriority(patient) === "RED";
  const shouldPrototypeDeteriorate = patient.id === "P-1028" && !wasRed;
  const nextTimer = patient.monitoringMode === "Connected" ? getReassessmentInterval(patient) : Math.max(0, patient.nextReassessmentMinutes - 5);
  const becameOverdue = patient.monitoringMode === "Scheduled" && !patient.reassessmentOverdue && patient.nextReassessmentMinutes <= 5;

  const patch: Partial<Patient> = {
    waitingMinutes: patient.waitingMinutes + 5,
    arrivalMinutesAgo: patient.arrivalMinutesAgo + 5,
    nextReassessmentMinutes: nextTimer,
    reassessmentOverdue: patient.monitoringMode === "Scheduled" ? patient.reassessmentOverdue || patient.nextReassessmentMinutes <= 5 : false,
    recentlyEscalated: false
  };

  if (shouldPrototypeDeteriorate) {
    patch.previousVitals = patient.vitals;
    patch.vitals = {
      ...patient.vitals,
      spo2: 88,
      respiratoryRate: 27,
      heartRate: 112
    };
    patch.triageLevel = "RED";
    patch.trend = "Worsening";
    patch.status = "Escalated";
    patch.nextReassessmentMinutes = 1;
    patch.reassessmentOverdue = false;
    patch.recentlyEscalated = true;
    patch.riskTrend = [...patient.riskTrend, { time: "+5m", risk: 94 }];
    patch.timelineEvents = [
      ...patient.timelineEvents,
      { time: timestamp(), title: "Automatic 5-min recheck", detail: "Connected vitals updated", priority: patient.triageLevel },
      { time: timestamp(1), title: "Deterioration detected", detail: "SpO2 decline and respiratory rate increase", priority: "RED" },
      { time: timestamp(2), title: "Escalated", detail: "Patient reprioritized and nurse station alerted", priority: "RED" }
    ];
  } else {
    patch.timelineEvents = [
      ...patient.timelineEvents,
      {
        time: timestamp(),
        title: "5-min recheck completed",
        detail: patch.reassessmentOverdue ? "Scheduled reassessment is overdue" : "Risk score refreshed",
        priority: patient.triageLevel
      }
    ].slice(-8);
  }

  const reassessed = cloneWithRisk(patient, patch);
  const escalated = !wasRed && finalPriority(reassessed) === "RED";
  return { patient: reassessed, escalated, becameOverdue };
}

export default function Home() {
  const [patients, setPatients] = useState<Patient[]>(() => getMockPatients());
  const [selectedId, setSelectedId] = useState("P-1028");
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(initialAuditEvents);
  const [formOpen, setFormOpen] = useState(false);
  const [lastRecheck, setLastRecheck] = useState("Awaiting first cycle");
  const [surgeMode, setSurgeMode] = useState(false);
  const [activeView, setActiveView] = useState<PrototypeView>("command");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [escalationAlertPatientId, setEscalationAlertPatientId] = useState<string | null>(null);
  const [integration, setIntegration] = useState(defaultIntegrationState);
  const sortedPatients = useMemo(() => sortPatientsByQueue(patients), [patients]);
  const selectedPatient = patients.find((patient) => patient.id === selectedId) ?? sortedPatients[0];
  const escalationAlertPatient = escalationAlertPatientId ? patients.find((patient) => patient.id === escalationAlertPatientId) : undefined;
  const counts = priorityCounts(patients);
  const connectedCount = patients.filter((patient) => patient.monitoringMode === "Connected").length;
  const safetyClockPatients = sortedPatients.filter((patient) => {
    const clock = getSafetyClock(patient, integration);
    return clock.state === "overdue" || clock.manualRequired || patient.trend === "Worsening" || getDisplayedConfidence(patient, integration).confidenceLabel === "Low";
  });
  const missingDataPatients = sortedPatients.filter((patient) => patient.aiRecommendation.missingData.length > 0);
  const recentChange = sortedPatients.map(compactPriorityChange).find(Boolean);
  const shadowValidation = getShadowValidation(patients);
  const degradedMode = integration.monitorFeed === "disconnected" || integration.ehr === "disconnected";
  const nextId = `P-${1120 + patients.length}`;

  function updatePatient(id: string, updater: (patient: Patient) => Patient) {
    setPatients((current) => current.map((patient) => (patient.id === id ? updater(patient) : { ...patient, recentlyEscalated: false })));
  }

  function simulateDeterioration() {
    const id = selectedPatient.id;
    updatePatient(id, (patient) => {
      const previousVitals = patient.vitals;
      const deteriorated = cloneWithRisk(patient, {
        previousVitals,
        vitals: {
          ...patient.vitals,
          spo2: Math.min(patient.vitals.spo2 ?? 96, 88),
          respiratoryRate: Math.max(patient.vitals.respiratoryRate ?? 18, 27),
          heartRate: Math.max(patient.vitals.heartRate ?? 88, 112)
        },
        triageLevel: "RED",
        trend: "Worsening",
        status: "Escalated",
        nextReassessmentMinutes: 1,
        reassessmentOverdue: false,
        recentlyEscalated: true,
        riskTrend: [...patient.riskTrend, { time: "now", risk: 94 }],
        timelineEvents: [
          ...patient.timelineEvents,
          { time: timestamp(), title: "Deterioration detected", detail: "SpO2 decline and respiratory rate increase", priority: "RED" },
          { time: timestamp(1), title: "Escalated", detail: "Nurse station alerted", priority: "RED" }
        ]
      });
      return deteriorated;
    });
    setAuditEvents((events) => [
      {
        id: auditId(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        patientId: id,
        action: "Safety escalation recorded",
        recommendation: "Yellow -> Red",
        reasons: ["Oxygen saturation decreased", "Respiratory rate increased", "Heart rate rising"],
        clinicianResponse: "Awaiting nurse confirmation"
      },
      ...events
    ]);
    setEscalationAlertPatientId(id);
    setActiveView("patient");
  }

  const runFiveMinuteRecheck = useCallback((source: "manual" | "auto" = "manual") => {
    const results = patients.map((patient) => reassessPatient(patient));
    const reassessed = results.map((result) => result.patient);
    const escalatedPatient = results.find((result) => result.escalated)?.patient;
    const overduePatients = results.filter((result) => result.becameOverdue).map((result) => result.patient);

    setPatients(reassessed);

    const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    setLastRecheck(`${now} (${source === "auto" ? "automatic" : "manual"})`);

    if (escalatedPatient) {
      setSelectedId(escalatedPatient.id);
      setAuditEvents((events) => [
        {
          id: auditId(),
          time: now,
          patientId: escalatedPatient.id,
          action: "Automatic 5-min recheck escalated patient",
          recommendation: "Yellow -> Red",
          reasons: ["SpO2 dropped to 88%", "Respiratory rate increased to 27", "Heart rate rose to 112"],
          clinicianResponse: "Awaiting nurse confirmation"
        },
        ...events
      ]);
      setEscalationAlertPatientId(escalatedPatient.id);
      setActiveView("patient");
      return;
    }

    if (overduePatients.length) {
      setSelectedId(overduePatients[0].id);
      setAuditEvents((events) => [
        {
          id: auditId(),
          time: now,
          patientId: overduePatients[0].id,
          action: "Scheduled reassessment overdue",
          recommendation: `${finalPriority(overduePatients[0])} - Clinical reassessment required`,
          reasons: ["Reassessment timer reached zero"],
          clinicianResponse: "Awaiting nurse reassessment"
        },
        ...events
      ]);
      setActiveView("patient");
      return;
    }

    setAuditEvents((events) => [
        {
          id: auditId(),
        time: now,
        patientId: "ALL",
        action: "5-min recheck completed",
        recommendation: "Queue priorities refreshed",
        reasons: ["Updated waiting times", "Refreshed timers", "Re-ran safety gate and risk engine"],
        clinicianResponse: "No new automatic escalation"
      },
      ...events
    ]);
  }, [patients]);

  function handleDecision({
    decision,
    priority,
    rationale
  }: {
    decision: "Accepted" | "Modified" | "Overridden";
    priority?: Priority;
    rationale?: string;
  }) {
    const id = selectedPatient.id;
    const systemRecommendation = finalPriority(selectedPatient);
    const clinicianPriority = decision === "Accepted" ? systemRecommendation : priority;
    updatePatient(id, (patient) => ({
      ...patient,
      clinicianDecision: decision,
      clinicianPriority,
      overrideReason: rationale,
      status: decision === "Accepted" ? "Routed" : "In review",
      timelineEvents: [
        ...patient.timelineEvents,
        {
          time: timestamp(),
          title: decision === "Accepted" ? "Clinical recommendation accepted" : `Recommendation ${decision.toLowerCase()}`,
          detail: "Decision recorded in audit log",
          priority: clinicianPriority ?? finalPriority(patient)
        }
      ]
    }));
    setAuditEvents((events) => [
      {
        id: auditId(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        patientId: id,
        action: decision === "Accepted" ? "Priority confirmed" : `Clinician ${decision.toLowerCase()} recommendation`,
        recommendation: `${systemRecommendation} - ${selectedPatient.aiRecommendation.suggestedRoute}`,
        reasons: selectedPatient.aiRecommendation.reasons,
        clinicianResponse: decision === "Accepted" ? `Accepted ${systemRecommendation}` : `${decision} to ${clinicianPriority}`,
        systemRecommendation,
        clinicianPriority,
        clinicianRole: "Nurse Reviewer",
        overrideReason: rationale
      },
      ...events
    ]);
    setActiveView("audit");
  }

  function createPatient(input: NewPatientInput) {
    const patient = buildNewPatient(input);
    const initialPriority: Priority = finalPriority(patient);
    const withPriority = {
      ...patient,
      triageLevel: initialPriority === "UNCERTAIN" ? "YELLOW" : initialPriority,
      timelineEvents: [
        ...patient.timelineEvents,
        {
          time: timestamp(),
          title: patient.safetyResult.priority === "RED" ? "Clinical Safety Gate triggered" : "Decision-support risk layer completed",
          detail: patient.aiRecommendation.suggestedRoute,
          priority: initialPriority
        }
      ]
    };
    setPatients((current) => [withPriority, ...current]);
    setSelectedId(patient.id);
    setActiveView("patient");
    setAuditEvents((events) => [
      {
        id: auditId(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        patientId: patient.id,
        action: patient.safetyResult.priority === "RED" ? "Clinical Safety Gate escalated priority" : "Decision-support assessment completed",
        recommendation: `${initialPriority} - ${patient.aiRecommendation.suggestedRoute}`,
        reasons: [...patient.safetyResult.flags, ...patient.aiRecommendation.reasons],
        clinicianResponse: "Pending clinician decision"
      },
      ...events
    ]);
  }

  function toggleSurgeMode() {
    if (surgeMode) {
      setPatients((current) => current.filter((patient) => !isSurgePatient(patient)));
      setSurgeMode(false);
      setActiveView("command");
      setAuditEvents((events) => [
        {
          id: auditId(),
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
          patientId: "ALL",
          action: "Surge simulation ended",
          recommendation: "Returned to baseline synthetic queue",
          reasons: ["Removed surge-wave synthetic duplicates"],
          clinicianResponse: "Prototype reset"
        },
        ...events
      ]);
      return;
    }

    setPatients((current) => {
      const basePatients = current.filter((patient) => !isSurgePatient(patient));
      const surgePatients = basePatients.flatMap((patient, index) => [cloneForSurge(patient, 1, index), cloneForSurge(patient, 2, index)]);
      return [...basePatients, ...surgePatients];
    });
    setSurgeMode(true);
    setActiveView("command");
    setAuditEvents((events) => [
      {
        id: auditId(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        patientId: "ALL",
        action: "3x surge mode simulated",
        recommendation: "Queue priorities recalculated under crowding",
        reasons: ["Synthetic arrivals tripled", "Reassessment timers tightened", "Risk sorting preserved"],
        clinicianResponse: "Command view updated"
      },
      ...events
    ]);
  }

  function setIntegrationStatus(key: "monitorFeed" | "ehr", value: "connected" | "disconnected") {
    setIntegration((current) => ({ ...current, [key]: value }));
    const disconnected = value === "disconnected";
    const affected = key === "monitorFeed" ? patients.filter((patient) => patient.monitoringMode === "Connected").length : patients.length;
    setAuditEvents((events) => [
      {
        id: auditId(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        patientId: "ALL",
        action: disconnected ? "Integration disconnected" : "Integration restored",
        recommendation: disconnected ? "Degraded mode activated" : "Degraded mode cleared",
        reasons: [
          key === "monitorFeed" ? "Simulated monitor feed status changed" : "Simulated EHR/history access status changed",
          disconnected ? `${affected} patients require safer manual review assumptions` : "No missing interval measurements were reconstructed"
        ],
        clinicianResponse: "System simulation"
      },
      ...events
    ]);
  }

  function restoreIntegrations() {
    setIntegration(defaultIntegrationState);
    setAuditEvents((events) => [
      {
        id: auditId(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        patientId: "ALL",
        action: "Integrations restored",
        recommendation: "Connected monitoring and EHR simulation restored",
        reasons: ["No missed measurements reconstructed", "Safety clocks remain active"],
        clinicianResponse: "System simulation"
      },
      ...events
    ]);
  }

  useEffect(() => {
    const interval = window.setInterval(() => runFiveMinuteRecheck("auto"), 300_000);
    return () => window.clearInterval(interval);
  }, [runFiveMinuteRecheck]);

  return (
    <main className="min-h-screen px-6 py-5">
      <div className={clsx("grid w-full gap-5 transition-[grid-template-columns] duration-300", sidebarOpen ? "grid-cols-[184px_minmax(0,1fr)]" : "grid-cols-[72px_minmax(0,1fr)]")}>
        <aside className={clsx("sticky top-5 flex h-[calc(100vh-40px)] flex-col rounded-md border border-slate-200 bg-slate-950 text-white transition-all duration-300", sidebarOpen ? "p-3" : "p-3")}>
          <div className={clsx("flex items-center border-b border-white/10 pb-4", sidebarOpen ? "justify-between gap-3" : "justify-center")}>
            <div className={clsx("flex items-center", sidebarOpen ? "gap-3" : "justify-center")}>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-teal-500">
              <HeartPulse className="h-6 w-6" />
            </div>
            {sidebarOpen && <div>
              <div className="text-base font-black">TriageGuard</div>
              <div className="text-xs font-semibold text-slate-400">ED Nurse Console</div>
            </div>}
            </div>
            {sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(false)}
                className="rounded-md p-2 text-slate-300 hover:bg-white/10 hover:text-white"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
          </div>

          {!sidebarOpen && (
            <button
              onClick={() => setSidebarOpen(true)}
              className="mt-4 flex h-10 w-full items-center justify-center rounded-md border border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:text-white"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
          )}

          {sidebarOpen && <div className="mt-4 rounded-md border border-white/10 bg-white/5 p-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-400">
              <Building2 className="h-4 w-4" />
              Synthetic ED
            </div>
            <div className="mt-2 text-sm font-black">Prototype Ward A</div>
            <div className="mt-1 text-xs font-semibold text-slate-400">Day shift | Synthetic data</div>
          </div>}

          <nav className="mt-4 grid gap-1">
            {views.map((view) => {
              const Icon = view.icon;
              return (
                <button
                  key={view.id}
                  onClick={() => setActiveView(view.id)}
                  className={clsx(
                    "flex items-center rounded-md text-left text-sm font-bold transition",
                    sidebarOpen ? "gap-3 px-3 py-2.5" : "h-11 justify-center px-0",
                    activeView === view.id ? "bg-teal-500 text-white" : "text-slate-300 hover:bg-white/10 hover:text-white"
                  )}
                  title={!sidebarOpen ? view.label : undefined}
                  aria-label={view.label}
                >
                  <Icon className="h-4 w-4" />
                  {sidebarOpen && view.label}
                </button>
              );
            })}
          </nav>

          {sidebarOpen && <div className="mt-auto pt-4">
            <div className="rounded-md border border-amber-300/30 bg-amber-300/10 p-3 text-xs font-semibold leading-5 text-amber-100">
              Clinician remains accountable. The system never downgrades priority without review.
            </div>
          </div>}
        </aside>

        <div>
          <header className="mb-3 rounded-md border border-slate-200 bg-white px-4 py-3">
            <div className="flex items-start justify-between gap-5">
              <div>
                <div className="flex items-center gap-3">
                  <div>
                    <h1 className="text-[22px] font-semibold tracking-tight text-slate-950">Triage does not stop at first assessment.</h1>
                    <p className="text-sm font-medium text-slate-500">TriageGuard continuously reassesses waiting patients, detects deterioration, explains priority changes, and keeps clinicians in control.</p>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-600">
                  <span>{patients.length} waiting</span>
                  <span className="text-red-700">{counts.red} red</span>
                  <span className="text-amber-700">{counts.yellow} yellow</span>
                  <span className="text-green-700">{counts.green} green</span>
                  <span className="text-blue-700">{counts.overdue} overdue</span>
                  <span>{integration.monitorFeed === "connected" ? `Connected monitors: ${connectedCount}/${patients.length}` : "Monitor feed: unavailable"}</span>
                  <span>Last reassessment: {lastRecheck}</span>
                </div>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" onClick={() => runFiveMinuteRecheck("manual")}>
                  <RefreshCw className="h-4 w-4" />
                  Run Reassessment
                </Button>
                <Button variant={surgeMode ? "danger" : "secondary"} onClick={toggleSurgeMode}>
                  <Gauge className="h-4 w-4" />
                  {surgeMode ? "Reset Surge" : "Simulate Surge"}
                </Button>
                <Button onClick={() => setFormOpen(true)}>
                  <Plus className="h-4 w-4" />
                  New Patient
                </Button>
              </div>
            </div>
          </header>
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
            <Badge tone={surgeMode ? "red" : "slate"}>Surge: {surgeMode ? "3x simulated arrivals" : "Normal"}</Badge>
            <Badge tone={degradedMode ? "amber" : "green"}>Integrations: {degradedMode ? "Degraded" : "Connected"}</Badge>
            <Badge tone="blue">
              <Info className="h-3.5 w-3.5" />
              Research prototype
            </Badge>
            <Badge tone="slate">Experimental prototype · synthetic data only</Badge>
            <Badge tone="teal">
              <Activity className="h-3.5 w-3.5" />
              Acuity-sorted queue
            </Badge>
          </div>

          {degradedMode && (
            <section className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="section-label text-amber-700">Degraded Mode</div>
                  <p className="mt-1 text-sm font-semibold text-amber-900">
                    {integration.monitorFeed === "disconnected" ? "Monitor feed unavailable" : "EHR/history unavailable"} · manual observations required · stale or missing data cannot indicate improvement.
                  </p>
                </div>
                <Button variant="secondary" onClick={() => setActiveView("system")}>View simulation</Button>
              </div>
            </section>
          )}

        {escalationAlertPatient && activeView !== "system" && activeView !== "audit" && (
          <section className="slide-in mb-4 rounded-md border border-red-200 bg-red-50 p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-md bg-red-700 p-2 text-white">
                  <Siren className="h-5 w-5" />
                </div>
                <div>
                  <div className="section-label text-red-700">Clinical Escalation</div>
                  <div className="mt-1 text-base font-semibold text-red-950">{escalationAlertPatient.id} · YELLOW -&gt; RED · moved up queue</div>
                  <p className="mt-0.5 text-sm font-medium text-red-800">SpO2 96 -&gt; 88% · RR 18 -&gt; 27 · HR 88 -&gt; 112</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSelectedId(escalationAlertPatient.id);
                    setActiveView("patient");
                    setEscalationAlertPatientId(null);
                  }}
                >
                  Review Patient
                </Button>
                <Button variant="ghost" onClick={() => setEscalationAlertPatientId(null)}>
                  Acknowledge
                </Button>
              </div>
            </div>
          </section>
        )}

        <section className="space-y-5">
          {activeView === "command" && (
            <div className="grid grid-cols-[minmax(0,1fr)_320px] gap-4">
              <PatientQueue patients={sortedPatients} selectedId={selectedPatient.id} integration={integration} onSelect={(id) => { setSelectedId(id); setActiveView("patient"); }} />
              <div className="space-y-4">
                <Panel className="p-4">
                  <div className="section-label">Attention Required</div>
                  <div className="mt-3 space-y-3">
                    {safetyClockPatients.slice(0, 4).map((patient) => {
                      const clock = getSafetyClock(patient, integration);
                      const confidence = getDisplayedConfidence(patient, integration);
                      return (
                      <button
                        key={patient.id}
                        onClick={() => { setSelectedId(patient.id); setActiveView("patient"); }}
                        className="w-full rounded-md border border-amber-200 bg-amber-50 p-3 text-left hover:bg-amber-100"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-950">{patient.id}</span>
                          <PriorityBadge priority={getOperationalPriority(patient)} />
                        </div>
                        <div className="mt-1 text-xs font-semibold text-amber-800">{clock.label} · {confidence.confidenceLabel} confidence</div>
                        <div className="mt-0.5 text-xs font-medium text-amber-700">{clock.detail}</div>
                      </button>
                    );})}
                    {!safetyClockPatients.length && <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-600">No overdue reassessments.</div>}
                  </div>
                </Panel>

                <Panel className="p-4">
                  <div className="section-label">Recent Clinical Change</div>
                  {recentChange ? (
                    <div className="mt-3 rounded-md border border-red-200 bg-red-50 p-3">
                      <div className="flex items-center justify-between">
                        <div className="text-sm font-semibold text-red-900">{recentChange.patientId}</div>
                        <Badge tone="red">{recentChange.detail}</Badge>
                      </div>
                      <div className="mt-2 grid gap-1 text-xs font-semibold text-red-800">
                        {recentChange.vitals.map((item) => <div key={item}>{item}</div>)}
                      </div>
                      <Button className="mt-3 w-full" variant="secondary" onClick={() => { setSelectedId(recentChange.patientId); setActiveView("patient"); }}>
                        Review Patient
                      </Button>
                    </div>
                  ) : (
                    <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-600">No new escalation in this cycle.</div>
                  )}
                </Panel>

                <Panel className="p-4">
                  <div className="section-label">Data Completeness Watch</div>
                  <div className="mt-3 space-y-2">
                    {missingDataPatients.slice(0, 3).map((patient) => (
                      <button
                        key={patient.id}
                        onClick={() => { setSelectedId(patient.id); setActiveView("patient"); }}
                        className="w-full rounded-md border border-slate-200 bg-white p-3 text-left hover:bg-slate-50"
                      >
                        <div className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                          <span>{patient.id}</span>
                          <span className="text-xs text-slate-500">{patient.aiRecommendation.confidenceLabel}</span>
                        </div>
                        <div className="mt-1 text-xs font-medium text-slate-500">{patient.aiRecommendation.missingData.join(", ")}</div>
                      </button>
                    ))}
                    {!missingDataPatients.length && <div className="rounded-md border border-slate-200 bg-slate-50 p-3 text-sm font-semibold text-slate-600">Required intake fields complete.</div>}
                  </div>
                </Panel>
              </div>
            </div>
          )}

          {activeView === "patient" && (
            <div className="grid grid-cols-[minmax(0,1fr)_360px] gap-5">
              <PatientDetail patient={selectedPatient} integration={integration} onDeteriorate={simulateDeterioration} onDecision={handleDecision} />
              <aside className="space-y-4">
                <Panel className="p-4">
                  <div className="section-label">Patient Context</div>
                  <div className="mt-3 space-y-3 text-sm">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Age Band</div>
                      <div className="mt-1 font-semibold text-slate-900">{selectedPatient.age < 12 ? "Pediatric" : selectedPatient.age >= 70 ? "Geriatric" : "Adult"} · age-aware thresholds applied</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">History</div>
                      <div className="mt-1 font-medium leading-5 text-slate-700">{integration.ehr === "disconnected" ? "Prior history temporarily unavailable" : selectedPatient.history}</div>
                      {integration.ehr === "disconnected" && <div className="mt-1 text-xs font-semibold text-amber-700">No automatic downgrade while historical context is unavailable.</div>}
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Allergies</div>
                      <div className="mt-1 font-medium text-slate-700">{selectedPatient.allergies}</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Data Completeness</div>
                      <div className="mt-1 font-semibold text-slate-900">{selectedPatient.aiRecommendation.missingData.length ? "Incomplete" : "Complete"} · confidence {getDisplayedConfidence(selectedPatient, integration).confidence}%</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">Missing Information</div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selectedPatient.aiRecommendation.missingData.length ? selectedPatient.aiRecommendation.missingData.map((item) => <Badge key={item} tone="amber">{item}</Badge>) : <Badge tone="green">No required fields missing</Badge>}
                      </div>
                    </div>
                  </div>
                  <Button className="mt-4" variant="secondary" onClick={() => setActiveView("command")}>Back to queue</Button>
                </Panel>
                <AuditLog events={auditEvents.slice(0, 3)} />
              </aside>
            </div>
          )}

          {activeView === "intake" && (
            <div className="grid grid-cols-[0.85fr_1.15fr] gap-5">
              <Panel className="p-5">
                <div className="flex items-center gap-2 font-black text-slate-950">
                  <UserPlus className="h-5 w-5 text-teal-600" />
                  Intake Workspace
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-600">A nurse can add a synthetic patient, leave fields blank when data is unavailable, and immediately run the safety gate plus decision-support scoring.</p>
                <div className="mt-4 grid gap-2 text-sm font-semibold text-slate-700">
                  <div className="rounded-md bg-slate-50 p-3">Structured vitals and complaint capture</div>
                  <div className="rounded-md bg-slate-50 p-3">Missing data lowers confidence</div>
                  <div className="rounded-md bg-slate-50 p-3">Zero-history patients bias toward reassessment</div>
                </div>
                <Button className="mt-5" onClick={() => setFormOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Add synthetic patient
                </Button>
              </Panel>
              <PatientQueue patients={sortedPatients.slice(0, 8)} selectedId={selectedPatient.id} integration={integration} onSelect={(id) => { setSelectedId(id); setActiveView("patient"); }} />
            </div>
          )}

          {activeView === "audit" && (
            <div className="grid grid-cols-[360px_minmax(0,1fr)] gap-5">
              <SafetyEnvelope />
              <AuditLog events={auditEvents} />
            </div>
          )}

          {activeView === "system" && (
            <div className="grid grid-cols-[360px_minmax(0,1fr)] gap-5">
              <div className="space-y-5">
              <Panel className="p-5">
                <div className="flex items-center gap-2 font-semibold text-slate-950">
                  <Settings className="h-5 w-5 text-teal-600" />
                  System Profile
                </div>
                <p className="mt-3 text-sm font-semibold leading-6 text-slate-600">
                  Secondary simulation and governance context lives here so the command screen stays focused on active patients.
                </p>
                <div className="mt-4 grid gap-2 text-sm font-semibold text-slate-700">
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3">Assumption: US HIPAA-aligned hospital pilot</div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3">Triage scale: 5-level concept simplified to RED, YELLOW, GREEN, UNCERTAIN</div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3">Volume: 100-500+ visits/day, tested with 3x surge simulation</div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3">Dataset: 18 synthetic patients with mixed history availability</div>
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-3">Technical maturity: manual intake, scheduled reassessment, connected-monitor simulation</div>
                </div>
              </Panel>

              <Panel className="p-5">
                <div className="section-label">Integration Status</div>
                <div className="mt-3 space-y-3">
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">Monitor feed</div>
                        <div className="text-xs font-semibold text-slate-500">Simulated integration state</div>
                      </div>
                      <Badge tone={integration.monitorFeed === "connected" ? "green" : "amber"}>{integration.monitorFeed}</Badge>
                    </div>
                    <Button className="mt-3 w-full" variant="secondary" onClick={() => setIntegrationStatus("monitorFeed", integration.monitorFeed === "connected" ? "disconnected" : "connected")}>
                      {integration.monitorFeed === "connected" ? "Simulate Disconnect" : "Restore Monitor"}
                    </Button>
                  </div>
                  <div className="rounded-md border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">EHR/history</div>
                        <div className="text-xs font-semibold text-slate-500">Simulated prior-record access</div>
                      </div>
                      <Badge tone={integration.ehr === "connected" ? "green" : "amber"}>{integration.ehr}</Badge>
                    </div>
                    <Button className="mt-3 w-full" variant="secondary" onClick={() => setIntegrationStatus("ehr", integration.ehr === "connected" ? "disconnected" : "connected")}>
                      {integration.ehr === "connected" ? "Simulate Disconnect" : "Restore EHR"}
                    </Button>
                  </div>
                  <Button className="w-full" onClick={restoreIntegrations}>Restore All Connections</Button>
                </div>
              </Panel>
              </div>

              <Panel className="overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-4">
                  <div className="font-semibold text-slate-950">Prototype Coverage</div>
                  <p className="mt-1 text-sm font-medium text-slate-500">Coverage of the safety-oriented workflow implemented in this prototype.</p>
                </div>
                <div className="grid grid-cols-2 gap-4 p-5">
                  {coverageGroups.map(([group, items]) => (
                    <div key={String(group)} className="rounded-md border border-slate-200 bg-white p-4">
                      <div className="section-label">{group}</div>
                      <div className="mt-3 grid gap-2">
                        {(items as string[]).map((item) => (
                          <div key={item} className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                            {item}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Panel>

              <Panel className="col-start-2 overflow-hidden">
                <div className="border-b border-slate-200 px-5 py-4">
                  <div className="font-semibold text-slate-950">Deployment Readiness</div>
                  <p className="mt-1 text-sm font-medium text-slate-500">Shadow Mode: prospective validation without influencing the live clinical queue.</p>
                </div>
                <div className="grid grid-cols-[260px_minmax(0,1fr)] gap-5 p-5">
                  <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
                    <div className="section-label">Mode</div>
                    <div className="mt-2 text-lg font-semibold text-slate-950">SHADOW MODE</div>
                    <p className="mt-2 text-sm font-medium leading-6 text-slate-600">TriageGuard evaluates cases in parallel. Clinician decisions remain authoritative. No automatic retraining occurs.</p>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-md border border-slate-200 p-3"><div className="section-label">Sample</div><div className="mt-2 text-xl font-semibold">{shadowValidation.sample}</div><div className="text-xs text-slate-500">current synthetic cases</div></div>
                    <div className="rounded-md border border-slate-200 p-3"><div className="section-label">Clinician Reviews</div><div className="mt-2 text-xl font-semibold">{shadowValidation.clinicianReviewed}</div><div className="text-xs text-slate-500">accepted/modified/overridden</div></div>
                    <div className="rounded-md border border-slate-200 p-3"><div className="section-label">Overrides</div><div className="mt-2 text-xl font-semibold">{shadowValidation.clinicianOverrides}</div><div className="text-xs text-slate-500">requires rationale</div></div>
                    <div className="rounded-md border border-slate-200 p-3"><div className="section-label">Safety Gate</div><div className="mt-2 text-xl font-semibold">{shadowValidation.safetyGateCases}</div><div className="text-xs text-slate-500">hard red-flag cases</div></div>
                    <div className="rounded-md border border-slate-200 p-3"><div className="section-label">Under-triage Review</div><div className="mt-2 text-xl font-semibold">{shadowValidation.underTriageReview}</div><div className="text-xs text-slate-500">safety-focused review</div></div>
                    <div className="rounded-md border border-slate-200 p-3"><div className="section-label">Over-triage Review</div><div className="mt-2 text-xl font-semibold">{shadowValidation.overTriageReview}</div><div className="text-xs text-slate-500">local calibration signal</div></div>
                  </div>
                </div>
                <div className="grid grid-cols-[260px_minmax(0,1fr)] gap-5 border-t border-slate-200 p-5">
                  <div>
                    <div className="section-label">Age Cohorts</div>
                    <div className="mt-3 space-y-2">
                      {shadowValidation.cohortSignals.map(([label, value]) => (
                        <div key={label} className="flex justify-between rounded-md border border-slate-200 px-3 py-2 text-sm font-semibold">
                          <span>{label}</span>
                          <span>{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
                    <div className="section-label text-amber-700">Review Signal</div>
                    <p className="mt-2 text-sm font-semibold leading-6 text-amber-900">{shadowValidation.reviewSignal}</p>
                    <p className="mt-2 text-xs font-medium text-amber-800">Future calibration would require governance review, versioning, validation data, approval, and prospective testing.</p>
                  </div>
                </div>
              </Panel>
            </div>
          )}
        </section>

        <footer className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-sm font-medium text-slate-600">
          TriageGuard AI is a conceptual clinical decision-support prototype built with synthetic patient data. It is not a validated medical device, does not provide diagnosis or treatment advice, and must not be used for real patient care. Clinical decisions remain the responsibility of qualified healthcare professionals.
        </footer>
      </div>
      </div>
      <PatientForm open={formOpen} onClose={() => setFormOpen(false)} onCreate={createPatient} nextId={nextId} />
    </main>
  );
}
