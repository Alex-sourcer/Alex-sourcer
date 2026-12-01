import { useEffect, useState } from 'react';
import { getScore, TIER_LABEL, TIER_STATUS } from '../engine/scoring';
import { REVIEW_LABEL, useStore } from '../store/store';
import { useUI } from '../store/ui';
import type { Confidence, MandatoryStatus, ReviewStatus, Tier } from '../types';
import {
  Badge,
  Button,
  CommitTextarea,
  ConfidenceTag,
  cx,
  INPUT_CLS,
  MANDATORY_STYLE,
  MandatoryDot,
  MatchBar,
  Modal,
  scoreStyle,
  SimulatedTag,
  SyntheticTag,
  TierBadge,
} from './ui';

export function OverrideModal({ candidateId, open, onClose, initialTier }: { candidateId: string; open: boolean; onClose: () => void; initialTier?: Tier }) {
  const { state, actions, assessments } = useStore();
  const a = assessments[candidateId];
  const [tier, setTier] = useState<Tier>(initialTier ?? a?.tier ?? 'tier3');
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (open) {
      setTier(initialTier ?? a?.tier ?? 'tier3');
      setReason(state.overlays[candidateId]?.overrideReason ?? '');
    }
  }, [open, initialTier, a?.tier, candidateId, state.overlays]);
  if (!a) return null;
  const name = state.candidates.find((c) => c.id === candidateId)?.name;
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Manual tier override · ${name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={tier !== a.autoTier && reason.trim().length < 5}
            onClick={() => {
              actions.setTierOverride(candidateId, tier === a.autoTier ? null : tier, reason.trim());
              onClose();
            }}
          >
            Save override
          </Button>
        </>
      }
    >
      <p className="text-xs text-ink-500">
        Automatic tier: <TierBadge tier={a.autoTier} />. Overrides are recorded in the audit log and never change the underlying scores.
      </p>
      <div className="grid grid-cols-2 gap-2">
        {(['tier1', 'tier2', 'tier3', 'excluded'] as Tier[]).map((t) => (
          <button key={t} onClick={() => setTier(t)} className={cx('rounded-lg border px-3 py-2 text-left text-xs', tier === t ? 'border-ink-900 bg-ink-50' : 'border-ink-200 hover:bg-ink-50')}>
            <div className="font-semibold">{TIER_LABEL[t]}</div>
            <div className="text-ink-500">{TIER_STATUS[t]}</div>
          </button>
        ))}
      </div>
      {tier !== a.autoTier && (
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-ink-600">Reason (required)</span>
          <textarea className={INPUT_CLS} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Screening call confirmed ledger experience not visible on profile." />
        </label>
      )}
    </Modal>
  );
}

const REVIEW_ACTIONS: { id: ReviewStatus; label: string; variant: 'success' | 'secondary' | 'danger' | 'ghost' }[] = [
  { id: 'approved_outreach', label: 'Approve outreach', variant: 'success' },
  { id: 'on_hold', label: 'Put on hold', variant: 'secondary' },
  { id: 'exploratory', label: 'Mark exploratory', variant: 'secondary' },
  { id: 'approved_exclusion', label: 'Confirm exclusion', variant: 'danger' },
];

