"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardList, Gauge, HeartPulse, Info, Plus, RefreshCw, Route, ShieldCheck, Siren, Sparkles } from "lucide-react";
import clsx from "clsx";
import type { NewPatientInput } from "@/lib/mockPatients";
import type { AuditEvent, Patient, Priority } from "@/types/patient";
import { getMockPatients, buildNewPatient, initialAuditEvents } from "@/lib/mockPatients";
import { calculateDemoRisk, finalPriority } from "@/lib/riskEngine";
import { runSafetyGate } from "@/lib/safetyRules";
import { sortPatientsByQueue } from "@/lib/queueEngine";
import { getReassessmentInterval, timestamp } from "@/lib/reassessment";
import { AuditLog } from "@/components/AuditLog";
import { PatientDetail } from "@/components/PatientDetail";
import { PatientForm } from "@/components/PatientForm";
import { PatientQueue } from "@/components/PatientQueue";
import { SafetyEnvelope } from "@/components/SafetyEnvelope";
import { Badge, Button, Panel, StatCard } from "@/components/ui";

const demoSteps = [
  "Show the crowded risk-sorted queue",
  "Select Patient P-1028, currently Yellow",
  "Run the 5-minute recheck",
  "Show automatic red alert and queue jump",
  "Explain Safety Gate and reasons",
  "Nurse accepts escalation",
  "Show the audit log entry",
  "Optional: add a new patient form"
];

