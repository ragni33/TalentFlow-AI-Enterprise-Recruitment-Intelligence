# TalentFlow AI

**Enterprise recruitment and talent intelligence, as an interactive front-end prototype.**

TalentFlow AI shows how software can support recruiting teams without deciding for them. It compares written CV evidence with written job requirements, shows the source line for every suggestion, and leaves each decision to a named person.

> **Status:** prototype. All people, companies and figures are synthetic. The AI features are simulated with deterministic rules. No external system is connected. The project makes no claim of legal compliance, certification or real hiring results.

## Try it

You need Node.js 20.19 or newer.

```bash
npm install
npm run dev            # development server
npm test               # unit tests
npm run build          # production build in dist/
npm run build:single   # one self-contained HTML file in dist-single/
npm run build:embed    # script for pages that already load React 18, in dist-embed/
```

No API key is needed. To get a demo that opens with a double-click, run `npm run build:single` and open `dist-single/index.html`.

## A five-minute tour

1. **Overview.** Four office streams meet in one hiring flow. Select a slow stage.
2. **Pipeline.** Drag a person from Assessment to Offer. The move is blocked until there are two sign-offs, a scorecard, a reason and your confirmation.
3. **Skills matching.** Select a requirement and follow the line to the CV. Correct the suggestion, then look at the review history under Responsible AI.
4. **Candidates, CV and extraction.** Hover over a line number, edit a field, add a skill. The comparison changes with it.
5. **Interviews.** Plan an interview with someone in London and watch the time-zone warnings.
6. **Responsible AI, Evaluation.** Two of ten examples fail on purpose: negation, and a description without a known skill term.
7. **Profile menu.** Preview the app as an interviewer and try to move a candidate.

## Modules

| Module | What works |
|---|---|
| Overview | Hiring flow, key figures, milestones, operational recommendations |
| Requisitions | Create, edit, draft text, language check, approval, status, search and sorting |
| Candidates | Directory, profile, CV with line numbers, editable extraction, notes, messages, documents |
| Skills matching | Evidence links, transferable skills, confidence, corrections, comparison matrix |
| Pipeline | Drag and drop or menu, rules, sign-offs, bottlenecks, bulk administration, timeline |
| Interviews | Week calendar, conflicts, time zones, templates, questions, scorecards, reminders |
| Talent pool | Bilingual skill search, internal mobility, collections, reminders, skills gaps |
| Analytics | Funnel, sources, time to hire, aging, workload, skills gaps, forecast, survey, CSV export |
| Responsible AI | Oversight, review queue, evaluation, fairness tests, privacy, audit trail |
| Settings | Offices, roles, workflow, thresholds, templates, retention, integration previews, reset |

## Source layout

```
src/
  screens/      one file per module
  components/   shared interface parts, charts and the CV viewer
  data/         synthetic company, jobs, skills map and the seeded generator
  services/     simulated API and browser storage
  logic/        recruitment rules: pipeline, matching, scheduling, masking, search, analytics
  ai/           simulated AI: CV reader, skills reader, drafting, recommendations, evaluation, forecast
  state/        application state, actions and audit log
  styles/       design tokens and component styles
tests/          unit tests
docs/           architecture, simulated capabilities, responsible AI, roadmap
```

`logic/` and `ai/` contain no interface code, so they can be tested alone and moved to a server later.

## Tests

The unit tests cover skills matching, pipeline transitions, interview conflicts, required human approval, masking of sensitive data, search and filtering, analytics calculations, the forecast and the consistency of the synthetic data.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [What is real and what is simulated](docs/SIMULATED-CAPABILITIES.md)
- [Responsible AI](docs/RESPONSIBLE-AI.md)
- [Backend and integration roadmap](docs/ROADMAP.md)

## Fonts and names

Newsreader and Hanken Grotesk are used under the SIL Open Font License. Personio, Workday, SAP SuccessFactors, Microsoft Outlook, LinkedIn and n8n are named only to describe possible integrations. The project is not affiliated with them.
