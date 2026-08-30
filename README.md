# TriageGuard AI

TriageGuard AI is a prototype made for the Accenture Innovation Challenge 2026.
It is a small web app that helps show how an emergency room queue can be watched
more safely.

In many hospitals, a patient gets checked once when they arrive. But if the
waiting room is full, that patient may become worse while waiting. This project
tries to solve that problem by checking the queue again and again, not just one
time.

This project only uses fake patient data. It is not a real medical device. It
does not diagnose anyone and should not be used for real patient care.


## Table of contents

- Requirements
- Installation
- Configuration
- What this project does
- AI and safety
- Useful commands
- Troubleshooting
- Maintainers


## Requirements

This project needs:

- Node.js
- npm
- A modern web browser

The app is built with:

- Next.js
- React
- TypeScript
- Tailwind CSS
- Recharts
- Lucide React icons

It does not need any real hospital system, database, EHR, or live monitor feed.
All patient data is synthetic.


## Installation

First install the project packages:

```bash
npm install
```

Then start the project:

```bash
npm run dev
```

After this, open the local link shown in the terminal. It is usually something
like:

```text
http://localhost:3000
```


## Configuration

There is no special setup needed.

When the app opens, it already has fake emergency patients loaded. You can use
the dashboard to:

1. See the patient queue.
1. Open a patient workspace.
1. Add a new fake patient.
1. Run a 5-minute recheck.
1. Turn on surge mode.
1. Test degraded mode when monitor or EHR data is missing.
1. Accept, modify, or override the recommendation.
1. Check the audit log.


## What this project does

TriageGuard AI shows a safety-aware emergency queue. It tries to help nurses and
doctors notice when someone in the waiting room may be getting worse.

Main features:

- Shows patients in a risk-based queue.
- Uses a Clinical Safety Gate for serious red flags.
- Checks pediatric, adult, and older patients with different safety rules.
- Gives a clear urgency score and confidence level.
- Shows missing data, so the app does not pretend everything is fine.
- Runs a simulated 5-minute reassessment.
- Moves a worsening patient higher in the queue.
- Shows a Safety Clock for reassessment timing.
- Has a 3x surge mode for a crowded emergency room.
- Has degraded mode for missing monitor or EHR data.
- Explains why a patient cannot safely be given a lower priority.
- Keeps clinicians in control.
- Saves decisions in an audit log.

The main demo patient is `P-1028`. This patient starts as Yellow because of
breathlessness. After the 5-minute recheck, their oxygen level drops and their
breathing becomes worse. The app changes the patient to Red and moves them up
the queue.


## AI and safety

This prototype does not call a real AI API. It uses a simple explainable risk
engine inside the code. This makes the demo easier to understand and safer for a
challenge project.

The risk engine looks at things like:

- Age
- Main complaint
- Oxygen level
- Heart rate
- Breathing rate
- Blood pressure
- Temperature
- GCS
- Medical history
- Nurse observations
- Missing information
- Change from old vitals

The AI part can suggest a higher priority, but it cannot ignore hard safety
rules. It also should not say a patient is safer just because data is missing.

Clinicians still make the final decision. They can accept, change, or override
the app's recommendation.


## Useful commands

Run lint checks:

```bash
npm run lint
```

Run TypeScript checks:

```bash
npm run typecheck
```

Build the project:

```bash
npm run build
```


## Troubleshooting

**The app does not start.**

Try running:

```bash
npm install
```

Then run:

```bash
npm run dev
```

**The page is not opening.**

Check the terminal for the correct local URL. If port `3000` is busy, Next.js may
use another port.

**The patient data looks fake.**

That is correct. The project uses fake data on purpose because real patient data
should not be used in a prototype like this.

**The AI recommendation looks too careful.**

That is also on purpose. In emergency triage, it is safer to ask for manual
reassessment when data is missing or the patient may be getting worse.


## Maintainers

- Tanisha Kumari
