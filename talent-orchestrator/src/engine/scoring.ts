// Scoring engine — pure, deterministic functions. No UI, no storage.
// Scores and tiers are DECISION SUPPORT, not definitive judgements of ability.
// Deliberately NOT used as inputs: years of experience, company prestige, location,
// name or any personal attribute. Only evidence-based competency scores and
// mandatory-requirement assessments feed the calculation.
import type {
  Candidate,
  CompetencyScore,
  MandatoryRequirement,
  MandatoryStatus,
  RecruiterOverlay,
  RoleProfile,
  ScoringConfig,
  Tier,
} from '../types';

export const TIER_LABEL: Record<Tier, string> = {
  tier1: 'Tier 1',
  tier2: 'Tier 2',
  tier3: 'Tier 3',
  excluded: 'Excluded',
};

export const TIER_STATUS: Record<Tier, string> = {
  tier1: 'Contact now',
  tier2: 'Contact and clarify',
  tier3: 'On hold',
  excluded: 'Do not contact',
};

export const MISSING_SCORE: CompetencyScore = {
  score: 1,
  confidence: 'low',
  evidence: 'No evidence recorded for this competency yet (treated as "No evidence", not as a mismatch).',
};

export function getScore(c: Candidate, competencyId: string, config: ScoringConfig): CompetencyScore {
  const s = c.scores[competencyId] ?? MISSING_SCORE;
  const clamped = Math.max(0, Math.min(config.maxPointsPerCompetency, s.score));
  return clamped === s.score ? s : { ...s, score: clamped };
}

export function maxScore(role: RoleProfile, config: ScoringConfig): number {
  return role.competencies.length * config.maxPointsPerCompetency;
}

export function totalScore(c: Candidate, role: RoleProfile, config: ScoringConfig): number {
  return role.competencies.reduce((sum, comp) => sum + getScore(c, comp.id, config).score, 0);
}

/** Match percentage = Total score / Maximum possible score × 100 */
export function matchPercentage(total: number, max: number): number {
  if (max <= 0) return 0;
  return Math.round((total / max) * 1000) / 10;
}

export function mandatoryStatus(c: Candidate, req: MandatoryRequirement): MandatoryStatus {
  // A requirement added later (e.g. during calibration) has no evidence yet → "unclear", never "not met".
  return c.mandatory[req.id]?.status ?? 'unclear';
}

export interface MandatorySummary {
  total: number;
  met: number;
  unclear: number;
  notMet: number;
  unclearIds: string[];
  notMetIds: string[];
}

export function summariseMandatory(c: Candidate, role: RoleProfile): MandatorySummary {
  const active = role.mandatory.filter((m) => m.active);
  const s: MandatorySummary = { total: active.length, met: 0, unclear: 0, notMet: 0, unclearIds: [], notMetIds: [] };
  for (const req of active) {
    const st = mandatoryStatus(c, req);
    if (st === 'met') s.met++;
    else if (st === 'unclear') {
      s.unclear++;
      s.unclearIds.push(req.id);
    } else {
      s.notMet++;
      s.notMetIds.push(req.id);
    }
  }
  return s;
}

export function computeTier(match: number, m: MandatorySummary, config: ScoringConfig): { tier: Tier; reasons: string[] } {
  const r = config.tierRules;
  const reasons: string[] = [];
  if (m.notMet > 0 && r.excludeOnConfirmedMismatch) {
    reasons.push(`${m.notMet} mandatory requirement(s) confirmed as not met by evidence.`);
    reasons.push('Suggested exclusion — requires recruiter review before it takes effect.');
    return { tier: 'excluded', reasons };
  }
  const allMet = m.met === m.total;
  if (match >= r.tier1MinMatch && (!r.tier1RequireAllMandatory || allMet) && m.notMet === 0) {
    reasons.push(`Match ${match}% ≥ Tier 1 threshold ${r.tier1MinMatch}%.`);
    reasons.push(r.tier1RequireAllMandatory ? `All ${m.total} mandatory requirements met.` : 'Mandatory requirements not required for Tier 1 under current rules.');
    return { tier: 'tier1', reasons };
  }
  if (match >= r.tier2MinMatch && m.notMet === 0 && m.unclear <= r.tier2MaxUnclear) {
    reasons.push(`Match ${match}% ≥ Tier 2 threshold ${r.tier2MinMatch}%.`);
    reasons.push(`${m.met}/${m.total} mandatory met; ${m.unclear} require clarification (max allowed ${r.tier2MaxUnclear}).`);
    return { tier: 'tier2', reasons };
  }
  if (match < r.tier2MinMatch) reasons.push(`Match ${match}% is below the outreach threshold (${r.tier2MinMatch}%).`);
  if (m.unclear > r.tier2MaxUnclear) reasons.push(`${m.unclear} mandatory requirements need clarification (substantial uncertainty).`);
  if (m.notMet > 0) reasons.push(`${m.notMet} mandatory requirement(s) not met; automatic exclusion is disabled in configuration.`);
  return { tier: 'tier3', reasons };
}

export type UncertaintyLevel = 'Low' | 'Medium' | 'High';

