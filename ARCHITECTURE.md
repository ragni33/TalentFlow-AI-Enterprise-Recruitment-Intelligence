# Architecture

TalentFlow AI is a single-page React 18 application built with Vite. It runs entirely in the browser.

```
screens  ->  state/store.jsx  ->  logic/  (rules, no interface code)
   |               |          ->  ai/     (simulated AI, no interface code)
   |               +----------->  services/storage.js  (browser storage)
   +------------------------->  services/api.js      (simulated service calls)
```

## State

`state/store.jsx` holds one plain object: jobs, candidates, applications, interviews, scorecards, corrections, consent, settings and the audit log. Screens change it only through named actions.

- Every action that changes a record goes through `commit()`, which writes the audit entry in the same step.
- `guard()` checks the permission of the previewed role before the action runs.
- Derived values such as match results and analytics are calculated from the state and never stored. This is why a pipeline move shows up in Analytics at once.
- The state is saved in `localStorage` with a version number. If the browser blocks storage, the app keeps working in memory.

## Rules live in one place

`logic/pipeline.js` decides whether a move is allowed. `evaluateMove()` explains the result, and `applyMove()` refuses to run without the needed confirmation and reason. An actor of type `ai` is refused for every move. The interface cannot bypass these checks, because it uses the same functions.

`logic/scheduling.js` works with UTC timestamps. Working hours and candidate availability are checked in each person's own time zone, including clock changes.

## Matching

1. `ai/cvParser.js` splits a CV into fields and keeps line numbers. Personal details are skipped and logged.
2. `ai/semantic.js` maps English and German wording to about 55 skills in `data/skills.js`.
3. `logic/matching.js` compares requirements with evidence and returns one of four states, a confidence value and the source lines.
4. Human corrections are merged last and always win.

The result has no overall score, no rank and no hiring recommendation.

## Synthetic data

`data/seed.js` builds the same people, CVs and histories on every run from a fixed seed. The CV text comes first and is then read by the parser, so evidence links point to real lines. `createLedger()` adds 1,480 anonymous closed applications for the analytics screens. The demo clock always starts on 11 January 2027.

## Builds

| Command | Result |
|---|---|
| `build` | Normal web build |
| `build:single` | One HTML file that opens without a server |
| `build:embed` | `window.TalentFlow.App` for a page that already provides React 18 |

The layout uses container queries, so it adapts to the space it is given rather than to the browser window.

## Known limits

- One user, one browser, no server and no authentication. The profile is a demonstration.
- The audit log can be edited by anyone with access to the browser. A real one belongs on a server.
- Document entries other than the CV have no file content.