function priorityCounts(patients: Patient[]) {
  return patients.reduce(
    (acc, patient) => {
      const priority = finalPriority(patient);
      if (priority === "RED") acc.red += 1;
      else if (priority === "YELLOW" || priority === "UNCERTAIN") acc.yellow += 1;
      else acc.green += 1;
      if (patient.reassessmentOverdue) acc.overdue += 1;
      return acc;
    },
    { red: 0, yellow: 0, green: 0, overdue: 0 }
  );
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

function reassessPatient(patient: Patient): { patient: Patient; escalated: boolean; becameOverdue: boolean } {
  const wasRed = finalPriority(patient) === "RED";
  const shouldDemoDeteriorate = patient.id === "P-1028" && !wasRed;
  const nextTimer = patient.monitoringMode === "Connected" ? getReassessmentInterval(patient) : Math.max(0, patient.nextReassessmentMinutes - 5);
  const becameOverdue = patient.monitoringMode === "Scheduled" && !patient.reassessmentOverdue && patient.nextReassessmentMinutes <= 5;

  const patch: Partial<Patient> = {
    waitingMinutes: patient.waitingMinutes + 5,
    arrivalMinutesAgo: patient.arrivalMinutesAgo + 5,
    nextReassessmentMinutes: nextTimer,
    reassessmentOverdue: patient.monitoringMode === "Scheduled" ? patient.reassessmentOverdue || patient.nextReassessmentMinutes <= 5 : false,
    recentlyEscalated: false
  };

  if (shouldDemoDeteriorate) {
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
  const [demoMode, setDemoMode] = useState(false);
  const [demoStep, setDemoStep] = useState(0);
  const [lastRecheck, setLastRecheck] = useState("Awaiting first cycle");
  const sortedPatients = useMemo(() => sortPatientsByQueue(patients), [patients]);
  const selectedPatient = patients.find((patient) => patient.id === selectedId) ?? sortedPatients[0];
  const counts = priorityCounts(patients);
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
        action: "TriageGuard escalated patient",
        recommendation: "Yellow -> Red",
        reasons: ["Oxygen saturation decreased", "Respiratory rate increased", "Heart rate rising"],
        clinicianResponse: "Awaiting nurse confirmation"
      },
      ...events
    ]);
    setDemoStep((step) => Math.min(step + 1, demoSteps.length - 1));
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
      setDemoStep(3);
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

  function handleDecision(decision: "Accepted" | "Modified" | "Overridden", reason?: string) {
    const id = selectedPatient.id;
    updatePatient(id, (patient) => ({
      ...patient,
      clinicianDecision: decision,
      overrideReason: reason,
      status: decision === "Accepted" ? "Routed" : "In review",
      timelineEvents: [
        ...patient.timelineEvents,
        {
          time: timestamp(),
          title: decision === "Accepted" ? "Clinical escalation confirmed" : `Recommendation ${decision.toLowerCase()}`,
          detail: "Decision recorded in audit log",
          priority: finalPriority(patient)
        }
      ]
    }));
    setAuditEvents((events) => [
      {
        id: auditId(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        patientId: id,
        action: decision === "Accepted" ? "Priority confirmed" : `Clinician ${decision.toLowerCase()} recommendation`,
        recommendation: `${finalPriority(selectedPatient)} - ${selectedPatient.aiRecommendation.suggestedRoute}`,
        reasons: selectedPatient.aiRecommendation.reasons,
        clinicianResponse: `${decision} by Nurse Demo`,
        overrideReason: reason
      },
      ...events
    ]);
    setDemoStep((step) => Math.min(step + 1, demoSteps.length - 1));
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
          title: patient.safetyResult.priority === "RED" ? "Clinical Safety Gate triggered" : "AI risk analysis completed",
          detail: patient.aiRecommendation.suggestedRoute,
          priority: initialPriority
        }
      ]
    };
    setPatients((current) => [withPriority, ...current]);
    setSelectedId(patient.id);
    setAuditEvents((events) => [
      {
        id: auditId(),
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }),
        patientId: patient.id,
        action: patient.safetyResult.priority === "RED" ? "Clinical Safety Gate escalated priority" : "Simulated AI risk assessment completed",
        recommendation: `${initialPriority} - ${patient.aiRecommendation.suggestedRoute}`,
        reasons: [...patient.safetyResult.flags, ...patient.aiRecommendation.reasons],
        clinicianResponse: "Pending clinician decision"
      },
      ...events
    ]);
  }

  function startDemo() {
    setDemoMode(true);
    setSelectedId("P-1028");
    setDemoStep(1);
  }

  useEffect(() => {
    const interval = window.setInterval(() => runFiveMinuteRecheck("auto"), 300_000);
    return () => window.clearInterval(interval);
  }, [runFiveMinuteRecheck]);

  return (
    <main className="min-h-screen px-5 py-4">
      <div className="mx-auto max-w-[1680px]">
        <header className="mb-5 rounded-lg border border-slate-200 bg-white px-6 py-5 shadow-command">
          <div className="flex items-start justify-between gap-5">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-600 text-white">
                  <HeartPulse className="h-7 w-7" />
                </div>
                <div>
                  <h1 className="text-3xl font-black tracking-tight text-slate-950">TriageGuard AI</h1>
                  <p className="text-sm font-semibold text-slate-500">Continuous, Safety-Aware Emergency Prioritization</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Badge tone="blue">
                  <Info className="h-3.5 w-3.5" />
                  Clinical Decision Support Demo - Synthetic Data Only
                </Badge>
                <Badge tone="teal">Triage is a snapshot. Risk is continuous.</Badge>
                <Badge tone="slate">AI recommends. Clinicians decide.</Badge>
                <Badge tone="blue">5-min recheck: {lastRecheck}</Badge>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => runFiveMinuteRecheck("manual")}>
                <RefreshCw className="h-4 w-4" />
                Run 5-min recheck
              </Button>
              <Button variant="secondary" onClick={startDemo}>
                <Sparkles className="h-4 w-4" />
                Demo Mode
              </Button>
              <Button onClick={() => setFormOpen(true)}>
                <Plus className="h-4 w-4" />
                New Patient
              </Button>
            </div>
          </div>
        </header>

        <section className="mb-4 grid grid-cols-5 gap-3">
          <StatCard label="Patients Waiting" value={patients.length} />
          <StatCard label="Critical / Red" value={counts.red} tone="red" />
          <StatCard label="Urgent / Yellow" value={counts.yellow} tone="amber" />
          <StatCard label="Stable / Green" value={counts.green} tone="green" />
          <StatCard label="Reassessment Overdue" value={counts.overdue} tone="blue" />
        </section>

        {selectedPatient.recentlyEscalated && (
          <section className="slide-in mb-5 rounded-lg border border-red-200 bg-red-50 p-5 shadow-lift">
            <div className="flex items-center gap-4">
              <div className="rounded-full bg-red-600 p-3 text-white">
                <Siren className="h-7 w-7" />
              </div>
              <div>
                <div className="text-sm font-black uppercase tracking-wide text-red-700">Deterioration detected</div>
                <div className="text-2xl font-black text-red-900">{selectedPatient.id} escalated to RED and moved up the queue</div>
                <p className="mt-1 text-sm font-semibold text-red-700">Previous: YELLOW | Current: RED | Nurse station alerted.</p>
              </div>
            </div>
          </section>
        )}

        <section className="space-y-5">
          <PatientQueue patients={sortedPatients} selectedId={selectedPatient.id} onSelect={setSelectedId} />

          <div className="grid grid-cols-3 gap-4">
            <Panel className="p-5">
              <div className="flex items-center gap-2 font-black text-slate-950">
                <Route className="h-5 w-5 text-teal-600" />
                Hospital Command View
              </div>
              <div className="mt-4 grid gap-2 text-sm font-semibold text-slate-700">
                <div className="flex justify-between rounded-md bg-red-50 p-3 text-red-800"><span>Resuscitation</span><span>{counts.red} patients</span></div>
                <div className="flex justify-between rounded-md bg-amber-50 p-3 text-amber-800"><span>Urgent Care</span><span>{counts.yellow} patients</span></div>
                <div className="flex justify-between rounded-md bg-green-50 p-3 text-green-800"><span>Standard ED</span><span>{counts.green} patients</span></div>
              </div>
            </Panel>
            <Panel className="p-5">
              <div className="flex items-center gap-2 font-black text-slate-950">
                <ShieldCheck className="h-5 w-5 text-teal-600" />
                Safety First
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-600">Clinical red flags always override model output. AI can escalate urgency, but downgrade requires clinician confirmation.</p>
            </Panel>
            <Panel className="p-5">
              <div className="flex items-center gap-2 font-black text-slate-950">
                <Gauge className="h-5 w-5 text-blue-600" />
                Demo Message
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-600">No high-risk patient should disappear inside the waiting room.</p>
            </Panel>
          </div>

          <div className="grid grid-cols-[minmax(0,1.45fr)_minmax(360px,0.55fr)] gap-5">
            <div className="space-y-5">
              <PatientDetail patient={selectedPatient} onDeteriorate={simulateDeterioration} onDecision={handleDecision} />
            </div>

            <aside className="space-y-5">
            {demoMode && (
              <Panel className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-black text-slate-950">
                    <ClipboardList className="h-5 w-5 text-teal-600" />
                    Demo Mode
                  </div>
                  <Button variant="ghost" onClick={() => setDemoMode(false)}>Close</Button>
                </div>
                <div className="mt-4 space-y-2">
                  {demoSteps.map((step, index) => (
                    <button
                      key={step}
                      onClick={() => setDemoStep(index)}
                      className={clsx("flex w-full items-center gap-3 rounded-md p-2 text-left text-sm font-semibold", index === demoStep ? "bg-teal-50 text-teal-800" : "text-slate-500 hover:bg-slate-50")}
                    >
                      <span className={clsx("flex h-6 w-6 items-center justify-center rounded-full text-xs", index <= demoStep ? "bg-teal-600 text-white" : "bg-slate-100")}>{index + 1}</span>
                      {step}
                    </button>
                  ))}
                </div>
              </Panel>
            )}
            <SafetyEnvelope />
            <AuditLog events={auditEvents} />
            </aside>
          </div>
        </section>

        <footer className="mt-6 rounded-lg border border-slate-200 bg-white p-4 text-sm font-medium text-slate-600">
          TriageGuard AI is a conceptual clinical decision-support prototype created for demonstration purposes using synthetic patient data. It is not a validated medical device, does not provide diagnosis or treatment advice, and must not be used for real patient care. Clinical decisions remain the responsibility of qualified healthcare professionals.
        </footer>
      </div>
      <PatientForm open={formOpen} onClose={() => setFormOpen(false)} onCreate={createPatient} nextId={nextId} />
    </main>
  );
}
