import { describe, expect, it } from 'vitest';
import { SEED_CANDIDATES } from '../data/candidates';
import { DEFAULT_CONFIG, DEFAULT_ROLE } from '../data/role';
import { assess, computeTier, matchPercentage, summariseMandatory, totalScore } from './scoring';
import type { Candidate, RoleProfile } from '../types';

const role = DEFAULT_ROLE;
const config = DEFAULT_CONFIG;
const byId = (id: string) => SEED_CANDIDATES.find((c) => c.id === id)!;

describe('scoring engine', () => {
  it('has 15 synthetic candidates and 8 competencies with max 32', () => {
    expect(SEED_CANDIDATES).toHaveLength(15);
    expect(role.competencies).toHaveLength(8);
    expect(role.competencies.length * config.maxPointsPerCompetency).toBe(32);
  });

  it('computes match percentage as total / max × 100', () => {
    expect(matchPercentage(24, 32)).toBe(75);
    expect(matchPercentage(26, 32)).toBe(81.3);
    expect(matchPercentage(0, 0)).toBe(0);
  });

  it('assigns the designed default tiers', () => {
    const tiers = Object.fromEntries(SEED_CANDIDATES.map((c) => [c.id, assess(c, role, config).tier]));
    expect(tiers).toMatchObject({
      c01: 'tier1', c02: 'tier1', c03: 'tier1', c04: 'tier1',
      c05: 'tier2', c06: 'tier2', c07: 'tier2', c08: 'tier2',
      c09: 'tier3', c10: 'tier3', c11: 'tier3', c12: 'tier3',
      c13: 'excluded', c14: 'excluded', c15: 'excluded',
    });
  });

  it('treats a candidate exactly at the threshold as eligible', () => {
    const a = assess(byId('c08'), role, config);
    expect(a.match).toBe(75);
    expect(a.tier).toBe('tier2');
  });

  it('recalculates dynamically when a score changes (recruiter correction)', () => {
    const jonas = structuredClone(byId('c06')) as Candidate;
    expect(assess(jonas, role, config).tier).toBe('tier2');
    jonas.scores.fintech.score = 3;
    jonas.mandatory.m_financial.status = 'met';
    const a = assess(jonas, role, config);
    expect(totalScore(jonas, role, config)).toBe(28);
    expect(a.tier).toBe('tier1');
  });

  it('never treats missing evidence as a confirmed mismatch', () => {
    const newReq: RoleProfile = {
      ...role,
      mandatory: [...role.mandatory, { id: 'm_new', label: 'New req', description: '', active: true }],
    };
    const s = summariseMandatory(byId('c01'), newReq);
    expect(s.unclear).toBe(1);
    expect(s.notMet).toBe(0);
    expect(assess(byId('c01'), newReq, config).tier).toBe('tier2');
  });

  it('only excludes on a confirmed mismatch, and respects the config switch', () => {
    const m = { total: 3, met: 2, unclear: 0, notMet: 1, unclearIds: [], notMetIds: ['x'] };
    expect(computeTier(90, m, config).tier).toBe('excluded');
    const lenient = { ...config, tierRules: { ...config.tierRules, excludeOnConfirmedMismatch: false } };
    expect(computeTier(90, m, lenient).tier).toBe('tier3');
  });

  it('calibration: deactivating a mandatory requirement promotes candidates', () => {
    const relaxed: RoleProfile = {
      ...role,
      mandatory: role.mandatory.map((m) => (m.id === 'm_financial' ? { ...m, active: false } : m)),
    };
    expect(assess(byId('c05'), relaxed, config).tier).toBe('tier1');
    expect(assess(byId('c08'), relaxed, config).tier).toBe('tier1');
  });

  it('applies manual tier overrides without changing the automatic tier', () => {
    const overlay = {
      tierOverride: 'tier1' as const, overrideReason: 'test', notes: '', review: 'pending' as const,
      calibration: { selected: false, decision: null, reason: '', hmFeedback: '' },
    };
    const a = assess(byId('c10'), role, config, overlay);
    expect(a.autoTier).toBe('tier3');
    expect(a.tier).toBe('tier1');
    expect(a.overridden).toBe(true);
  });

  it('does not use years of experience in scoring', () => {
    const a = structuredClone(byId('c01')) as Candidate;
    const before = assess(a, role, config);
    a.yearsOfExperience = 1;
    const after = assess(a, role, config);
    expect(after.match).toBe(before.match);
    expect(after.tier).toBe(before.tier);
  });
});
