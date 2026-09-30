# TriageGuard AI Product / Engineering Concept

## The Problem

Emergency triage is usually treated as a point-in-time decision, but waiting changes the problem. A patient who is stable at arrival may not remain stable while waiting.

In crowded emergency departments and high-volume clinics, staff may not have equal visibility into every waiting patient at every moment. Reassessment intervals can become uneven, monitor data may be unavailable, and incomplete history can make a patient appear more certain than they really are.

The problem is not only assigning the first priority. It is keeping patient risk visible while the patient waits.

## The Question

Can triage remain active while a patient waits?

That question shaped TriageGuard AI as an early decision-support concept. The project explores what a continuously reassessing workflow might need around a recommendation before it could be treated as a serious safety-oriented system.

## The Proposed System

TriageGuard is a continuously reassessing decision-support prototype for emergency-department queues. It uses synthetic patient data to simulate intake, deterministic safety rules, explainable weighted risk scoring, queue reprioritization, reassessment timers, deterioration detection, degraded integration states, clinician decisions, and audit logging.

The system is designed around safety constraints rather than maximizing automation:

- deterministic safety rules outrank scoring
- uncertainty should trigger reassessment
- missing information must not be interpreted as improvement
- clinicians retain final authority
- every meaningful recommendation should be explainable
- system failures should degrade safely
- decisions should remain auditable

This is a prototype and simulation. It is not clinically validated, not connected to hospital systems, and not intended for real patient care.

## System Architecture

TriageGuard deliberately separates the workflow into three layers:

1. Clinical Safety Gate
2. Explainable Risk Layer
3. Clinician Decision

The Clinical Safety Gate handles deterministic red flags first. If a hard safety rule is active, the system recommendation escalates to Red and the risk layer cannot suppress or delay that escalation.

The explainable risk layer then produces a weighted decision-support recommendation using vitals, complaint information, risk factors, nurse observations, previous vitals, missing observations, and patient-history context.

The clinician decision layer keeps final authority with the clinician. A clinician can accept, modify, or override the recommendation with documented rationale. The audit trail preserves the system recommendation and the clinician-selected operational priority separately.

## Product Capabilities

- Dynamic risk-sorted patient queue.
- Initial patient assessment using structured synthetic intake.
- Deterministic Clinical Safety Gate for hard red flags.
- Explainable weighted decision-support risk layer.
- Reassessment Safety Clock for each waiting patient.
- Simulated live monitoring for connected patients.
- Scheduled reassessment timers for unconnected patients.
- Deterioration detection and queue reprioritization.
- Missing-data and uncertainty handling.
- Counterfactual "Why can't this be lower?" explanation.
- Degraded Mode simulation for monitor-feed and EHR/history outages.
- 3x surge-mode simulation to observe behavior under crowding.
- Shadow Mode / deployment-readiness concept.
- Clinician accept, modify, and override flow.
- Audit log for governance and accountability.

## Demo Scenario

The clearest simulated case is patient `P-1028`.

`P-1028` begins as a Yellow breathlessness case. The patient waits. A simulated reassessment occurs. SpO2 falls from 96% to 88%, respiratory rate rises from 18 to 27, and heart rate rises from 88 to 112.

The system detects deterioration, changes the recommendation to Red, moves the patient up the queue, prompts clinician review, and records the event in the audit trail.

This scenario demonstrates the workflow. It is not clinical evidence.

## Why This Is More Than Automation

The project is intentionally cautious about automation. The goal is not to replace triage nurses or physicians. The goal is to explore the surrounding safety architecture needed for continuous reassessment:

- red-flag rules remain deterministic
- scoring remains explainable
- stale or missing data is treated as uncertainty
- unavailable monitors trigger manual observation assumptions
- low confidence points toward reassessment
- automated downgrades are constrained
- clinician judgment remains necessary
- audit records preserve what the system recommended and what the clinician decided

The design bias is toward making unsafe assumptions visible rather than hiding them behind a single score.

## Potential Users

This concept is framed around teams responsible for patient flow and triage visibility:

- emergency department triage nurses
- emergency physicians
- hospital command centers
- urgent care clinics
- rural or semi-urban clinics with limited specialist availability

These are conceptual users for a future governed system. The current prototype has not been piloted with real users or hospitals.

## Potential Value Areas

TriageGuard could be useful as a product direction if validated and governed properly. Potential areas to explore:

- earlier attention to simulated deterioration in waiting patients
- clearer reassessment status for triage teams
- more consistent handling of missing data
- safer behavior during integration outages
- auditable separation of recommendation and clinician decision
- shadow-mode comparison before any operational influence

These are hypotheses for future validation, not measured real-world outcomes.

## Development Path

### Prototype

- Synthetic patient data.
- Rule-based safety gate.
- Explainable weighted risk layer.
- Browser-based command dashboard.
- 18 synthetic patient records covering ambiguous, pediatric, geriatric, zero-history, incomplete-data, pregnancy-context, and deteriorating scenarios.
- Safety Clock, degraded integration simulation, counterfactual downgrade explanation, surge mode, clinician decision capture, audit trail, and Shadow Mode readiness view.

### Pilot Concept

A future pilot would require strict governance before any patient-facing use:

- integrate with registration and vitals systems in a controlled environment
- add authentication and role-based access
- validate recommendations against retrospective triage data
- run prospective Shadow Mode before operational influence
- compare recommendations with clinician decisions
- review subgroup behavior across age bands and presentation types
- maintain versioned rules, thresholds, and model logic

### Production Considerations

Any production path would require clinical, operational, regulatory, privacy, and safety review. Possible requirements include:

- governed EHR integration
- monitor integration validation
- model and workflow monitoring
- bias and subgroup monitoring
- immutable audit reporting
- incident review workflow
- medical-device or regulatory review if required
- HIPAA-aligned privacy and security controls

## Key Risks And Mitigations

Risk: Overreliance on system recommendations.

Mitigation: Clinician control is mandatory; the system cannot make the final clinical decision.

Risk: False reassurance from incomplete data.

Mitigation: Missing data lowers the confidence signal and triggers reassessment rather than improvement assumptions.

Risk: Monitor or EHR integration failure.

Mitigation: Degraded Mode marks affected data as unavailable, lowers displayed confidence, requests manual reassessment, and never treats missing data as improvement.

Risk: Unsafe scoring behavior.

Mitigation: The deterministic Clinical Safety Gate outranks the risk layer for hard red flags.

Risk: Unsafe automated downgrade.

Mitigation: The Patient Workspace explains why a lower automated recommendation is blocked when safety constraints, uncertainty, stale data, or age-aware thresholds apply. Clinicians can still override with rationale.

Risk: Privacy and compliance gaps.

Mitigation: The prototype uses synthetic data only. Future pilots would require role-based access, encryption, minimum necessary data collection, retention rules, immutable audit logs, and accountable clinician decision records.

Risk: Unequal performance across patient populations.

Mitigation: Age-band rules are explicit in the prototype, and any future deployment would require retrospective validation, subgroup monitoring, and clinician review.

## Limitations

- Synthetic patient data only.
- No production hospital integration.
- No real monitor connection.
- No real EHR connection.
- No clinical validation.
- Prototype thresholds and weights.
- No trained clinical ML model.
- No regulatory approval.
- Not for clinical use.
- Not a diagnosis or treatment tool.
- Clinician judgment remains necessary.

## Conclusion

TriageGuard AI is an early engineering exploration of continuous triage reassessment. The core idea is that waiting patients need more than a one-time priority: they need a workflow that notices change, handles uncertainty, degrades safely, explains recommendations, and keeps clinicians in control.
