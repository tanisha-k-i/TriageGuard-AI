# TriageGuard AI

### Continuous safety-aware triage for patients waiting in emergency departments

TriageGuard AI explores a simple question:

> What happens if triage does not end when the patient receives their first priority?

A patient can initially appear stable and deteriorate while waiting. TriageGuard turns triage from a one-time snapshot into a continuously reassessed workflow: initial assessment, deterministic safety checks, explainable risk scoring, queue reprioritization, reassessment timers, clinician review, and audit logging.

> Prototype only. Uses synthetic patient data. Not a medical device and not for clinical use.

Live demo: [https://tanisha-k-i.github.io/TriageGuard-AI/](https://tanisha-k-i.github.io/TriageGuard-AI/)

## The Problem

Emergency triage is often treated as a point-in-time classification. In a crowded emergency department, a patient may be assigned an initial priority and then wait while their condition changes.

That waiting period is the interesting systems problem. If deterioration happens between manual checks, the original triage category can become stale.

TriageGuard focuses on that gap: the period after first assessment, while the patient is still in the queue.

## The Idea

The prototype asks whether triage can remain active while a patient waits.

Instead of producing a single risk score and stopping, TriageGuard keeps a safety workflow running around each synthetic patient:

- structured intake
- deterministic red-flag checks
- explainable weighted risk scoring
- dynamic queue prioritization
- continuous reassessment
- deterioration detection
- Safety Clock status
- missing-data and uncertainty handling
- degraded integration mode
- clinician accept / modify / override
- audit trail
- surge simulation
- shadow-mode readiness signals

## Why I Built More Than a Risk Score

A simple classifier would be insufficient for a safety-critical triage workflow. I kept asking what would break if this were actually used as decision support:

- What happens when the patient changes?
- What happens when data is missing?
- What happens when a monitor disconnects?
- What happens when model confidence is low?
- Can the system explain why it recommends a priority?
- Can a clinician override it?
- Can the original recommendation be audited?
- Can the system prevent an unsafe automated downgrade?

The central engineering decision was to separate the system into three layers:

1. Clinical Safety Gate
2. Explainable Risk Layer
3. Clinician Decision

The risk layer is not allowed to override deterministic safety constraints, and it cannot make the final clinical decision. That separation is intentional: known red flags should not wait for scoring, uncertainty should trigger reassessment rather than reassurance, and clinicians must retain authority.

This architecture is a prototype design exploration. It is not clinically validated.

## The Part I Kept Building

The initial problem could have been answered with a simple priority score. I kept building the surrounding system because each new feature exposed another failure mode:

- continuous reassessment
- Safety Clock timing
- fail-safe degraded behavior
- uncertainty handling
- counterfactual explanations
- clinician override with rationale
- auditability
- surge simulation
- shadow mode

The point was not to make the most automated triage system. The point was to explore what a safer, continuously reassessing workflow would need around the recommendation.

## How It Works

```mermaid
flowchart TD
  A["Patient Intake"] --> B["Clinical Safety Gate"]
  B --> C["Explainable Risk Layer"]
  C --> D["Queue Engine"]
  D --> E["Reassessment"]
  E --> B
  D --> F["Clinician Review"]
  F --> G["Audit Log"]
```

The current application runs entirely in the browser with synthetic patient records. It simulates connected monitoring, EHR/history availability, surge volume, and shadow-mode review signals without connecting to production hospital systems.

Important modules:

- `lib/safetyRules.ts` implements deterministic Clinical Safety Gate rules.
- `lib/riskEngine.ts` implements the explainable weighted decision-support risk layer and final system recommendation.
- `lib/queueEngine.ts` calculates queue priority and applies clinician-confirmed operational priority after a final decision.
- `lib/reassessment.ts` contains reassessment timing helpers.
- `lib/safetyFeatures.ts` supports the Safety Clock, degraded mode, lower-priority constraints, and shadow-mode signals.
- `lib/mockPatients.ts` contains the synthetic patient dataset and initial audit events.
- `components/PatientDetail.tsx` contains the patient workspace, decision dialogs, and explanation views.
- `components/AuditLog.tsx` renders the audit event stream.

## Safety Architecture

The Clinical Safety Gate checks hard red-flag conditions before the risk layer can influence the final system recommendation. Current prototype rules include:

- low oxygen saturation
- very low or severely elevated systolic blood pressure
- high respiratory rate
- reduced GCS
- pediatric fever with tachycardia
- older adult fever with confusion
- time-critical chest pain with low oxygen saturation
- nurse observations indicating airway or consciousness concern

When a hard red flag is present:

- Red is forced as the system recommendation.
- The risk layer cannot suppress or delay that escalation.
- Clinician review remains required.

These thresholds are prototype assumptions for demonstration. They are not production clinical guidelines.

## Continuous Reassessment

Waiting patients have reassessment timing in the queue. Scheduled patients can become overdue, while connected patients can receive simulated updated observations. The Safety Clock exposes reassessment urgency as normal, due soon, urgent, or overdue.

The command dashboard surfaces attention-required cases when reassessment is overdue, manual review is required, the patient is worsening, or the confidence signal is low. Missing monitor data does not stop the clock; it triggers safer manual-observation assumptions.

## Explainability and Uncertainty

The prototype does not call an external generative AI API and is not presented as a trained clinical ML model. It uses a transparent weighted decision-support risk layer so the recommendation can be inspected in code and explained in the interface.

The risk layer considers:

- age
- chief complaint
- SpO2
- heart rate
- respiratory rate
- blood pressure
- temperature
- GCS
- diabetes
- cardiac history
- pregnancy context
- nurse observations
- previous vitals
- missing required observations
- first-time or unknown-history context

The output includes a priority recommendation, confidence signal, rationale, suggested route, missing-data list, and uncertainty note when evidence is weak. Confidence is a prototype signal from the scoring layer; it is not a validated real-world probability or accuracy measure.

Missing information cannot justify an automated downgrade. When evidence is weak, the prototype directs attention toward clinician reassessment instead of treating unavailable information as reassurance.

The Patient Workspace also includes a counterfactual explanation: "Why can't this be lower?" It derives reasons from structured state such as active Safety Gate flags, worsening trajectory, oxygen decline, missing observations, reduced confidence, monitor outage, EHR outage, and age-aware profile.

## Clinician Control

TriageGuard separates the system recommendation from the clinician-confirmed operational priority.

The Patient Workspace supports three decision paths:

- Accept: preserve the system-recommended priority and record acceptance.
- Modify Priority: choose a new final priority, enter a required free-text clinical rationale, and confirm the modification.
- Override: choose a clinician-selected final priority, review visible safety constraints when active, enter a required free-text clinical rationale, and confirm the override.

Modify and Override do not use hardcoded reasons. The clinician must enter a rationale before confirming. Audit entries preserve the original recommendation alongside the clinician decision.

After a final clinician decision, queue operations use the clinician-confirmed operational priority when available. If no final clinician priority exists, the queue uses the current system recommendation.

## Failure / Degraded Mode

The System screen simulates two integration states:

- monitor feed disconnected
- EHR/history disconnected

Monitor-feed failure can reduce displayed confidence, mark live monitoring unavailable, require manual observations, and keep the Safety Clock active. EHR/history failure can reduce available historical context, reduce displayed confidence, and prevent missing history from supporting a downgrade.

The application simulates integration state. It is not currently connected to a production EHR or real monitor.

## Demo Scenario

The main scenario uses patient `P-1028`, who starts as a Yellow breathlessness case. When the simulated 5-minute reassessment runs, connected observations worsen and the system escalates the patient to Red.

| Signal | Initial | After reassessment |
| --- | ---: | ---: |
| Priority | Yellow | Red |
| SpO2 | 96% | 88% |
| Respiratory rate | 18 | 27 |
| Heart rate | 88 | 112 |

Flow:

1. `P-1028` begins as Yellow.
2. The patient is waiting.
3. A simulated reassessment occurs.
4. SpO2 falls from 96% to 88%.
5. Respiratory rate rises from 18 to 27.
6. Heart rate rises from 88 to 112.
7. The system detects deterioration.
8. Priority changes to Red.
9. Queue position changes.
10. A clinician reviews the recommendation.
11. The decision enters the audit trail.

This is a simulated example, not clinical evidence.

## Technical Architecture

TriageGuard is a Next.js browser application using local TypeScript logic and synthetic state. There is no backend service in the current implementation.

```text
Patient Intake
  -> Clinical Safety Gate
  -> Explainable Risk Layer
  -> Queue Engine
  -> Reassessment
      -> Clinical Safety Gate
  -> Clinician Review
  -> Audit Log
```

Repository structure:

```text
app/
  layout.tsx
  page.tsx
  globals.css
components/
  AuditLog.tsx
  PatientDetail.tsx
  PatientForm.tsx
  PatientQueue.tsx
  SafetyEnvelope.tsx
  ui.tsx
lib/
  mockPatients.ts
  queueEngine.ts
  reassessment.ts
  riskEngine.ts
  safetyFeatures.ts
  safetyRules.ts
types/
  patient.ts
.github/workflows/
  deploy-pages.yml
BUSINESS_PROPOSAL.md
README.md
package.json
next.config.mjs
```

Technology stack:

- Next.js App Router with static export
- React
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React
- clsx
- GitHub Pages deployment through GitHub Actions

## Limitations

The limitations are part of the design record, not fine print:

- synthetic data only
- no production hospital integration
- no real monitor connection
- no real EHR connection
- no clinical validation
- prototype thresholds
- no trained clinical ML model
- no regulatory approval
- not for clinical use
- no diagnosis or treatment advice
- clinician judgment remains necessary
- Shadow Mode uses prototype / synthetic signals only

## Future Work

Future work would require governance, validation, and clinical review before any real-world use. Possible next steps:

- integrate with hospital registration and vitals systems in a controlled environment
- add role-based access and stronger audit controls
- validate recommendations against retrospective triage data
- run prospective Shadow Mode before operational influence
- add clinician feedback workflows
- perform subgroup validation across patient cohorts
- monitor model and workflow behavior over time
- review regulatory or medical-device obligations where applicable

## Run Locally

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL printed by Next.js, typically `http://localhost:3000`.

## Validation Commands

```bash
npm run lint
npm run typecheck
npm run build
```

## Context

This repository originated as a prototype project for the Accenture Innovation Challenge 2026. The current README frames it by the problem it explores rather than by the event context.

## Maintainer

- Tanisha Kumari

## License / Use Notice

This repository is provided for demonstration and review only and must not be used for clinical decision-making or real patient care.
