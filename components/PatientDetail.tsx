"use client";

import { AlertTriangle, CheckCircle2, ClipboardCheck, LockKeyhole, Radio, RotateCcw, ShieldAlert, Stethoscope } from "lucide-react";
import clsx from "clsx";
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Patient } from "@/types/patient";
import { finalPriority } from "@/lib/riskEngine";
import { Badge, Button, Panel, PriorityBadge } from "./ui";

export function PatientDetail({
  patient,
  onDeteriorate,
  onDecision
}: {
  patient: Patient;
  onDeteriorate: () => void;
  onDecision: (decision: "Accepted" | "Modified" | "Overridden", reason?: string) => void;
}) {
  const priority = finalPriority(patient);
  const ai = patient.aiRecommendation;
  const safety = patient.safetyResult;

  return (
    <Panel className="overflow-hidden">
      <div className="border-b border-slate-200 bg-white px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-black text-slate-950">{patient.id}</h2>
              <PriorityBadge priority={priority} />
              {patient.monitoringMode === "Connected" ? <Badge tone="teal">LIVE MONITORING</Badge> : <Badge tone="blue">SCHEDULED REASSESSMENT</Badge>}
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {patient.age} | {patient.sex} | {patient.chiefComplaint} | Waiting {patient.waitingMinutes}m
            </p>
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
              No deterministic hard red flag detected. Demo AI analysis can continue.
            </div>
          )}
          <p className="mt-2 text-xs text-slate-500">Demo clinical safety rules inspired by established emergency-triage principles. Not for clinical use.</p>
        </section>

        <section className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="font-black text-slate-900">Explainable Recommendation</h3>
            <div className="mt-3 flex items-center gap-3">
              <PriorityBadge priority={ai.priority === "UNCERTAIN" ? "YELLOW" : ai.priority} />
              <div className="text-sm font-semibold text-slate-600">Demo confidence score: {ai.confidence}% ({ai.confidenceLabel})</div>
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
          </div>

          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="font-black text-slate-900">Latest Vitals</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {[
                ["SpO2", patient.vitals.spo2 === undefined ? "--" : `${patient.vitals.spo2}%`],
                ["Heart rate", patient.vitals.heartRate ?? "--"],
                ["Resp. rate", patient.vitals.respiratoryRate ?? "--"],
                ["Blood pressure", `${patient.vitals.systolicBp ?? "--"}/${patient.vitals.diastolicBp ?? "--"}`],
                ["Temperature", patient.vitals.temperature === undefined ? "--" : `${patient.vitals.temperature.toFixed(1)}C`],
                ["GCS", patient.vitals.gcs ?? "--"]
              ].map(([label, value]) => (
                <div key={label} className={clsx("rounded-md border border-slate-100 bg-slate-50 p-3", patient.recentlyEscalated && ["SpO2", "Heart rate", "Resp. rate"].includes(String(label)) && "vital-change")}>
                  <div className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</div>
                  <div className="mt-1 text-xl font-black text-slate-900">{value}</div>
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

        <section className="grid grid-cols-[1.1fr_0.9fr] gap-4">
          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="font-black text-slate-900">Risk Trend</h3>
            <div className="mt-3 h-44">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={patient.riskTrend}>
                  <XAxis dataKey="time" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis domain={[0, 100]} tickLine={false} axisLine={false} fontSize={12} />
                  <Tooltip />
                  <Line type="monotone" dataKey="risk" stroke="#0e9f9a" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 p-4">
            <h3 className="font-black text-slate-900">Reassessment Timeline</h3>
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

        <section className="rounded-lg border border-slate-200 bg-slate-50 p-4">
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

        <section className="rounded-lg border border-slate-200 p-4">
          <h3 className="font-black text-slate-900">Monitoring Mode</h3>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className={clsx("rounded-md border p-3", patient.monitoringMode === "Connected" ? "border-teal-200 bg-teal-50" : "border-slate-200")}>
              <Radio className="h-5 w-5 text-teal-600" />
              <div className="mt-2 font-bold">Connected</div>
              <p className="text-sm text-slate-600">Simulated live vitals automatically trigger reassessment.</p>
            </div>
            <div className={clsx("rounded-md border p-3", patient.monitoringMode === "Scheduled" ? "border-blue-200 bg-blue-50" : "border-slate-200")}>
              <Stethoscope className="h-5 w-5 text-blue-600" />
              <div className="mt-2 font-bold">Unconnected</div>
              <p className="text-sm text-slate-600">Scheduled reassessment timer prevents the waiting room from going quiet.</p>
            </div>
          </div>
        </section>
      </div>
    </Panel>
  );
}
