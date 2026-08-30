import { FileClock } from "lucide-react";
import type { AuditEvent } from "@/types/patient";
import { Panel } from "./ui";

export function AuditLog({ events }: { events: AuditEvent[] }) {
  return (
    <Panel className="overflow-hidden">
      <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
        <FileClock className="h-5 w-5 text-blue-600" />
        <h2 className="text-base font-semibold text-slate-950">Audit Event Stream</h2>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[900px]">
          <div className="grid grid-cols-[96px_170px_110px_minmax(220px,1fr)_minmax(260px,1.1fr)_170px] gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <div>Time</div>
            <div>Action</div>
            <div>Patient</div>
            <div>System</div>
            <div>Reason / Rationale</div>
            <div>Clinician</div>
          </div>
          <div className="max-h-[720px] overflow-auto">
            {events.map((event) => (
              <div key={event.id} className="grid grid-cols-[96px_170px_110px_minmax(220px,1fr)_minmax(260px,1.1fr)_170px] gap-3 border-b border-slate-100 px-4 py-3 text-sm">
                <div className="font-mono text-xs font-semibold text-slate-600">{event.time}</div>
                <div className="font-semibold text-slate-900">{event.action}</div>
                <div className="font-semibold text-slate-700">{event.patientId}</div>
                <div className="text-slate-700">
                  <div>{event.recommendation}</div>
                  {event.systemRecommendation && <div className="mt-1 text-xs font-bold text-slate-500">System: {event.systemRecommendation}</div>}
                </div>
                <div className="text-xs leading-5 text-slate-500">
                  {event.reasons.join(" | ")}
                  {event.overrideReason && <div className="mt-1 font-semibold text-slate-700">Rationale: {event.overrideReason}</div>}
                </div>
                <div className="font-semibold text-slate-700">
                  <div>{event.clinicianResponse}</div>
                  {event.clinicianPriority && <div className="mt-1 text-xs text-slate-500">Final priority: {event.clinicianPriority}</div>}
                  {event.clinicianRole && <div className="mt-1 text-xs text-slate-500">Actor: {event.clinicianRole}</div>}
                </div>
              </div>
            ))}
            {!events.length && (
              <div className="px-4 py-8 text-sm font-semibold text-slate-500">No audit events recorded.</div>
            )}
            </div>
        </div>
      </div>
    </Panel>
  );
}