export function uncertainty(c: Candidate, role: RoleProfile, config: ScoringConfig, m: MandatorySummary): { level: UncertaintyLevel; noEvidence: number; lowConfidence: number } {
  let noEvidence = 0;
  let lowConfidence = 0;
  for (const comp of role.competencies) {
    const s = getScore(c, comp.id, config);
    if (s.score === 1) noEvidence++;
    if (s.confidence === 'low') lowConfidence++;
  }
  const n = Math.max(1, role.competencies.length);
  const ratio = (noEvidence + lowConfidence) / (2 * n) + m.unclear * 0.1;
  const level: UncertaintyLevel = ratio >= 0.35 ? 'High' : ratio >= 0.15 ? 'Medium' : 'Low';
  return { level, noEvidence, lowConfidence };
}

export interface Assessment {
  candidateId: string;
  total: number;
  max: number;
  match: number;
  mandatory: MandatorySummary;
  autoTier: Tier;
  tier: Tier;
  overridden: boolean;
  reasons: string[];
  status: string;
  keyGap: string;
  nextAction: string;
  uncertainty: ReturnType<typeof uncertainty>;
  weakest: { id: string; name: string; score: number }[];
}

export function keyGap(c: Candidate, role: RoleProfile, config: ScoringConfig, m: MandatorySummary): string {
  const firstNotMet = role.mandatory.find((r) => m.notMetIds.includes(r.id));
  if (firstNotMet) return `Not met: ${firstNotMet.label}`;
  const firstUnclear = role.mandatory.find((r) => m.unclearIds.includes(r.id));
  if (firstUnclear) return `Clarify: ${firstUnclear.label}`;
  let worst: { name: string; score: number } | null = null;
  for (const comp of role.competencies) {
    const s = getScore(c, comp.id, config).score;
    if (!worst || s < worst.score) worst = { name: comp.name, score: s };
  }
  return worst ? `Lowest: ${worst.name} (${worst.score}/${config.maxPointsPerCompetency})` : '—';
}

export function nextAction(tier: Tier, overlay: RecruiterOverlay | undefined, m: MandatorySummary): string {
  const review = overlay?.review ?? 'pending';
  if (review === 'approved_outreach') return 'Approved — prepare personalised outreach (manual send).';
  if (review === 'approved_exclusion') return 'Exclusion confirmed by recruiter — no contact.';
  if (review === 'exploratory') return 'Exploratory — discuss with hiring manager before contact.';
  if (review === 'on_hold') return 'On hold — revisit after calibration.';
  switch (tier) {
    case 'tier1':
      return 'Recruiter to approve outreach.';
    case 'tier2':
      return m.unclear > 0 ? 'Approve outreach and clarify open requirement in first call.' : 'Approve outreach; validate gaps in screening.';
    case 'tier3':
      return 'Hold; gather more evidence or revisit after calibration.';
    case 'excluded':
      return 'Recruiter to confirm exclusion (or mark exploratory).';
  }
}

export function assess(c: Candidate, role: RoleProfile, config: ScoringConfig, overlay?: RecruiterOverlay): Assessment {
  const total = totalScore(c, role, config);
  const max = maxScore(role, config);
  const match = matchPercentage(total, max);
  const m = summariseMandatory(c, role);
  const { tier: autoTier, reasons } = computeTier(match, m, config);
  const tier = overlay?.tierOverride ?? autoTier;
  const weakest = role.competencies
    .map((comp) => ({ id: comp.id, name: comp.name, score: getScore(c, comp.id, config).score }))
    .sort((a, b) => a.score - b.score)
    .slice(0, 3);
  return {
    candidateId: c.id,
    total,
    max,
    match,
    mandatory: m,
    autoTier,
    tier,
    overridden: !!overlay?.tierOverride && overlay.tierOverride !== autoTier,
    reasons,
    status: TIER_STATUS[tier],
    keyGap: keyGap(c, role, config, m),
    nextAction: nextAction(tier, overlay, m),
    uncertainty: uncertainty(c, role, config, m),
    weakest,
  };
}

// ---------- Aggregations for the dashboard ----------

export function competencyGaps(candidates: Candidate[], role: RoleProfile, config: ScoringConfig, assessments: Assessment[]) {
  const considered = candidates.filter((c) => assessments.find((a) => a.candidateId === c.id)?.tier !== 'excluded');
  return role.competencies
    .map((comp) => {
      let weak = 0;
      let noEvidence = 0;
      let sum = 0;
      for (const c of considered) {
        const s = getScore(c, comp.id, config).score;
        sum += s;
        if (s <= 2) weak++;
        if (s === 1) noEvidence++;
      }
      return { id: comp.id, name: comp.name, weak, noEvidence, avg: considered.length ? sum / considered.length : 0 };
    })
    .sort((a, b) => b.weak - a.weak || a.avg - b.avg);
}

export function mandatoryBottlenecks(candidates: Candidate[], role: RoleProfile) {
  return role.mandatory
    .filter((r) => r.active)
    .map((req) => {
      let unclear = 0;
      let notMet = 0;
      for (const c of candidates) {
        const st = mandatoryStatus(c, req);
        if (st === 'unclear') unclear++;
        if (st === 'not_met') notMet++;
      }
      return { id: req.id, label: req.label, unclear, notMet, blocked: unclear + notMet };
    })
    .sort((a, b) => b.blocked - a.blocked);
}
