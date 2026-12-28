/**
 * Simulated service layer. Every call is local, takes a short time and can fail on request, so that
 * loading and error states are real. Replace the bodies with fetch() calls to connect a backend;
 * the endpoint names match docs/ROADMAP.md.
 */
import { parseCv } from '../ai/cvParser.js';
import { draftJobDescription } from '../ai/drafting.js';
import { semanticSearch } from '../ai/semantic.js';

let failNext = false;
export const failNextCall = () => { failNext = true; };
export const willFail = () => failNext;
export class ServiceError extends Error {}

const call = (endpoint, work, ms = 550) => new Promise((resolve, reject) => {
  setTimeout(() => {
    if (failNext) { failNext = false; reject(new ServiceError(`The simulated service did not answer (${endpoint}). Nothing was changed.`)); return; }
    try { resolve(work()); } catch (e) { reject(e); }
  }, ms);
});

export const api = {
  extractCv: (cvText) => call('POST /ai/cv/extract', () => parseCv(cvText), 900),
  draftJob: (job, context) => call('POST /ai/jobs/draft', () => draftJobDescription(job, context), 900),
  searchTalent: (query, profiles) => call('POST /ai/talent/search', () => semanticSearch(query, profiles), 500),
  testIntegration: (i) => call(`TEST ${i.id}`, () => ({ ok: true, simulated: true, sample: i.payload }), 800),
  scheduleInterview: (x) => call('POST /interviews', () => x, 400),
};
