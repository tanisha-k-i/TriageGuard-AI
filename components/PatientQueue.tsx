import { AlertTriangle, Radio, Stethoscope } from "lucide-react";
import clsx from "clsx";
import type { Patient } from "@/types/patient";
import { getOperationalPriority } from "@/lib/queueEngine";
import type { IntegrationState } from "@/lib/safetyFeatures";
import { defaultIntegrationState, getDisplayedConfidence, getSafetyClock } from "@/lib/safetyFeatures";
import { Badge, PriorityBadge, priorityMeta } from "./ui";

function sexInitial(patient: Patient) {
  return patient.sex === "Female" ? "F" : patient.sex === "Male" ? "M" : "O";
}

export function PatientQueue({
  patients,
  selectedId,
  onSelect,
  integration = defaultIntegrationState
}: {
  patients: Patient[];
  selectedId: string;
  onSelect: (id: string) => void;
  integration?: IntegrationState;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-slate-950">Waiting Room Queue</h2>
          <p className="text-xs font-medium text-slate-500">Sorted by safety flags, acuity, deterioration, reassessment status, and wait time.</p>
        </div>
        <Badge tone="teal">Acuity sorted</Badge>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[1080px]">
          <div className="grid grid-cols-[56px_120px_70px_minmax(230px,1fr)_112px_86px_128px_112px_96px] gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            <div>Rank</div>
            <div>Patient</div>
            <div>Age</div>
            <div>Presentation</div>
            <div>Priority</div>
            <div>Wait</div>
            <div>Reassessment</div>
            <div>Confidence</div>
            <div>Trend</div>
          </div>
          <div className="max-h-[660px] overflow-auto">
            {patients.map((patient, index) => {
              const priority = getOperationalPriority(patient);
              const meta = priorityMeta(priority);
              const clock = getSafetyClock(patient, integration);
              const confidence = getDisplayedConfidence(patient, integration);
              return (
                <button
                  key={patient.id}
                  onClick={() => onSelect(patient.id)}
                  className={clsx(
                    "queue-row grid w-full grid-cols-[56px_120px_70px_minmax(230px,1fr)_112px_86px_128px_112px_96px] items-center gap-3 border-b border-l-4 border-b-slate-100 px-4 py-3 text-left text-sm hover:bg-slate-50",
                    priority === "RED" && "border-l-red-500",
                    priority === "YELLOW" && "border-l-amber-400",
                    priority === "GREEN" && "border-l-green-500",
                    selectedId === patient.id && "bg-teal-50/70",
                    patient.recentlyEscalated && "border-red-200 bg-red-50 shadow-lift"
                  )}
                >
                  <div className="font-semibold text-slate-700">#{index + 1}</div>
                  <div>
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <span className={clsx("h-2.5 w-2.5 rounded-full", meta.dot)} />
                      <span className="font-bold text-slate-950">{patient.id}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">{patient.arrivalMode}</div>
                  </div>
                  <div className="font-semibold text-slate-700">{patient.age}{sexInitial(patient)}</div>
                  <div>
                    <div className="font-semibold text-slate-800">{patient.chiefComplaint}</div>
                    <div className="mt-1 truncate text-xs text-slate-500">{patient.nurseObservations}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <PriorityBadge priority={priority} />
                    {patient.clinicianDecision !== "Pending" && patient.clinicianPriority && <span className="text-xs font-bold text-slate-500">clinician</span>}
                    {patient.recentlyEscalated && <span className="text-xs font-bold text-red-700">up</span>}
                  </div>
                  <div className="font-medium text-slate-700">
                    {patient.waitingMinutes}m
                  </div>
                  <div>
                    {clock.state === "overdue" ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        OVERDUE
                      </span>
                    ) : (
                      <span className={clsx("text-xs font-semibold", clock.state === "urgent" ? "text-red-700" : clock.state === "due-soon" ? "text-amber-700" : "text-slate-600")}>{clock.label}</span>
                    )}
                    {clock.manualRequired && <div className="mt-0.5 text-[11px] font-semibold text-amber-700">manual required</div>}
                  </div>
                  <div className="text-xs font-semibold text-slate-700">
                    {confidence.confidenceLabel} · {confidence.confidence}%
                    {confidence.changed && <div className="text-[11px] text-amber-700">adjusted</div>}
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      {patient.monitoringMode === "Connected" ? <Radio className="h-4 w-4 text-teal-600" /> : <Stethoscope className="h-4 w-4 text-blue-600" />}
                    {patient.trend}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
