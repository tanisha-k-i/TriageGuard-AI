import { ShieldCheck } from "lucide-react";
import { Panel } from "./ui";

const principles = [
  "Known emergencies do not wait for scoring.",
  "Clinical red flags override model predictions.",
  "The system recommends; clinicians decide.",
  "Uncertainty triggers review rather than reassurance.",
  "The system may escalate urgency; downgrade requires clinician confirmation.",
  "Future clinical use would require role-based access, minimum necessary data use, and stronger audit controls.",
  "If TriageGuard becomes unavailable, normal manual triage continues."
];

export function SafetyEnvelope() {
  return (
    <Panel className="p-5">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-teal-600" />
        <h2 className="font-black text-slate-950">TriageGuard Safety Envelope</h2>
      </div>
      <div className="mt-4 grid gap-3">
        {principles.map((principle, index) => (
          <div key={principle} className="flex gap-3 rounded-md border border-slate-100 bg-slate-50 p-3">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-sm font-black text-teal-700">{index + 1}</div>
            <div className="text-sm font-semibold text-slate-700">{principle}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
