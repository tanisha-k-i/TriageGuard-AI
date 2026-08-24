"use client";

import { AlertTriangle, CheckCircle2, ClipboardCheck, LockKeyhole, RotateCcw, ShieldAlert } from "lucide-react";
import clsx from "clsx";
import { useState } from "react";
import type { Patient } from "@/types/patient";
import { finalPriority } from "@/lib/riskEngine";
import type { IntegrationState } from "@/lib/safetyFeatures";
import { defaultIntegrationState, getDisplayedConfidence, getLowerPriorityConstraints, getSafetyClock, isEhrAffected, isMonitorAffected } from "@/lib/safetyFeatures";
import { Badge, Button, Panel, PriorityBadge } from "./ui";

function ageBand(patient: Patient) {
  if (patient.age < 12) return "Pediatric thresholds";
  if (patient.age >= 70) return "Geriatric thresholds";
  return "Adult thresholds";
}

function vitalTrendRows(patient: Patient) {
  const previous = patient.previousVitals;
  return [
    ["SpO2", previous?.spo2 === undefined ? "--" : `${previous.spo2}%`, patient.vitals.spo2 === undefined ? "--" : `${patient.vitals.spo2}%`, previous?.spo2 !== undefined && patient.vitals.spo2 !== undefined && patient.vitals.spo2 < previous.spo2 ? "down" : ""],
    ["Heart rate", previous?.heartRate ?? "--", patient.vitals.heartRate ?? "--", previous?.heartRate !== undefined && patient.vitals.heartRate !== undefined && patient.vitals.heartRate > previous.heartRate ? "up" : ""],
    ["Resp. rate", previous?.respiratoryRate ?? "--", patient.vitals.respiratoryRate ?? "--", previous?.respiratoryRate !== undefined && patient.vitals.respiratoryRate !== undefined && patient.vitals.respiratoryRate > previous.respiratoryRate ? "up" : ""]
  ];
}

