// SIMULATED AI: drafts a calibration summary from the current structured data.
// Deterministic and local; the recruiter edits the result.
import type { AppState, CalibrationSummary } from '../types';
import { type Assessment, mandatoryBottlenecks } from './scoring';

export function draftCalibrationSummary(state: AppState, assessments: Record<string, Assessment>): CalibrationSummary {
  const list = Object.values(assessments);
  const name = (id: string) => state.candidates.find((c) => c.id === id)?.name ?? id;
  const active = state.role.mandatory.filter((m) => m.active);
  const relaxed = state.role.mandatory.filter((m) => !m.active);
  const bottlenecks = mandatoryBottlenecks(state.candidates, state.role);
  const total = state.candidates.length;
  const allMet = list.filter((a) => a.mandatory.total > 0 && a.mandatory.met === a.mandatory.total).length;
  const approved = state.candidates.filter((c) => state.overlays[c.id]?.calibration.decision === 'approved');
  const held = state.candidates.filter((c) => state.overlays[c.id]?.calibration.decision === 'hold');
  const tier1 = list.filter((a) => a.tier === 'tier1').map((a) => name(a.candidateId));
  const tier2 = list.filter((a) => a.tier === 'tier2').map((a) => name(a.candidateId));

  const agreedProfile = [
    `${state.role.seniority} ${state.role.title}.`,
    `Non-negotiable: ${active.map((m) => m.label).join('; ') || 'none'}.`,
    relaxed.length ? `Moved to nice-to-have during calibration: ${relaxed.map((m) => m.label).join('; ')}.` : '',
    approved.length ? `Reference profiles approved by the hiring manager: ${approved.map((c) => c.name).join(', ')}.` : '',
  ]
    .filter(Boolean)
    .join(' ');

  const clarifications = bottlenecks
    .filter((b) => b.unclear > 0)
    .map((b) => `• ${b.label}: ${b.unclear} candidate(s) lack evidence — agree what "good enough" evidence looks like in screening.`)
    .concat(held.map((c) => `• ${c.name}: on hold — ${state.overlays[c.id].calibration.reason || 'reason pending'}.`))
    .join('\n');

  const unrealistic: string[] = [];
  if (allMet / Math.max(1, total) < 0.4) unrealistic.push(`Only ${allMet} of ${total} identified candidates meet every mandatory requirement — the combined profile is scarce.`);
  const top = bottlenecks[0];
  if (top && top.blocked / Math.max(1, total) >= 0.4) unrealistic.push(`"${top.label}" blocks or is uncertain for ${top.blocked} of ${total} candidates.`);
  if (/\d+\+?\s*years/i.test(state.role.yearsOfExperience)) unrealistic.push('Years of experience should remain guidance; evaluate scope and ownership instead.');

  const sourcing: string[] = [];
  if (relaxed.length) sourcing.push(`Widen searches to adjacent pools now that ${relaxed.map((m) => m.label.toLowerCase()).join(', ')} is not gating (e.g. logistics, marketplaces, cloud billing).`);
  if (top && top.unclear > 0) sourcing.push(`Add a screening question to resolve "${top.label}" early.`);
  sourcing.push('Prioritise the "Adjacent: distributed systems without fintech" Boolean string for the next sourcing sprint.');

  const next: string[] = [];
  if (tier1.length) next.push(`Recruiter to approve outreach for Tier 1: ${tier1.join(', ')}.`);
  if (tier2.length) next.push(`Contact and clarify Tier 2: ${tier2.join(', ')}.`);
  next.push('Hiring manager to review updated competency definitions within 48h.');
  next.push('Re-run calibration after the first 5 screening calls.');

  return {
    agreedProfile,
    clarifications: clarifications || 'No open clarifications.',
    unrealisticExpectations: unrealistic.join('\n') || 'None identified with current data.',
    sourcingAdjustments: sourcing.join('\n'),
    nextActions: next.join('\n'),
  };
}
