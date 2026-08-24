# TriageGuard AI

TriageGuard AI is a working prototype for the Accenture Innovation Challenge 2026. It demonstrates a safety-aware emergency department triage assistant that continuously reassesses waiting patients, detects deterioration, reprioritizes the queue, and keeps clinicians in control.

This prototype uses synthetic patient data only. It is not a medical device, does not diagnose patients, and must not be used for real clinical care.

## Problem

Emergency triage often happens as a snapshot at arrival. In crowded waiting rooms, a patient who was initially stable can deteriorate before the next manual reassessment. TriageGuard addresses this gap by treating risk as a continuous signal rather than a one-time label.

## Solution

TriageGuard AI combines deterministic clinical safety rules with an explainable prototype risk engine. The system:

- Captures patient intake data, vitals, risk factors, and nurse observations.
- Applies a Clinical Safety Gate that immediately escalates hard red flags.
- Uses pediatric, adult, and geriatric age-band rules instead of one adult-only threshold set.
- Calculates a transparent urgency score and confidence label.
- Tracks missing data and uncertainty.
- Reassesses the full queue every simulated 5 minutes.
- Shows a Safety Clock for each waiting patient so overdue reassessments remain visible.
- Moves deteriorating patients up the queue.
- Simulates 3x emergency-department surge volume.
- Simulates degraded monitor/EHR availability and fails safe by requesting manual reassessment.
- Explains why the automated system cannot safely recommend a lower priority.
- Shows Shadow Mode deployment readiness for prospective validation before operational use.
- Requires clinician acceptance, modification, or override.
- Records every recommendation and decision in an audit log.

## Key Prototype Scenario

The main prototype scenario uses patient `P-1028`, initially assigned Yellow priority for breathlessness. When the 5-minute recheck runs, the connected vitals deteriorate: oxygen saturation drops, respiratory rate rises, and heart rate increases. TriageGuard escalates the patient to Red, moves the patient up the queue, displays the safety rationale, and records the event for audit.

Additional safety scenarios:

- Safety Clock: the Command queue shows whether reassessment is normal, due soon, urgent, or overdue.
- Degraded Mode: System simulation can disconnect monitor feed or EHR/history access. The prototype lowers displayed confidence, marks manual reassessment needs, and never treats unavailable data as improvement.
- Counterfactual explanation: Patient Workspace includes "Why can't this be lower?" using structured safety flags, missing data, age-aware rules, and confidence state.
- Shadow Mode: System shows how TriageGuard could run in parallel for prospective validation without influencing the live clinical queue or retraining automatically.

## AI Approach

The current prototype implements a transparent simulated AI model rather than calling an external model API. This keeps the competition prototype stable, explainable, low-cost, and safe.

The risk engine considers:

- Age band and complaint type.
- Oxygen saturation, heart rate, respiratory rate, blood pressure, temperature, and GCS.
- Diabetes, cardiac history, and pregnancy context.
- Nurse observations such as confusion or airway concern.
- Changes from previous vitals.
- Missing data and uncertainty.

The AI layer can escalate urgency, but it cannot override deterministic safety red flags or autonomously downgrade a patient.

The latest prototype adds a fail-safe safety layer around the risk engine. Missing, stale, or unavailable data is never interpreted as clinical improvement. When integrations fail, the system surfaces degraded mode, requests manual observation, and preserves existing safety escalations.

## Prototype Coverage

- 18 simulated patient records.
- Ambiguous symptom presentations.
- Pediatric and geriatric cases with age-band-aware thresholds.
- First-time and zero-history patients.
- Missing/incomplete vitals.
- 3x surge mode for crowded queue behavior.
- Explicit confidence score and uncertainty note.
- Reassessment Safety Clock and overdue reassessment handling.
- Degraded/fail-safe mode for simulated monitor and EHR outages.
- "Why can't this be lower?" counterfactual safety explanation.
- Shadow Mode / Deployment Readiness screen for local prospective validation.
- Clinician accept, modify, and override actions with audit logging.

## Challenge Coverage Map

| Challenge area | Prototype response |
| --- | --- |
| Ambiguous or overlapping symptoms | Synthetic patients include vague weakness, unclear abdominal pain, under-reported pain, allergy uncertainty, and nurse observations. |
| Pediatric/adult/geriatric differences | Safety gate and risk engine use explicit age bands rather than one adult-only threshold set. |
| Mixed data availability | First-time patients, unknown history, missing blood pressure, and incomplete vitals are included. Missing data lowers confidence. |
| Fast explainability | Patient workspace shows priority, confidence, route, missing fields, red flags, and reason bullets. |
| Under-triage vs over-triage | Uncertainty and red flags bias toward escalation or clinician review. AI cannot downgrade independently. |
| Hospital variability | Surge mode, connected monitoring, and scheduled reassessment show behavior across different operational maturity levels. |
| Accountability and liability | Clinician accept/modify/override decisions are recorded in the audit log with rationale and timestamp. |
| Integration complexity | Code is separated into intake, safety rules, risk scoring, queue engine, reassessment, and audit components for gradual EHR/vitals/bed integration. |
| Waiting-room deterioration | The 5-minute recheck updates waiting time, detects worsening vitals, and flags overdue reassessment. |
| Data protection | HIPAA-mode concept, synthetic data, minimum necessary fields, role-based access principle, and audit-first governance are included. |
| Infrastructure failure | Degraded Mode simulates monitor/EHR disconnects and requires safer manual reassessment assumptions. |
| Deployment trust | Shadow Mode demonstrates local validation before TriageGuard is allowed to influence operations. |

## Privacy And Compliance Assumption

The prototype assumes a future US deployment governed by HIPAA. The competition build uses synthetic data only. In a real pilot, TriageGuard would use role-based access control, encrypted transport and storage, minimum necessary data fields, immutable audit logs, retention policies approved by the hospital, and clinician override records containing the decision, user role, timestamp, rationale, and resulting priority.

## Architecture

```mermaid
flowchart LR
  A["Synthetic Patient Intake"] --> B["Clinical Safety Gate"]
  B --> C["Prototype AI Risk Engine"]
  C --> D["Safety Clock + Queue Priority Engine"]
  D --> E["Command Console"]
  E --> F["Patient Workspace"]
  F --> G["Clinician Decision"]
  G --> H["Audit Log"]
  I["Degraded Integration Simulation"] --> D
  J["Shadow Mode Validation"] --> H
  K["5-Minute Reassessment"] --> C
```

## Tech Stack

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React icons

## Run Locally

```bash
npm install
npm run dev
```

Then open the local URL printed by Next.js.

## Useful Commands

```bash
npm run lint
npm run typecheck
npm run build
```

## Submission Notes

Recommended files for the final GitHub repository:

- `README.md` for technical explanation.
- `BUSINESS_PROPOSAL.md` exported as PDF for the business proposal.
- Source code, configuration, and package lock files.
- A short prototype video showing the command queue, patient workspace, 5-minute recheck, escalation, surge operations, clinician decision, and audit log.
