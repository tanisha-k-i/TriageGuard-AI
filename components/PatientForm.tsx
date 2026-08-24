"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import type { NewPatientInput } from "@/lib/mockPatients";
import type { Complaint, Patient, Sex, Vitals } from "@/types/patient";
import { Button } from "./ui";

const complaints: Complaint[] = ["Chest pain", "Breathlessness", "Fever", "Abdominal pain", "Head injury", "Weakness", "Vomiting", "Dizziness", "Allergic reaction", "Minor injury"];
const sexes: Sex[] = ["Female", "Male", "Other"];

function numberOrUndefined(value: string): number | undefined {
  if (value.trim() === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function PatientForm({ open, onClose, onCreate, nextId }: { open: boolean; onClose: () => void; onCreate: (input: NewPatientInput) => void; nextId: string }) {
  const [age, setAge] = useState("44");
  const [sex, setSex] = useState<Sex>("Female");
  const [arrivalMode, setArrivalMode] = useState<Patient["arrivalMode"]>("Walk-in");
  const [chiefComplaint, setChiefComplaint] = useState<Complaint>("Breathlessness");
  const [history, setHistory] = useState("Synthetic prototype patient");
  const [allergies, setAllergies] = useState("No known allergies");
  const [nurseObservations, setNurseObservations] = useState("Looks uncomfortable but alert");
  const [diabetes, setDiabetes] = useState(false);
  const [cardiacHistory, setCardiacHistory] = useState(false);
  const [pregnancy, setPregnancy] = useState(false);
  const [vitals, setVitals] = useState<Record<keyof Vitals, string>>({
    spo2: "95",
    heartRate: "102",
    respiratoryRate: "20",
    systolicBp: "118",
    diastolicBp: "76",
    temperature: "37.7",
    gcs: "15"
  });

  if (!open) return null;

  function submit() {
    onCreate({
      id: nextId,
      age: Number(age) || 0,
      sex,
      arrivalMode,
      chiefComplaint,
      history,
      allergies,
      diabetes,
      cardiacHistory,
      pregnancy,
      nurseObservations,
      vitals: {
        spo2: numberOrUndefined(vitals.spo2),
        heartRate: numberOrUndefined(vitals.heartRate),
        respiratoryRate: numberOrUndefined(vitals.respiratoryRate),
        systolicBp: numberOrUndefined(vitals.systolicBp),
        diastolicBp: numberOrUndefined(vitals.diastolicBp),
        temperature: numberOrUndefined(vitals.temperature),
        gcs: numberOrUndefined(vitals.gcs)
      }
    });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-6">
      <div className="max-h-[92vh] w-full max-w-4xl overflow-auto rounded-lg bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-xl font-black text-slate-950">New Synthetic Patient</h2>
            <p className="text-sm text-slate-500">Patient ID auto-generated: {nextId}</p>
          </div>
          <Button variant="ghost" onClick={onClose} aria-label="Close">
            <X className="h-5 w-5" />
          </Button>
        </div>
        <div className="grid gap-6 p-6">
          <section>
            <h3 className="font-black text-slate-900">Basic information</h3>
            <div className="mt-3 grid grid-cols-4 gap-3">
              <label className="text-sm font-semibold text-slate-700">
                Age
                <input className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" value={age} onChange={(event) => setAge(event.target.value)} />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Sex
                <select className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" value={sex} onChange={(event) => setSex(event.target.value as Sex)}>
                  {sexes.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Arrival mode
                <select className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" value={arrivalMode} onChange={(event) => setArrivalMode(event.target.value as Patient["arrivalMode"])}>
                  {["Walk-in", "Ambulance", "Referred"].map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Chief complaint
                <select className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" value={chiefComplaint} onChange={(event) => setChiefComplaint(event.target.value as Complaint)}>
                  {complaints.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
            </div>
          </section>

          <section>
            <h3 className="font-black text-slate-900">Initial vitals</h3>
            <div className="mt-3 grid grid-cols-7 gap-3">
              {[
                ["spo2", "SpO2"],
                ["heartRate", "HR"],
                ["respiratoryRate", "RR"],
                ["systolicBp", "SBP"],
                ["diastolicBp", "DBP"],
                ["temperature", "Temp"],
                ["gcs", "GCS"]
              ].map(([key, label]) => (
                <label key={key} className="text-sm font-semibold text-slate-700">
                  {label}
                  <input className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" value={vitals[key as keyof Vitals]} onChange={(event) => setVitals((current) => ({ ...current, [key]: event.target.value }))} />
                </label>
              ))}
            </div>
          </section>

          <section>
            <h3 className="font-black text-slate-900">Clinical context</h3>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold text-slate-700">
                Brief medical history
                <textarea className="mt-1 h-24 w-full rounded-md border border-slate-200 px-3 py-2" value={history} onChange={(event) => setHistory(event.target.value)} />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Nurse observations
                <textarea className="mt-1 h-24 w-full rounded-md border border-slate-200 px-3 py-2" value={nurseObservations} onChange={(event) => setNurseObservations(event.target.value)} />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Known allergies
                <input className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2" value={allergies} onChange={(event) => setAllergies(event.target.value)} />
              </label>
              <div className="flex items-end gap-4 text-sm font-semibold text-slate-700">
                <label className="flex items-center gap-2"><input type="checkbox" checked={diabetes} onChange={(event) => setDiabetes(event.target.checked)} /> Diabetes</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={cardiacHistory} onChange={(event) => setCardiacHistory(event.target.checked)} /> Cardiac history</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={pregnancy} onChange={(event) => setPregnancy(event.target.checked)} /> Pregnancy</label>
              </div>
            </div>
          </section>
        </div>
        <div className="sticky bottom-0 flex justify-end gap-2 border-t border-slate-200 bg-white px-6 py-4">
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>
            <Plus className="h-4 w-4" />
            Run safety gate
          </Button>
        </div>
      </div>
    </div>
  );
}
