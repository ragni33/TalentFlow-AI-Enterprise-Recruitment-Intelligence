# What is real and what is simulated

| Capability | In this prototype | Status |
|---|---|---|
| Navigation, search, filters, forms, dialogs | Works | Implemented |
| Pipeline rules, sign-offs, permissions | Works and is unit tested | Implemented |
| Conflict and time-zone checks | Works on demo calendars | Implemented |
| Masking, consent status, deletion, data export | Works on demo records in the browser | Implemented |
| Funnel, time to hire, acceptance, workload | Calculated from synthetic records | Implemented on synthetic data |
| Inclusive language check | Fixed word list, English and German | Implemented, no AI |
| CV extraction | Rule-based reader for one text layout. It does not read PDF or Word files | **Simulated AI** |
| Semantic matching and talent search | Hand-written skills map with fixed similarity values | **Simulated AI** |
| Confidence values | Fixed rules, not calibrated | **Simulated AI** |
| Job description drafting | Text templates | **Simulated AI** |
| Interview questions and preparation notes | Question lists and templates | **Simulated AI** |
| Recommendations | Rules over the demo data | **Simulated AI** |
| Demand forecast | Simple trend smoothing with an error band | **Illustrative forecast** |
| Administrative time saved | Activity counts times assumed minutes | **Illustrative estimate** |
| Messages, invitations, reminders | Recorded in the app, never sent | **Simulated** |
| Personio, Outlook, n8n | Shows a sample payload, no connection | **Simulated** |
| Workday, SAP SuccessFactors, LinkedIn Recruiter | Shows a planned data format | **Planned** |
| Scheduled deletion by retention period | Periods can be set, nothing runs | **Not implemented** |
| Sign-in and server storage | None | **Not implemented** |

## Known weak spots of the simulated matching

- It does not understand negation. "No experience with Kubernetes" counts as evidence for Kubernetes.
- It misses skills that are described without a known term.
- Similarity values were chosen by hand and have no statistical basis.
- Years of experience are added up per job. Overlapping jobs would be counted twice.

The first two are part of the evaluation set and are shown as failures in the app.
