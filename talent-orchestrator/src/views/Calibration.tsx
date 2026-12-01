import { useState } from 'react';
import { Badge, Button, Callout, Card, CommitInput, CommitTextarea, cx, Field, INPUT_CLS, MandatoryDot, MatchBar, Modal, PageHeader, SimulatedTag, TierBadge } from '../components/ui';
import { draftCalibrationSummary } from '../engine/calibration';
import { getScore, TIER_LABEL } from '../engine/scoring';
import { useStore } from '../store/store';
import { useUI } from '../store/ui';
import type { CalibrationDecision, Tier } from '../types';

const BAR_COLOR = ['bg-rose-400', 'bg-ink-300', 'bg-amber-400', 'bg-sky-500', 'bg-emerald-500'];
const TIER_RANK: Record<Tier, number> = { tier1: 0, tier2: 1, tier3: 2, excluded: 3 };

function DecisionModal({ target, onClose }: { target: { id: string; decision: Exclude<CalibrationDecision, null> } | null; onClose: () => void }) {
  const { state, actions } = useStore();
  const [reason, setReason] = useState('');
  if (!target) return null;
  const c = state.candidates.find((x) => x.id === target.id)!;
  const label = { approved: 'Approve', rejected: 'Reject', hold: 'Place on hold' }[target.decision];
  return (
    <Modal
      open
      onClose={onClose}
      title={`${label} · ${c.name}`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={target.decision === 'rejected' ? 'danger' : 'primary'}
            disabled={reason.trim().length < 5}
            onClick={() => {
              actions.setCalibrationDecision(target.id, target.decision, reason.trim());
              setReason('');
              onClose();
            }}
          >
            Record decision
          </Button>
        </>
      }
    >
      <p className="text-xs text-ink-500">Record why — the reason is stored in the audit log and the calibration summary. {target.decision === 'rejected' && 'A calibration rejection does not contact or notify the candidate.'}</p>
      <textarea className={INPUT_CLS} rows={3} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Strong distributed systems; payments domain can be learned within 3 months." />
    </Modal>
  );
}

function RelaxModal({ reqId, onClose }: { reqId: string | null; onClose: () => void }) {
  const { state, actions } = useStore();
  const [reason, setReason] = useState('');
  const req = state.role.mandatory.find((m) => m.id === reqId);
  if (!req) return null;
  return (
    <Modal
      open
      onClose={onClose}
      title={`${req.active ? 'Relax' : 'Re-activate'} requirement`}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={reason.trim().length < 5}
            onClick={() => {
              actions.updateMandatory(req.id, { active: !req.active }, reason.trim());
              setReason('');
              onClose();
            }}
          >
            Confirm & recalculate
          </Button>
        </>
      }
    >
      <p className="text-xs text-ink-500">
        <b>{req.label}</b> will {req.active ? 'become a nice-to-have and stop gating tiers' : 'become mandatory again'}. Rankings recalculate immediately.
      </p>
      <textarea className={INPUT_CLS} rows={3} autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why did the hiring manager agree to this change?" />
    </Modal>
  );
}

