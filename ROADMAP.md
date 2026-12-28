# Backend and integration roadmap

Nothing in this document is built. It describes how the prototype could grow.

## Target picture

```
React app  ->  FastAPI  ->  PostgreSQL or Supabase (records, audit log, row-level security)
                       ->  pgvector or another vector database (skill and evidence embeddings)
                       ->  LLM and embedding APIs (extraction, drafting, matching)
                       ->  n8n (reminders, notifications)
                       ->  HR systems and calendars
```

## Step 1: API and database

Replace the function bodies in `src/services/api.js` with `fetch()` calls. The names already match these endpoints:

| Method | Path | Replaces |
|---|---|---|
| POST | `/ai/cv/extract` | `api.extractCv` |
| POST | `/ai/jobs/draft` | `api.draftJob` |
| POST | `/ai/talent/search` | `api.searchTalent` |
| POST | `/interviews` | `api.scheduleInterview` |
| PATCH | `/applications/{id}/stage` | `act.move` |
| PUT | `/matches/{candidate}/{job}/corrections/{skill}` | `act.correct` |
| POST | `/privacy/requests` | `act.requestDeletion` |

The rules in `logic/pipeline.js` must run again on the server. The browser copy is only for fast feedback.

Suggested tables: `requisitions`, `candidates`, `cv_documents`, `cv_fields` (with source position), `applications`, `stage_events`, `signoffs`, `interviews`, `scorecards`, `match_results`, `corrections`, `consents`, `privacy_requests`, `audit_events` (append only).

## Step 2: Real extraction and matching

- Extract text from PDF and Word files, with reading order and positions.
- Use an LLM with a fixed output schema. Every field must quote its source. Reject fields whose quote is not in the document.
- Mask personal details before the text leaves the server.
- Replace the hand-written similarity values with multilingual embeddings and a maintained skills taxonomy such as ESCO.
- Keep the four evidence states and the human correction flow.
- Calibrate confidence on labelled data. Use corrections for evaluation first, not for automatic training.

## Step 3: Evaluation in the build process

- Grow the evaluation set to several hundred labelled examples per language and job family.
- Run evaluation and swap tests on every model or prompt change, and block a release when results get worse.
- Store model version, prompt version and input hash with each suggestion.

## Step 4: Calendars and automation

- Microsoft Graph for free/busy times and invitations.
- Signed webhooks to n8n for `application.stage_changed`, `interview.scheduled` and `consent.expiring`. Workflows may notify people. They may not change a stage.

## Step 5: HR systems

- Personio: create an employee after a confirmed hire.
- Workday and SAP SuccessFactors: read positions, exchange approved requisitions.
- LinkedIn Recruiter: only through its official partner programme.

## Step 6: Operations

Single sign-on, role-based access on the server, encryption, backups, scheduled deletion by retention period, monitoring, accessibility audit and penetration test.