export function PatientDetail({
  patient,
  onDeteriorate,
  onDecision,
  integration = defaultIntegrationState
}: {
  patient: Patient;
  onDeteriorate: () => void;
  onDecision: (decision: "Accepted" | "Modified" | "Overridden", reason?: string) => void;
  integration?: IntegrationState;
}) {
  const priority = finalPriority(patient);
  const ai = patient.aiRecommendation;
  const safety = patient.safetyResult;
  const [showLowerPriority, setShowLowerPriority] = useState(false);
  const clock = getSafetyClock(patient, integration);
  const displayedConfidence = getDisplayedConfidence(patient, integration);
  const lowerPriority = getLowerPriorityConstraints(patient, integration);
  const monitorAffected = isMonitorAffected(patient, integration);
  const ehrAffected = isEhrAffected(integration);

  return (
    <Panel className="overflow-hidden">
      <div className="border-b border-slate-200 bg-white px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold text-slate-950">{patient.id} · {patient.age}{patient.sex === "Female" ? "F" : patient.sex === "Male" ? "M" : "O"}</h2>
              <PriorityBadge priority={priority} />
              {monitorAffected ? <Badge tone="amber">MONITOR UNAVAILABLE</Badge> : patient.monitoringMode === "Connected" ? <Badge tone="teal">LIVE MONITORING</Badge> : <Badge tone="blue">SCHEDULED REASSESSMENT</Badge>}
            </div>
            <p className="mt-1 text-sm font-medium text-slate-500">
              {patient.chiefComplaint} · Waiting {patient.waitingMinutes}m · {clock.label} · Confidence {displayedConfidence.confidenceLabel} {displayedConfidence.confidence}%
            </p>
            {(monitorAffected || ehrAffected) && <p className="mt-1 text-xs font-semibold text-amber-700">Degraded mode: stale or unavailable data cannot be treated as clinical improvement.</p>}
          </div>
          <Button variant="danger" onClick={onDeteriorate}>
            <RotateCcw className="h-4 w-4" />
            Simulate deterioration
          </Button>
        </div>
      </div>

      {patient.recentlyEscalated && (
        <div className="slide-in border-b border-red-200 bg-red-50 px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-red-600 p-2 text-white">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-black uppercase tracking-wide text-red-700">Deterioration detected</div>
              <div className="mt-1 text-xl font-black text-red-800">Patient moved toward immediate attention</div>
              <p className="mt-1 text-sm text-red-700">Oxygen saturation decreased, respiratory rate increased, and nurse station alert was recorded.</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 p-5">
        <section>
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-600" />
            <h3 className="font-black text-slate-900">Clinical Safety Gate</h3>
          </div>
          {safety.priority === "RED" ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4">
              <div className="text-sm font-black uppercase tracking-wide text-red-700">Critical red flag detected</div>
              <div className="mt-1 text-lg font-black text-red-900">{safety.message}</div>
              <ul className="mt-3 space-y-1 text-sm font-medium text-red-800">
                {safety.flags.map((flag) => (
                  <li key={flag}>- {flag}</li>
                ))}
              </ul>
              <div className="mt-3 flex items-center gap-2 text-sm font-bold text-red-800">
                <LockKeyhole className="h-4 w-4" />
                AI analysis continues in parallel but cannot delay or downgrade this escalation.
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-800">
              No deterministic hard red flag detected. AI risk analysis can continue.
            </div>
          )}
          <p className="mt-2 text-xs text-slate-500">Prototype clinical safety rules inspired by established emergency-triage principles. Not for clinical use.</p>
        </section>

        <section className="grid grid-cols-2 gap-4">
          <div className="rounded-md border border-slate-200 p-4">
            <div className="section-label">Recommendation</div>
            <div className="mt-3 flex items-center gap-3">
              <PriorityBadge priority={ai.priority === "UNCERTAIN" ? "YELLOW" : ai.priority} />
              <div className="text-sm font-semibold text-slate-600">Confidence: {displayedConfidence.confidence}% ({displayedConfidence.confidenceLabel})</div>
            </div>
            {displayedConfidence.changed && <p className="mt-2 text-xs font-semibold text-amber-700">Adjusted from {ai.confidence}% because {displayedConfidence.reasons.join(" and ")}.</p>}
            <div className="mt-3">
              <Badge tone={patient.age < 12 ? "blue" : patient.age >= 70 ? "amber" : "slate"}>{ageBand(patient)}</Badge>
            </div>
            {ai.uncertaintyNote && <p className="mt-3 rounded-md bg-blue-50 p-3 text-sm font-semibold text-blue-800">{ai.uncertaintyNote}</p>}
            <div className="mt-4 text-sm font-bold text-slate-700">Why TriageGuard flagged this patient:</div>
            <ul className="mt-2 space-y-1 text-sm text-slate-700">
              {ai.reasons.map((reason) => (
                <li key={reason}>- {reason}</li>
              ))}
            </ul>
            <div className="mt-4 text-sm font-bold text-slate-700">Suggested route:</div>
            <p className="text-sm text-slate-700">{ai.suggestedRoute}</p>
            <button
              className="mt-4 text-sm font-bold text-teal-700 hover:text-teal-900"
              onClick={() => setShowLowerPriority((current) => !current)}
            >
              Why can&apos;t this be lower?
            </button>
            {showLowerPriority && (
              <div className="mt-3 rounded-md border border-slate-200 bg-slate-50 p-3">
                <div className="text-sm font-bold text-slate-900">{lowerPriority.title}</div>
                <div className="mt-1 text-xs font-semibold text-slate-600">Minimum automated recommendation: {lowerPriority.minimumAutomatedPriority}</div>
                <ul className="mt-3 space-y-1 text-sm font-medium text-slate-700">
                  {lowerPriority.reasons.map((reason) => <li key={reason}>- {reason}</li>)}
                </ul>
                <p className="mt-3 text-xs font-semibold text-slate-500">{lowerPriority.clinicianAuthority}</p>
              </div>
            )}
          </div>

          <div className="rounded-md border border-slate-200 p-4">
            <div className="section-label">Current Vitals</div>
            <div className="mt-3 overflow-hidden rounded-md border border-slate-200">
              {[
                ["SpO2", patient.vitals.spo2 === undefined ? "--" : `${patient.vitals.spo2}%`],
                ["Heart rate", patient.vitals.heartRate ?? "--"],
                ["Resp. rate", patient.vitals.respiratoryRate ?? "--"],
                ["Blood pressure", `${patient.vitals.systolicBp ?? "--"}/${patient.vitals.diastolicBp ?? "--"}`],
                ["Temperature", patient.vitals.temperature === undefined ? "--" : `${patient.vitals.temperature.toFixed(1)}C`],
                ["GCS", patient.vitals.gcs ?? "--"]
              ].map(([label, value]) => (
                <div key={label} className={clsx("grid grid-cols-[150px_1fr_60px] border-b border-slate-100 px-3 py-2.5 text-sm last:border-b-0", patient.recentlyEscalated && ["SpO2", "Heart rate", "Resp. rate"].includes(String(label)) && "vital-change")}>
                  <div className="font-semibold text-slate-600">{label}</div>
                  <div className="font-mono font-bold text-slate-950">{value}</div>
                  <div className="text-right text-xs font-bold text-slate-400">{patient.recentlyEscalated && ["SpO2", "Heart rate", "Resp. rate"].includes(String(label)) ? "worse" : ""}</div>
                </div>
              ))}
            </div>
            <div className="mt-4">
              <div className="text-sm font-bold text-slate-700">Missing critical information</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {ai.missingData.length ? ai.missingData.map((item) => <Badge key={item} tone="amber">{item}</Badge>) : <Badge tone="green">No required fields missing</Badge>}
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-[1fr_0.9fr] gap-4">
          <div className="rounded-md border border-slate-200 p-4">
            <div className="section-label">Vital Trends</div>
            <div className="mt-3 overflow-hidden rounded-md border border-slate-200">
              <div className="grid grid-cols-[150px_1fr_1fr_70px] border-b border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <div>Signal</div>
                <div>Previous</div>
                <div>Now</div>
                <div>Change</div>
              </div>
              {vitalTrendRows(patient).map(([label, previous, current, change]) => (
                <div key={label} className="grid grid-cols-[150px_1fr_1fr_70px] border-b border-slate-100 px-3 py-2.5 text-sm last:border-b-0">
                  <div className="font-semibold text-slate-600">{label}</div>
                  <div className="font-mono font-semibold text-slate-700">{previous}</div>
                  <div className="font-mono font-bold text-slate-950">{current}</div>
                  <div className={clsx("text-xs font-bold", change ? "text-red-700" : "text-slate-400")}>{change === "up" ? "up" : change === "down" ? "down" : "-"}</div>
                </div>
              ))}
            </div>
            {!patient.previousVitals && <p className="mt-2 text-xs font-medium text-slate-500">Previous recorded vitals are unavailable for this patient.</p>}
            <div className="mt-3 text-xs font-semibold text-slate-500">Model risk score remains available in the recommendation record: {ai.confidence}% confidence.</div>
          </div>
          <div className="rounded-md border border-slate-200 p-4">
            <div className="section-label">Reassessment Timeline</div>
            <div className="mt-3 space-y-3">
              {patient.timelineEvents.map((event, index) => (
                <div key={`${event.time}-${event.title}-${index}`} className="flex gap-3">
                  <div className="w-12 text-xs font-bold text-slate-500">{event.time}</div>
                  <div className="border-l border-slate-200 pl-3">
                    <div className="text-sm font-bold text-slate-800">{event.title}</div>
                    <div className="text-xs text-slate-500">{event.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-md border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 font-black text-slate-900">
                <ClipboardCheck className="h-5 w-5 text-teal-600" />
                Clinician Decision
              </div>
              <p className="mt-1 text-sm text-slate-600">AI recommends. Clinicians decide. Downgrade requires explicit confirmation.</p>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => onDecision("Accepted")}>
                <CheckCircle2 className="h-4 w-4" />
                Accept
              </Button>
              <Button variant="secondary" onClick={() => onDecision("Modified", "Clinical judgment")}>
                Modify Priority
              </Button>
              <Button variant="secondary" onClick={() => onDecision("Overridden", "Known patient history")}>
                Override
              </Button>
            </div>
          </div>
        </section>

      </div>
    </Panel>
  );
}
