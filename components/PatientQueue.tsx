import { Activity, AlertTriangle, Clock, Radio, Stethoscope } from "lucide-react";
import clsx from "clsx";
import type { Patient } from "@/types/patient";
import { finalPriority } from "@/lib/riskEngine";
import { formatMinutes } from "@/lib/reassessment";
import { Badge, PriorityBadge, priorityMeta } from "./ui";

function vitalItems(patient: Patient) {
  const v = patient.vitals;
  return [
    ["SpO2", v.spo2 === undefined ? "--" : `${v.spo2}%`],
    ["HR", v.heartRate ?? "--"],
    ["RR", v.respiratoryRate ?? "--"],
    ["BP", `${v.systolicBp ?? "--"}/${v.diastolicBp ?? "--"}`]
  ];
}

export function PatientQueue({
  patients,
  selectedId,
  onSelect
}: {
  patients: Patient[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-command">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">Dynamic Patient Queue</h2>
          <p className="text-sm font-medium text-slate-500">Queue follows risk, not simply arrival time.</p>
        </div>
        <Badge tone="teal">
          <Activity className="h-3.5 w-3.5" />
          Risk sorted
        </Badge>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[1220px]">
          <div className="grid grid-cols-[56px_160px_minmax(190px,1fr)_minmax(260px,1.15fr)_86px_150px] gap-4 border-b border-slate-200 bg-slate-50 px-5 py-3 text-xs font-bold uppercase tracking-wide text-slate-500">
            <div>Rank</div>
            <div>Patient</div>
            <div>Complaint</div>
            <div>Key vitals</div>
            <div>Waiting</div>
            <div>Risk & status</div>
          </div>
          <div className="max-h-[660px] overflow-auto">
            {patients.map((patient, index) => {
              const priority = finalPriority(patient);
              const meta = priorityMeta(priority);
              return (
                <button
                  key={patient.id}
                  onClick={() => onSelect(patient.id)}
                  className={clsx(
                    "queue-row grid w-full grid-cols-[56px_160px_minmax(190px,1fr)_minmax(260px,1.15fr)_86px_150px] gap-4 border-b border-slate-100 px-5 py-4 text-left hover:bg-slate-50",
                    selectedId === patient.id && "bg-teal-50/70",
                    patient.recentlyEscalated && "border-red-200 bg-red-50 shadow-lift"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-black text-slate-800">#{index + 1}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 whitespace-nowrap">
                      <span className={clsx("h-2.5 w-2.5 rounded-full", meta.dot)} />
                      <span className="font-bold text-slate-950">{patient.id}</span>
                      {patient.recentlyEscalated && <Badge tone="red">Moved up</Badge>}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {patient.age} | {patient.sex} | {patient.arrivalMode}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">{patient.chiefComplaint}</div>
                    <div className="mt-1 truncate text-xs text-slate-500">{patient.nurseObservations}</div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {vitalItems(patient).map(([label, value]) => (
                      <span key={label} className="whitespace-nowrap rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] font-bold text-slate-700">
                        <span className="text-slate-400">{label}</span> {value}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-slate-700">
                    <Clock className="h-4 w-4 text-slate-400" />
                    {patient.waitingMinutes}m
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <PriorityBadge priority={priority} />
                    <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
                      {patient.monitoringMode === "Connected" ? <Radio className="h-4 w-4 text-teal-600" /> : <Stethoscope className="h-4 w-4 text-blue-600" />}
                      {patient.status}
                    </span>
                    {patient.reassessmentOverdue ? (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Reassess overdue
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">Next: {formatMinutes(patient.nextReassessmentMinutes)}</span>
                    )}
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