export function CandidateDrawer() {
  const { openCandidate, setOpenCandidate, notify } = useUI();
  const { state, actions, assessments } = useStore();
  const [overrideOpen, setOverrideOpen] = useState(false);
  const c = state.candidates.find((x) => x.id === openCandidate);

  useEffect(() => {
    if (!openCandidate) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && !overrideOpen && setOpenCandidate(null);
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [openCandidate, overrideOpen, setOpenCandidate]);

  if (!c) return null;
  const a = assessments[c.id];
  const o = state.overlays[c.id];
  const max = state.config.maxPointsPerCompetency;
  const history = state.audit.filter((e) => e.candidateId === c.id).slice(0, 12);

  const review = (r: ReviewStatus) => {
    const err = actions.setReview(c.id, r);
    if (err) notify(err);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-ink-900/20 backdrop-blur-[1px]" onClick={() => setOpenCandidate(null)} />
      <aside className="drawer-in relative flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-ink-200 bg-white shadow-2xl">
        {/* Header */}
        <div className="border-b border-ink-100 px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight">{c.name}</h2>
                <SyntheticTag />
              </div>
              <p className="mt-0.5 text-sm text-ink-500">
                {c.currentTitle} · {c.currentCompany} <span className="text-ink-400">({c.companyDescriptor})</span>
              </p>
              <p className="text-xs text-ink-400">
                {c.location} · {c.yearsOfExperience} yrs (context only, not scored) · {c.archetype}
              </p>
            </div>
            <Button variant="ghost" onClick={() => setOpenCandidate(null)} aria-label="Close">
              ✕
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <TierBadge tier={a.tier} overridden={a.overridden} withStatus />
            <MatchBar match={a.match} threshold={state.config.outreachThreshold} />
            <span className="text-xs tabular-nums text-ink-500">
              {a.total}/{a.max} pts
            </span>
            <Badge tone={a.uncertainty.level === 'High' ? 'red' : a.uncertainty.level === 'Medium' ? 'amber' : 'green'} title={`${a.uncertainty.noEvidence} competencies without evidence · ${a.uncertainty.lowConfidence} low-confidence scores`}>
              {a.uncertainty.level} uncertainty
            </Badge>
            <Badge tone="slate">{REVIEW_LABEL[o.review]}</Badge>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Reasoning */}
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Why this tier</h3>
            <div className="rounded-lg border border-ink-200 bg-ink-50/60 p-4 text-sm">
              <ul className="space-y-1 text-ink-700">
                {a.reasons.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
              {a.overridden && (
                <p className="mt-2 rounded-md bg-white px-3 py-2 text-xs text-ink-600 ring-1 ring-ink-200">
                  <b>Manual override:</b> automatic tier was {TIER_LABEL[a.autoTier]}. Reason: {o.overrideReason}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink-200 pt-3 text-xs">
                <span className="font-medium text-ink-600">Recommended next action:</span>
                <span className="text-ink-800">{a.nextAction}</span>
              </div>
              <div className="mt-1 text-xs text-ink-500">Key gap / clarification: {a.keyGap}</div>
            </div>
          </section>

          {/* Human approval */}
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Recruiter decision (required before outreach or exclusion)</h3>
            <div className="flex flex-wrap gap-2">
              {REVIEW_ACTIONS.map((r) => (
                <Button key={r.id} size="sm" variant={o.review === r.id ? 'primary' : r.variant} onClick={() => review(r.id)}>
                  {o.review === r.id ? '✓ ' : ''}
                  {r.label}
                </Button>
              ))}
              {o.review !== 'pending' && (
                <Button size="sm" variant="ghost" onClick={() => review('pending')}>
                  Reset to pending
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setOverrideOpen(true)}>
                Override tier…
              </Button>
            </div>
            <p className="mt-2 text-[11px] text-ink-400">The system never sends messages or rejects candidates automatically. Exploratory slots used: {Object.values(state.overlays).filter((x) => x.review === 'exploratory').length}/{state.config.maxExploratory}.</p>
          </section>

          {/* Mandatory */}
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Mandatory requirements</h3>
            <div className="space-y-2">
              {state.role.mandatory.map((req) => {
                const m = c.mandatory[req.id] ?? { status: 'unclear' as MandatoryStatus, evidence: 'No evidence recorded yet.' };
                return (
                  <div key={req.id} className={cx('rounded-lg border border-ink-200 p-3', !req.active && 'opacity-50')}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <MandatoryDot status={m.status} />
                        {req.label}
                        {!req.active && <Badge>relaxed — not gating</Badge>}
                      </div>
                      <div className="flex gap-1">
                        {(['met', 'unclear', 'not_met'] as MandatoryStatus[]).map((s) => (
                          <button
                            key={s}
                            onClick={() => m.status !== s && actions.setMandatoryStatus(c.id, req.id, s)}
                            className={cx('rounded-md px-2 py-1 text-[11px] font-medium ring-1 ring-inset', m.status === s ? 'bg-ink-900 text-white ring-ink-900' : 'text-ink-600 ring-ink-200 hover:bg-ink-50')}
                          >
                            {MANDATORY_STYLE[s].label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <CommitTextarea rows={1} className="mt-2 text-xs" value={m.evidence} onCommit={(v) => actions.setMandatoryEvidence(c.id, req.id, v)} />
                  </div>
                );
              })}
            </div>
          </section>

          {/* Competencies */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink-400">Competency scores & evidence</h3>
              <SimulatedTag />
            </div>
            <div className="space-y-2">
              {state.role.competencies.map((comp) => {
                const s = getScore(c, comp.id, state.config);
                return (
                  <div key={comp.id} className="rounded-lg border border-ink-200 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-medium">{comp.name}</div>
                      <div className="flex items-center gap-2">
                        <select
                          className="h-7 rounded-md border border-ink-200 bg-white px-1.5 text-xs"
                          value={s.confidence}
                          onChange={(e) => actions.setConfidence(c.id, comp.id, e.target.value as Confidence)}
                          aria-label="Confidence"
                        >
                          <option value="high">High confidence</option>
                          <option value="medium">Medium confidence</option>
                          <option value="low">Low confidence</option>
                        </select>
                        <div className="flex gap-0.5">
                          {Array.from({ length: max + 1 }, (_, i) => i).map((n) => (
                            <button
                              key={n}
                              onClick={() => n !== s.score && actions.setScore(c.id, comp.id, n)}
                              className={cx('h-7 w-7 rounded-md text-xs font-semibold transition', n === s.score ? scoreStyle(n, max) + ' ring-2 ring-ink-900/70' : 'text-ink-400 ring-1 ring-inset ring-ink-200 hover:bg-ink-50')}
                              title={n === 0 ? 'Confirmed mismatch' : n === 1 ? 'No evidence' : undefined}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <CommitTextarea rows={1} className="mt-2 text-xs" value={s.evidence} onCommit={(v) => actions.setEvidence(c.id, comp.id, v)} />
                    {s.score === 1 && <p className="mt-1 text-[11px] text-ink-400">Score 1 = no evidence available. This is uncertainty, not a demonstrated weakness.</p>}
                    {s.confidence === 'low' && s.score !== 1 && (
                      <div className="mt-1">
                        <ConfidenceTag c="low" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Profile */}
          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Strengths</h3>
              <ul className="space-y-1 text-sm text-ink-700">{c.strengths.map((s) => <li key={s}>+ {s}</li>)}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Potential gaps</h3>
              <ul className="space-y-1 text-sm text-ink-700">{c.gaps.map((s) => <li key={s}>– {s}</li>)}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Risks / flags</h3>
              <ul className="space-y-1 text-sm text-ink-700">{c.risks.map((s) => <li key={s}>⚑ {s}</li>)}</ul>
            </div>
            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Clarification questions</h3>
              <ul className="space-y-1 text-sm text-ink-700">{c.clarificationQuestions.map((s) => <li key={s}>? {s}</li>)}</ul>
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Background & evidence sources</h3>
            <p className="text-sm leading-relaxed text-ink-700">{c.background}</p>
            <p className="mt-2 text-sm text-ink-700">
              <span className="font-medium">Scope:</span> {c.scope}
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {c.skills.map((s) => (
                <Badge key={s} tone="slate">
                  {s}
                </Badge>
              ))}
            </div>
            <ul className="mt-3 space-y-1 text-xs text-ink-500">
              {c.evidence.map((e) => (
                <li key={e}>▸ {e}</li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-ink-400">Evidence completeness: {c.evidenceCompleteness}. All sources are synthetic; no real profiles or links are used.</p>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Recruiter notes</h3>
            <CommitTextarea rows={3} value={o.notes} placeholder="Add context from screening, references or hiring manager input…" onCommit={(v) => actions.setNotes(c.id, v)} />
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink-400">Audit history</h3>
            {history.length === 0 ? (
              <p className="text-xs text-ink-400">No changes recorded for this candidate yet.</p>
            ) : (
              <ol className="space-y-1.5 border-l border-ink-200 pl-4">
                {history.map((h) => (
                  <li key={h.id} className="text-xs">
                    <span className="text-ink-400">{new Date(h.ts).toLocaleString()}</span> · <span className="font-medium">{h.actor}</span> · {h.action}
                    <div className="text-ink-500">{h.detail}</div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </aside>
      <OverrideModal candidateId={c.id} open={overrideOpen} onClose={() => setOverrideOpen(false)} />
    </div>
  );
}
