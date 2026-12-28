# Responsible AI

## Principle

The software organises evidence. People decide. A recruiter and a hiring manager remain responsible for every outcome.

## What the product does not do

- It does not screen, reject, rank or hire automatically.
- It does not show an overall candidate score.
- It does not infer protected characteristics, personality, emotion or suitability from photos, names or personal details.
- It does not analyse faces or voices.
- It does not allow bulk decisions about people. Bulk actions are limited to recruiter assignment and next steps.

## Human control in the code

| Rule | Where |
|---|---|
| Software cannot move anyone | `evaluateMove()` refuses an actor that is not human |
| Offers, hires and closures need confirmation and a reason | `applyMove()` |
| Offers need a scorecard and named sign-offs | `evaluateMove()` with settings |
| Corrections win over suggestions | `matchCandidate()` |
| Actions are recorded | `commit()` in the store |

Confirmation for offers, hires and closures cannot be turned off in Settings.

## Data minimisation

The CV reader skips birth date, nationality, family status and photos. The matcher reads work experience, skills, certificates, projects and languages. Name, address and school are not part of its input. Names and schools can be hidden across the app.

## Tests

- **Evaluation examples:** ten labelled sentences, including two known failures.
- **Swap tests:** name, city, birth date, nationality, gender and school are changed in 24 synthetic CVs. The comparison must not change.
- **Language test:** recognition of the same skills in German and English wording.

These tests show that specific fields are not used. They do **not** show that the product is fair in practice. Job requirements, wording and career history can carry bias that no swap test finds. A real deployment needs tests with representative data, reviewed by independent experts.

## Legal context

General information as of December 2026, not legal advice.

- **EU AI Act.** Annex III lists AI systems for recruitment and selection as high-risk. After the Digital Omnibus of 2026, the main obligations for these systems apply from 2 December 2027. Relevant topics are risk management, data quality, logging, transparency, human oversight, accuracy and the duties of deployers.
- **Emotion recognition at work** is a prohibited practice with narrow exceptions (Article 5).
- **GDPR.** Relevant topics are lawful basis, purpose limitation, minimisation, storage limitation, access and deletion, impact assessment and Article 22 on solely automated decisions.
- **United Kingdom.** The London office falls under UK data protection law, which needs its own review.
- **Works councils** in Germany and the Netherlands may have participation rights.

This project makes no claim to meet these rules and holds no certification.

## Before any real use

1. Legal, privacy and works council review
2. Data protection impact assessment and a fundamental rights assessment where required
3. Validated models with documented error rates per language and job family
4. Independent bias testing
5. Clear notice to candidates and a simple way to ask for a human explanation
6. Server-side audit log, access control and security testing