export function Calibration() {
  const { state, actions, assessments } = useStore();
  const { setOpenCandidate, highlight, notify } = useUI();
  const [decision, setDecision] = useState<{ id: string; decision: Exclude<CalibrationDecision, null> } | null>(null);
  const [relax, setRelax] = useState<string | null>(null);
  const [newReq, setNewReq] = useState('');
  const max = state.config.maxPointsPerCompetency;

  const ranked = [...state.candidates].sort((a, b) => TIER_RANK[assessments[a.id].tier] - TIER_RANK[assessments[b.id].tier] || assessments[b.id].match - assessments[a.id].match);
  const selected = ranked.filter((c) => state.overlays[c.id].calibration.selected);
  const moved = state.candidates.filter((c) => state.calibrationBaseline[c.id] && state.calibrationBaseline[c.id] !== assessments[c.id].tier);
  const decided = selected.filter((c) => state.overlays[c.id].calibration.decision).length;

  return (
    <div>
      <PageHeader
        eyebrow="Step 5 · Hiring Manager Calibration"
        title="Calibration Workspace"
        description="A shared framework for recruiter and hiring manager: compare evidence, challenge requirements, record decisions with reasons, and see rankings recalculate live."
        actions={
          <Badge tone={state.actor === 'Hiring Manager' ? 'violet' : 'slate'}>
            Acting as: {state.actor}
          </Badge>
        }
      />

      <div className="grid gap-4 xl:grid-cols-4">
        {/* Selection + live ranking */}
        <Card title="Live ranking" subtitle={`${selected.length} selected · ${decided} decided · ${moved.length} moved since baseline`} className="xl:col-span-1">
          <ul className="-mx-2 max-h-[560px] space-y-0.5 overflow-y-auto">
            {ranked.map((c) => {
              const a = assessments[c.id];
              const o = state.overlays[c.id];
              const base = state.calibrationBaseline[c.id];
              const delta = base ? TIER_RANK[base] - TIER_RANK[a.tier] : 0;
              return (
                <li key={c.id} className={cx('flex items-center gap-2 rounded-md px-2 py-1.5', o.calibration.selected && 'bg-ink-50')}>
                  <input type="checkbox" checked={o.calibration.selected} onChange={() => actions.toggleCalibration(c.id)} aria-label={`Select ${c.name}`} />
                  <button className="min-w-0 flex-1 text-left" onClick={() => setOpenCandidate(c.id)}>
                    <div className="truncate text-sm">{c.name}</div>
                    <div className="text-[11px] tabular-nums text-ink-400">{a.match}%</div>
                  </button>
                  {delta !== 0 && (
                    <span className={cx('text-[11px] font-semibold', delta > 0 ? 'text-emerald-600' : 'text-rose-600')} title={`Was ${TIER_LABEL[base]}`}>
                      {delta > 0 ? '▲' : '▼'}
                    </span>
                  )}
                  <TierBadge tier={a.tier} />
                </li>
              );
            })}
          </ul>
          <Button size="sm" variant="ghost" className="mt-3 w-full" onClick={actions.snapshotBaseline}>
            Capture current ranking as baseline
          </Button>
        </Card>

        {/* Comparison */}
        <div className={cx('space-y-4 xl:col-span-3', highlight === 'compare' && 'demo-highlight')}>
          <Card title="Side-by-side comparison" subtitle="Select candidates in the live ranking to compare. Hiring manager feedback and decisions are captured per candidate.">
            {selected.length === 0 ? (
              <p className="text-sm text-ink-400">Select up to 4 candidates in the live ranking to compare their evidence.</p>
            ) : (
              <div className="-mx-5 -my-5 overflow-x-auto p-5">
                <div className="grid auto-cols-[minmax(260px,1fr)] grid-flow-col gap-3">
                  {selected.slice(0, 4).map((c) => {
                    const a = assessments[c.id];
                    const o = state.overlays[c.id];
                    return (
                      <div key={c.id} className="flex flex-col rounded-lg border border-ink-200 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <button className="text-left" onClick={() => setOpenCandidate(c.id)}>
                            <div className="font-semibold hover:underline">{c.name}</div>
                            <div className="text-xs text-ink-500">{c.currentTitle}</div>
                            <div className="text-[11px] text-ink-400">{c.currentCompany}</div>
                          </button>
                          <button className="text-ink-300 hover:text-ink-600" onClick={() => actions.toggleCalibration(c.id, false)} aria-label="Remove from comparison">
                            ✕
                          </button>
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <TierBadge tier={a.tier} overridden={a.overridden} />
                          <MatchBar match={a.match} threshold={state.config.outreachThreshold} />
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1">
                          {state.role.mandatory
                            .filter((m) => m.active)
                            .map((m) => (
                              <span key={m.id} className="flex items-center gap-1 text-[11px] text-ink-500">
                                <MandatoryDot status={c.mandatory[m.id]?.status ?? 'unclear'} title={`${m.label}: ${c.mandatory[m.id]?.evidence ?? ''}`} />
                              </span>
                            ))}
                        </div>
                        <div className="mt-3 space-y-1">
                          {state.role.competencies.map((comp) => {
                            const s = getScore(c, comp.id, state.config);
                            return (
                              <div key={comp.id} className="flex items-center gap-2" title={s.evidence}>
                                <span className="w-28 truncate text-[11px] text-ink-500">{comp.name}</span>
                                <div className="flex flex-1 gap-0.5">
                                  {Array.from({ length: max }, (_, i) => (
                                    <span key={i} className={cx('h-2 flex-1 rounded-sm', i < s.score ? BAR_COLOR[Math.min(4, Math.round((s.score / max) * 4))] : 'bg-ink-100')} />
                                  ))}
                                </div>
                                <span className="w-3 text-right text-[11px] tabular-nums">{s.score}</span>
                              </div>
                            );
                          })}
                        </div>
                        <div className="mt-3 text-xs">
                          <div className="font-medium text-ink-700">Strengths</div>
                          <ul className="text-ink-600">{c.strengths.slice(0, 2).map((s) => <li key={s}>+ {s}</li>)}</ul>
                          <div className="mt-2 font-medium text-ink-700">Gaps</div>
                          <ul className="text-ink-600">{c.gaps.slice(0, 2).map((s) => <li key={s}>– {s}</li>)}</ul>
                          <div className="mt-2 font-medium text-ink-700">Key clarification</div>
                          <p className="text-ink-600">{a.keyGap}</p>
                        </div>
                        <div className="mt-3">
                          <div className="mb-1 text-[11px] font-medium text-ink-500">Hiring manager feedback</div>
                          <CommitTextarea rows={2} className="text-xs" value={o.calibration.hmFeedback} placeholder="What does the HM think?" onCommit={(v) => actions.setHmFeedback(c.id, v)} />
                        </div>
                        <div className="mt-auto pt-3">
                          {o.calibration.decision && (
                            <div className="mb-2 rounded-md bg-ink-50 px-2 py-1.5 text-[11px] text-ink-600">
                              <b className="capitalize">{o.calibration.decision === 'hold' ? 'On hold' : o.calibration.decision}</b>: {o.calibration.reason}
                            </div>
                          )}
                          <div className="flex gap-1.5">
                            <Button size="sm" variant={o.calibration.decision === 'approved' ? 'success' : 'secondary'} className="flex-1" onClick={() => setDecision({ id: c.id, decision: 'approved' })}>
                              Approve
                            </Button>
                            <Button size="sm" variant={o.calibration.decision === 'hold' ? 'primary' : 'secondary'} className="flex-1" onClick={() => setDecision({ id: c.id, decision: 'hold' })}>
                              Hold
                            </Button>
                            <Button size="sm" variant="danger" className={cx('flex-1', o.calibration.decision === 'rejected' && 'bg-rose-50')} onClick={() => setDecision({ id: c.id, decision: 'rejected' })}>
                              Reject
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {selected.length > 4 && <p className="mt-3 text-xs text-ink-400">Showing the first 4 of {selected.length} selected candidates (ordered by ranking).</p>}
              </div>
            )}
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className={cx(highlight === 'requirements' && 'demo-highlight')} title="Challenge & clarify requirements" subtitle="Changes recalculate every candidate immediately">
              <div className="space-y-2">
                {state.role.mandatory.map((m) => {
                  const blocked = state.candidates.filter((c) => (c.mandatory[m.id]?.status ?? 'unclear') !== 'met').length;
                  return (
                    <div key={m.id} className={cx('rounded-lg border border-ink-200 p-3', !m.active && 'bg-ink-50')}>
                      <div className="flex items-center justify-between gap-2">
                        <CommitInput className="h-8 py-1 text-sm font-medium" value={m.label} onCommit={(v) => actions.updateMandatory(m.id, { label: v })} />
                        <Button size="sm" variant={m.active ? 'secondary' : 'primary'} onClick={() => setRelax(m.id)}>
                          {m.active ? 'Relax' : 'Re-activate'}
                        </Button>
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-[11px] text-ink-500">
                        {m.active ? <Badge tone="slate">Mandatory · gating</Badge> : <Badge tone="amber">Nice-to-have · not gating</Badge>}
                        {blocked} of {state.candidates.length} candidates not confirmed
                      </div>
                    </div>
                  );
                })}
                <div className="flex gap-2">
                  <input className={cx(INPUT_CLS, 'h-8 py-1 text-xs')} placeholder="New mandatory requirement…" value={newReq} onChange={(e) => setNewReq(e.target.value)} />
                  <Button
                    size="sm"
                    onClick={() => {
                      if (!newReq.trim()) return;
                      actions.addMandatory(newReq.trim(), newReq.trim());
                      setNewReq('');
                      notify('Requirement added — every candidate starts as "needs clarification", not as a failure.');
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
              <div className="mt-4 border-t border-ink-100 pt-3">
                <div className="mb-2 text-xs font-semibold text-ink-600">Calibration questions</div>
                <ul className="space-y-1 text-xs text-ink-600">
                  {state.role.calibrationQuestions.map((q) => (
                    <li key={q}>? {q}</li>
                  ))}
                </ul>
              </div>
            </Card>

            <Card title="Competency definitions" subtitle="Adjust what 'good' means for this team">
              <div className="space-y-2">
                {state.role.competencies.map((c) => (
                  <div key={c.id} className="rounded-lg border border-ink-100 p-2.5">
                    <CommitInput className="h-7 py-0.5 text-xs font-medium" value={c.name} onCommit={(v) => actions.updateCompetency(c.id, { name: v })} />
                    <CommitTextarea rows={2} className="mt-1.5 text-[11px]" value={c.lookingFor} onCommit={(v) => actions.updateCompetency(c.id, { lookingFor: v })} />
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card
            className={cx(highlight === 'summary' && 'demo-highlight')}
            title="Calibration summary"
            subtitle="Shared output of the session — edit freely"
            actions={
              <>
                <SimulatedTag />
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    actions.updateSummary(draftCalibrationSummary(state, assessments));
                    notify('Calibration summary drafted from current data (simulated). Review and edit.');
                  }}
                >
                  Draft from current data
                </Button>
              </>
            }
          >
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Agreed target profile" className="md:col-span-2">
                <CommitTextarea rows={3} value={state.calibrationSummary.agreedProfile} onCommit={(v) => actions.updateSummary({ agreedProfile: v })} />
              </Field>
              <Field label="Requirements that need clarification">
                <CommitTextarea rows={4} value={state.calibrationSummary.clarifications} onCommit={(v) => actions.updateSummary({ clarifications: v })} />
              </Field>
              <Field label="Potentially unrealistic expectations">
                <CommitTextarea rows={4} value={state.calibrationSummary.unrealisticExpectations} onCommit={(v) => actions.updateSummary({ unrealisticExpectations: v })} />
              </Field>
              <Field label="Recommended sourcing adjustments">
                <CommitTextarea rows={4} value={state.calibrationSummary.sourcingAdjustments} onCommit={(v) => actions.updateSummary({ sourcingAdjustments: v })} />
              </Field>
              <Field label="Next actions">
                <CommitTextarea rows={4} value={state.calibrationSummary.nextActions} onCommit={(v) => actions.updateSummary({ nextActions: v })} />
              </Field>
            </div>
          </Card>
          <Callout tone="neutral">Calibration decisions record the hiring manager's view for the shortlist. They do not contact candidates, and any final hiring decision remains a human process outside this tool.</Callout>
        </div>
      </div>
      <DecisionModal target={decision} onClose={() => setDecision(null)} />
      <RelaxModal reqId={relax} onClose={() => setRelax(null)} />
    </div>
  );
}
