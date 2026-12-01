import { SEED_CANDIDATES } from '../data/candidates';
import { DEFAULT_MARKET } from '../data/market';
import { DEFAULT_CONFIG, DEFAULT_ROLE, SAMPLE_JOB_DESCRIPTION } from '../data/role';
import { assess } from '../engine/scoring';
import type { AppState, RecruiterOverlay, Tier } from '../types';

export const STATE_VERSION = 3;
export const DEFAULT_MODEL = 'claude-opus-5-5';

export function emptyOverlay(): RecruiterOverlay {
  return {
    tierOverride: null,
    overrideReason: '',
    notes: '',
    review: 'pending',
    calibration: { selected: false, decision: null, reason: '', hmFeedback: '' },
  };
}

export function createSeedState(): AppState {
  const now = new Date().toISOString();
  const role = structuredClone(DEFAULT_ROLE);
  const candidates = structuredClone(SEED_CANDIDATES);
  const baseline: Record<string, Tier> = {};
  for (const c of candidates) baseline[c.id] = assess(c, role, DEFAULT_CONFIG).tier;
  return {
    version: STATE_VERSION,
    jobDescription: SAMPLE_JOB_DESCRIPTION,
    role,
    extraction: { source: 'seed', at: null, notes: ['Preloaded fictional role. Run an extraction to regenerate criteria from the job description.'] },
    config: structuredClone(DEFAULT_CONFIG),
    market: structuredClone(DEFAULT_MARKET),
    candidates,
    overlays: Object.fromEntries(candidates.map((c) => [c.id, emptyOverlay()])),
    calibrationBaseline: baseline,
    audit: [
      { id: 'a0', ts: now, actor: 'System', action: 'Demo initialised', detail: 'Loaded 15 synthetic candidate profiles and a fictional Senior Backend Engineer role.' },
      { id: 'a1', ts: now, actor: 'AI (simulated)', action: 'Pre-assessment generated', detail: 'Evidence-based competency scores and mandatory-requirement checks drafted for recruiter review.' },
    ],
    calibrationSummary: {
      agreedProfile: '',
      clarifications: '',
      unrealisticExpectations: '',
      sourcingAdjustments: '',
      nextActions: '',
    },
    impact: { manualHours: 6, aiHours: 2, searchesPerMonth: 8, hourlyCost: 45 },
    actor: 'Recruiter',
    ai: { apiKey: '', model: DEFAULT_MODEL },
  };
}
