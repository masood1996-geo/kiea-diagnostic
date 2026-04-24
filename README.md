---
title: KIEA Diagnostic
sdk: docker
app_port: 7860
fullWidth: true
license: mit
---

# KIEA Diagnostic Engine

Evidence-first diagnostic support for participatory water governance under climate stress.

The app operationalizes the Knowledge, Institutional, Equity, and Adaptive (KIEA) diagnostic workflow from the Conditional Enabling Framework. It is designed for structured assessment, reviewer judgement, and auditable evidence trails rather than automated decision-making.

## What It Does

- Creates KIEA assessment cases with context-sensitive thresholds.
- Uploads `.txt`, `.md`, `.csv`, and text-based `.pdf` evidence documents.
- Extracts evidence units with document provenance, character locators, parser metadata, and extraction logs.
- Maps evidence to KIEA dimensions and sub-criteria.
- Provides transparent rule-based score suggestions that must be reviewed by a human.
- Links evidence excerpts to scores so reviewers can answer “why this score?”
- Records confidence, notes, disagreement flags, approval status, sign-off, and immutable audit events.
- Exports Markdown, CSV, and JSON reports with evidence citations and a methods appendix.
- Persists locally in IndexedDB and can mirror snapshots/audit records to an optional Node/SQLite backend.

## Quick Start

```bash
npm install
npm run dev
```

Open the Vite URL shown in the terminal.

## Hugging Face Space

This repository is configured as a Docker Hugging Face Space. The container builds the Vite app and serves `dist/index.html` on port `7860`.

## Optional Local Backend

The browser app works without a backend. To mirror state, document text, and audit events into SQLite:

```bash
npm run backend
```

Create `.env` from `.env.example` and keep:

```bash
VITE_API_URL=http://localhost:4174
```

The backend writes to `.data/kiea.sqlite`.

## Validation

```bash
npm test
npm run build
```

GitHub Actions runs the same test and build checks on Node 24.

## Screenshots

![Dashboard](docs/screenshots/dashboard.png)
![Evidence workflow](docs/screenshots/evidence.png)
![Scoring workflow](docs/screenshots/scoring.png)
![Export workflow](docs/screenshots/export.png)

## Limitations

This is decision-support software only. Rule-based suggestions are transparent heuristics and do not replace reviewer judgement, stakeholder validation, legal analysis, or policy due diligence. Sensitive interview and governance evidence should be handled according to the user’s institutional data protection rules.
