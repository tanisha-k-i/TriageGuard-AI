import { FileClock } from "lucide-react";
import type { AuditEvent } from "@/types/patient";
import { Panel } from "./ui";

export function AuditLog({ events }: { events: AuditEvent[] }) {
  return (
    <Panel className="p-5">
      <div className="flex items-center gap-2">
        <FileClock className="h-5 w-5 text-blue-600" />
        <h2 className="font-black text-slate-950">Audit Log</h2>
      </div>
      <div className="mt-4 space-y-3">
        {events.map((event) => (
          <div key={event.id} className="rounded-md border border-slate-100 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-slate-900">{event.action}</div>
              <div className="text-xs font-semibold text-slate-500">{event.time}</div>
            </div>
            <div className="mt-1 text-sm text-slate-600">
              {event.patientId} | {event.recommendation}
            </div>
            <div className="mt-2 text-xs text-slate-500">{event.reasons.join(" | ")}</div>
            <div className="mt-2 text-sm font-semibold text-slate-700">{event.clinicianResponse}</div>
            {event.overrideReason && <div className="mt-1 text-xs text-slate-500">Override reason: {event.overrideReason}</div>}
          </div>
        ))}
      </div>
    </Panel>
  );
}
