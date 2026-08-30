# TriageGuard AI

TriageGuard AI is a safety-aware emergency-department triage prototype built for the Accenture Innovation Challenge 2026. It continuously reassesses waiting patients, detects deterioration, reprioritizes the queue, represents uncertainty explicitly, and keeps clinicians responsible for final decisions.

> Prototype only. Uses synthetic patient data. Not a medical device and not for clinical use.

Live demo: [https://tanisha-k-i.github.io/TriageGuard-AI/](https://tanisha-k-i.github.io/TriageGuard-AI/)

## Overview

TriageGuard focuses on the period after initial triage, when patients are still waiting and their condition can change. The prototype combines patient intake, deterministic safety rules, an explainable risk layer, queue prioritization, scheduled reassessment, deterioration detection, clinician decision capture, and an audit trail.

The current application runs entirely in the browser with synthetic patient records. It simulates connected monitoring, EHR/history availability, surge volume, and shadow-mode review signals without connecting to production hospital systems.

## Problem

Emergency triage is often treated as a point-in-time classification. In a crowded emergency department, a patient can appear stable at arrival but worsen before the next manual reassessment. This creates a gap between the initial priority and the patient's changing clinical condition.

This prototype addresses that gap by keeping triage active while the patient waits.

## Design Principles

- Hard safety rules outrank model scoring.
- Missing information must not be interpreted as improvement.
- Uncertainty biases toward reassessment or escalation.
- Pediatric, adult, and geriatric contexts are handled differently.
- Clinicians remain the final authority.
- Every meaningful recommendation and clinician decision should be explainable and auditable.
- Integration failures must degrade safely.

## Solution Architecture

```mermaid
flowchart TD
  A["Synthetic Patient Intake"] --> B["Clinical Safety Gate"]
  B --> C["Explainable Prototype Risk Engine"]
  C --> D["Queue Priority Engine"]
  D --> E["Command Dashboard"]
  E --> F["Patient Workspace"]
  F --> G["Clinician Decision"]
  G --> H["Audit Log"]
  I["5-Minute Reassessment"] --> B
  J["Degraded Integration Simulation"] --> D
  K["Shadow Mode / Deployment Readiness"] --> H
```

Important modules:

- `lib/safetyRules.ts` implements deterministic Clinical Safety Gate rules.
- `lib/riskEngine.ts` implements the explainable prototype risk layer and final system recommendation.
- `lib/queueEngine.ts` calculates queue priority and applies clinician-confirmed operational priority after a final decision.
- `lib/reassessment.ts` contains reassessment timing helpers.
- `lib/safetyFeatures.ts` supports Safety Clock, degraded mode, lower-priority constraints, and shadow-mode signals.
- `lib/mockPatients.ts` contains the synthetic patient dataset and initial audit events.
- `components/PatientDetail.tsx` contains the patient workspace, decision dialogs, and explanation views.
- `components/AuditLog.tsx` renders the audit event stream.

## How The AI / Decision Layer Works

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

The decision responsibilities are separated:

- Clinical Safety Gate: deterministic safety rules.
- Risk engine: explainable weighted recommendation layer.
- Clinician: final decision authority.

## Clinical Safety Gate

The Clinical Safety Gate checks hard red-flag conditions before the risk layer is allowed to influence the final system recommendation. Current prototype rules include low oxygen saturation, very low or severely elevated systolic blood pressure, high respiratory rate, reduced GCS, pediatric fever with tachycardia, older adult fever with confusion, time-critical chest pain with low oxygen saturation, and nurse observations indicating airway or consciousness concern.

When a hard red flag is present:

- RED is forced as the system recommendation.
- The risk model cannot suppress or delay that escalation.
- Clinician review remains required.

These thresholds are prototype assumptions for demonstration. They are not production clinical guidelines.

## Continuous Reassessment And Safety Clock

Waiting patients have reassessment timing in the queue. Scheduled patients can become overdue, while connected patients can receive simulated updated observations. The Safety Clock exposes reassessment urgency as normal, due soon, urgent, or overdue.

The Command dashboard surfaces attention-required cases when reassessment is overdue, manual review is required, the patient is worsening, or displayed confidence is low. Missing monitor data does not stop the clock; it triggers safer manual-observation assumptions.

## Key Prototype Scenario

The main scenario uses patient `P-1028`, who starts as a Yellow breathlessness case. When the simulated 5-minute reassessment runs, connected observations worsen and the system escalates the patient to Red.

| Signal | Initial | After reassessment |
| --- | ---: | ---: |
| Priority | Yellow | Red |
| SpO2 | 96% | 88% |
| Respiratory rate | 18 | 27 |
| Heart rate | 88 | 112 |

Flow:

1. `P-1028` starts Yellow with breathlessness.
2. The simulated 5-minute reassessment runs.
3. SpO2 decreases, respiratory rate increases, and heart rate rises.
4. Safety Gate and risk-layer logic detect deterioration.
5. The patient becomes Red.
6. Queue position moves upward.
7. A clinician reviews the recommendation.
8. The decision is written to the audit trail.

## Patient Coverage

The repository contains 18 synthetic patient records. The dataset includes:

- pediatric, adult, and geriatric patients
- first-time and unknown-history patients
- ambiguous presentations
- incomplete vitals
- connected and scheduled monitoring modes
- pregnancy context
- worsening, stable, and improving trends
- chest pain, breathlessness, fever, abdominal pain, head injury, weakness, vomiting, dizziness, allergic reaction, and minor injury complaints

## Uncertainty And Missing Data

The risk layer identifies missing required observations such as oxygen saturation, heart rate, respiratory rate, blood pressure, temperature, and consciousness level. Missing data reduces the confidence signal and can produce an uncertainty note when evidence is insufficient.

Missing information cannot justify an automated downgrade. When evidence is weak, the prototype directs attention toward clinician reassessment instead of treating unavailable information as reassurance.

## Degraded / Fail-Safe Mode

The System screen simulates two integration states:

- monitor feed disconnected
- EHR/history disconnected

Monitor-feed failure can reduce displayed confidence, mark live monitoring unavailable, require manual observations, and keep the Safety Clock active. EHR/history failure can reduce available historical context, reduce displayed confidence, and prevent missing history from supporting a downgrade.

The application simulates integration state. It is not currently connected to a production EHR or real monitor.

## Counterfactual Explanation: "Why Can't This Be Lower?"

The Patient Workspace includes a counterfactual safety explanation for lower-priority recommendations. It derives reasons from structured state such as active Safety Gate flags, worsening trajectory, oxygen decline, missing observations, reduced confidence, monitor outage, EHR outage, and age-aware profile.

The automated system may refuse to recommend a lower priority. A licensed clinician may still override with documented rationale.

## Clinician Decision And Auditability

The Patient Workspace supports three decision paths:

- Accept: preserve the system-recommended priority and record acceptance.
- Modify Priority: choose a new final priority, enter a required free-text clinical rationale, and confirm the modification.
- Override: choose a clinician-selected final priority, review visible safety constraints when active, enter a required free-text clinical rationale, and confirm the override.

Modify and Override do not use hardcoded reasons. The clinician must enter a rationale before confirming. The application stores the clinician-selected priority separately from the system recommendation, so the original Safety Gate and risk-engine outputs remain available.

Audit entries can preserve:

- patient ID
- timestamp
- action
- system recommendation
- clinician decision
- clinician-selected final priority
- actor / role
- free-text rationale
- system recommendation reasons

After a final clinician decision, queue operations use the clinician-confirmed operational priority when available. If no final clinician priority exists, the queue uses the existing system `finalPriority()` result.

## Surge Simulation

Surge mode simulates 3x emergency-department volume by adding synthetic duplicate waves from the baseline dataset. The purpose is to show how the same prioritization, reassessment, attention-required, and audit workflows behave when queue pressure increases.

The surge simulation does not claim real-world throughput performance.

## Shadow Mode / Deployment Readiness

Shadow Mode is represented as a deployment-readiness concept: TriageGuard can generate recommendations in parallel while clinician decisions remain authoritative. In this prototype, it summarizes signals from synthetic records, including sample size, clinician reviews, overrides, Safety Gate cases, under-triage review, over-triage review, cohort counts, and focused review signals.

These are prototype / synthetic validation signals. They are not real clinical accuracy statistics. Shadow Mode does not automatically retrain the model, autonomously modify weights, or directly influence production care in this prototype.

## Privacy And Regulatory Assumptions

The prototype uses synthetic patient data only and does not require real PHI. A future deployment is assumed to be US / HIPAA-oriented and would require governance controls such as role-based access, encryption in transit, encryption at rest, minimum necessary data collection, retention rules, immutable audit logging, and clinician accountability.

This repository does not claim HIPAA certification, regulatory approval, or readiness for real patient use.

## Technology Stack

- Next.js App Router with static export
- React
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React
- clsx
- GitHub Pages deployment through GitHub Actions

## Repository Structure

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

- `npm run lint` runs ESLint checks.
- `npm run typecheck` runs TypeScript without emitting files.
- `npm run build` creates the static production build used for deployment.

## Prototype Limitations

- Uses synthetic patient data only.
- No production hospital integration.
- No real monitor or EHR connection.
- No clinical validation.
- Risk weights and thresholds are prototype assumptions.
- No trained clinical ML model is included.
- No regulatory approval is claimed.
- Shadow Mode uses prototype / synthetic signals only.
- Not a replacement for licensed clinical judgment.
- Not for real patient use.

## Roadmap

### Prototype

- Synthetic patient data
- Rule-based safety gate
- Explainable prototype risk layer
- Browser-based command dashboard
- Continuous reassessment simulation
- Safety Clock, degraded mode, surge mode, clinician decision capture, audit trail, and Shadow Mode readiness view

### Pilot

- Integrate with hospital registration and vitals systems
- Add role-based access
- Validate recommendations against retrospective triage data
- Run prospective Shadow Mode
- Add clinician feedback workflows
- Perform subgroup validation across patient cohorts

### Production

- Governed EHR integration
- Model and workflow monitoring
- Bias and subgroup monitoring
- Audit reporting
- Multilingual and low-resource clinic workflows
- Regulatory or medical-device review where applicable

## Maintainer / Team

- Tanisha Kumari

## License / Use Notice

This repository is a competition prototype. It is provided for demonstration and review only and must not be used for clinical decision-making or real patient care.
