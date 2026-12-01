import { competencyGaps, mandatoryBottlenecks, TIER_LABEL, TIER_STATUS } from '../engine/scoring';
import { useStore } from '../store/store';
import { useUI } from '../store/ui';
import type { Tier } from '../types';
import { Badge, Bar, Callout, Card, CommitInput, cx, Field, PageHeader, Stat, TIER_STYLE } from '../components/ui';

const TIERS: Tier[] = ['tier1', 'tier2', 'tier3', 'excluded'];

export function ImpactCalculator() {
  const { state, actions } = useStore();
  const { highlight } = useUI();
  const { manualHours, aiHours, searchesPerMonth, hourlyCost } = state.impact;
  const saved = Math.max(0, manualHours - aiHours);
  const monthly = saved * searchesPerMonth;
  const yearly = monthly * 12;
  const pct = manualHours > 0 ? Math.round((saved / manualHours) * 100) : 0;
  const num = (v: string) => Math.max(0, Number(v.replace(',', '.')) || 0);
  return (
    <Card id="impact-calculator" className={cx(highlight === 'impact' && 'demo-highlight')} title="Business impact calculator" subtitle="Editable assumptions — estimates, not measured business results." actions={<Badge tone="amber">Estimate</Badge>}>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Manual prep (h / search)">
          <CommitInput type="number" value={manualHours} onCommit={(v) => actions.updateImpact({ manualHours: num(v) })} />
        </Field>
        <Field label="AI-assisted prep (h / search)">
          <CommitInput type="number" value={aiHours} onCommit={(v) => actions.updateImpact({ aiHours: num(v) })} />
        </Field>
        <Field label="Searches per month">
          <CommitInput type="number" value={searchesPerMonth} onCommit={(v) => actions.updateImpact({ searchesPerMonth: num(v) })} />
        </Field>
        <Field label="Loaded cost (€ / hour)" hint="Optional">
          <CommitInput type="number" value={hourlyCost} onCommit={(v) => actions.updateImpact({ hourlyCost: num(v) })} />
        </Field>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <div className="rounded-lg bg-ink-50 p-3">
          <div className="text-[11px] text-ink-500">Saved per search</div>
          <div className="text-xl font-semibold tabular-nums">{saved} h</div>
          <div className="text-[11px] text-ink-400">−{pct}% prep time</div>
        </div>
        <div className="rounded-lg bg-ink-50 p-3">
          <div className="text-[11px] text-ink-500">Saved per month</div>
          <div className="text-xl font-semibold tabular-nums">{monthly} h</div>
          <div className="text-[11px] text-ink-400">≈ {(monthly / 8).toFixed(1)} working days</div>
        </div>
        <div className="rounded-lg bg-ink-50 p-3">
          <div className="text-[11px] text-ink-500">Saved per year</div>
          <div className="text-xl font-semibold tabular-nums">{yearly} h</div>
          <div className="text-[11px] text-ink-400">≈ {(yearly / 1600).toFixed(2)} FTE (1,600 h/yr)</div>
        </div>
        <div className="rounded-lg bg-ink-50 p-3">
          <div className="text-[11px] text-ink-500">Estimated value / year</div>
          <div className="text-xl font-semibold tabular-nums">€{(yearly * hourlyCost).toLocaleString()}</div>
          <div className="text-[11px] text-ink-400">at €{hourlyCost}/h</div>
        </div>
      </div>
      <p className="mt-3 text-[11px] text-ink-400">Defaults (6 h manual vs. 2 h AI-assisted per search) are illustrative assumptions. Validate with time-tracking from your own searches before presenting as results.</p>
    </Card>
  );
}

export function Dashboard() {
  const { state, assessments } = useStore();
  const { setView, setShortlistTab, setOpenCandidate } = useUI();
  const list = Object.values(assessments);
  const total = list.length;
  const byTier = Object.fromEntries(TIERS.map((t) => [t, list.filter((a) => a.tier === t).length])) as Record<Tier, number>;
  const allMandatory = list.filter((a) => a.mandatory.met === a.mandatory.total).length;
  const avg = total ? Math.round((list.reduce((s, a) => s + a.match, 0) / total) * 10) / 10 : 0;
  const clarify = list.filter((a) => a.tier !== 'excluded' && a.mandatory.unclear > 0).length;
  const ready = list.filter((a) => (a.tier === 'tier1' || a.tier === 'tier2') && state.overlays[a.candidateId]?.review === 'approved_outreach').length;
  const outreachEligible = byTier.tier1 + byTier.tier2;
  const gaps = competencyGaps(state.candidates, state.role, state.config, list).slice(0, 5);
  const bottlenecks = mandatoryBottlenecks(state.candidates, state.role);
  const selected = Object.values(state.overlays).filter((o) => o.calibration.selected);
  const decided = selected.filter((o) => o.calibration.decision);
  const highUncertainty = list.filter((a) => a.uncertainty.level === 'High').length;
  const pendingReview = list.filter((a) => state.overlays[a.candidateId]?.review === 'pending').length;

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title="Talent Intelligence"
        description={
          <>
            {state.role.title} · {state.role.companyName}. Scores and tiers are decision-support signals for the recruiter and hiring manager — not verdicts on candidates.
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Candidates identified" value={total} hint="Synthetic profiles" />
        <Stat label="Meet all mandatory" value={allMandatory} hint={`of ${total} · ${state.role.mandatory.filter((m) => m.active).length} active requirements`} />
        <Stat label="Average match" value={`${avg}%`} hint={`Outreach threshold ${state.config.outreachThreshold}%`} />
        <Stat label="Need clarification" value={clarify} tone="amber" hint="≥1 mandatory requirement unclear" />
        <Stat label="Outreach eligible" value={outreachEligible} hint="Tier 1 + Tier 2" />
        <Stat label="Approved for outreach" value={ready} tone="green" hint="Recruiter-approved · no messages sent" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Candidates by tier" subtitle="Automatic tier with recruiter overrides applied" className="lg:col-span-2">
          <div className="flex h-3 w-full overflow-hidden rounded-full bg-ink-100">
            {TIERS.map((t) => (
              <div key={t} className={cx(TIER_STYLE[t].bar, 'transition-all duration-500')} style={{ width: `${total ? (byTier[t] / total) * 100 : 0}%` }} title={`${TIER_LABEL[t]}: ${byTier[t]}`} />
            ))}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {TIERS.map((t) => (
              <button
                key={t}
                className="rounded-lg border border-ink-200 p-3 text-left transition hover:border-ink-300 hover:bg-ink-50"
                onClick={() => {
                  setShortlistTab('tiers');
                  setView('shortlist');
                }}
              >
                <div className="flex items-center gap-1.5 text-xs font-medium text-ink-600">
                  <span className={cx('h-2 w-2 rounded-full', TIER_STYLE[t].dot)} />
                  {TIER_LABEL[t]}
                </div>
                <div className="mt-1 text-2xl font-semibold tabular-nums">{byTier[t]}</div>
                <div className="text-[11px] text-ink-400">{TIER_STATUS[t]}</div>
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs text-ink-500">
            <Badge tone="amber">{pendingReview} awaiting recruiter review</Badge>
            <Badge tone="red">{highUncertainty} with high uncertainty (missing evidence)</Badge>
          </div>
        </Card>

        <Card title="Calibration progress" subtitle="Hiring manager decisions on selected candidates">
          <div className="flex items-end gap-2">
            <div className="text-3xl font-semibold tabular-nums">{decided.length}</div>
            <div className="pb-1 text-sm text-ink-500">/ {selected.length} decided</div>
          </div>
          <Bar value={decided.length} max={Math.max(1, selected.length)} className="mt-3" color="bg-accent-500" />
          <div className="mt-4 space-y-1.5 text-xs text-ink-600">
            <div className="flex justify-between">
              <span>Approved</span>
              <span className="tabular-nums">{selected.filter((o) => o.calibration.decision === 'approved').length}</span>
            </div>
            <div className="flex justify-between">
              <span>On hold</span>
              <span className="tabular-nums">{selected.filter((o) => o.calibration.decision === 'hold').length}</span>
            </div>
            <div className="flex justify-between">
              <span>Rejected</span>
              <span className="tabular-nums">{selected.filter((o) => o.calibration.decision === 'rejected').length}</span>
            </div>
          </div>
          <button className="mt-4 text-xs font-medium text-accent-600 hover:underline" onClick={() => setView('calibration')}>
            Open calibration workspace →
          </button>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Most common competency gaps" subtitle="Non-excluded candidates scoring ≤ 2 (weak or no evidence)">
          <div className="space-y-3">
            {gaps.map((g) => (
              <div key={g.id}>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-ink-700">{g.name}</span>
                  <span className="tabular-nums text-ink-500">
                    {g.weak} weak · {g.noEvidence} no evidence · avg {g.avg.toFixed(1)}
                  </span>
                </div>
                <Bar value={g.weak} max={Math.max(1, list.filter((a) => a.tier !== 'excluded').length)} className="mt-1.5" color="bg-amber-400" />
              </div>
            ))}
          </div>
        </Card>
        <Card title="Mandatory requirement bottlenecks" subtitle="Candidates blocked or uncertain per active mandatory requirement">
          <div className="space-y-3">
            {bottlenecks.map((b) => (
              <div key={b.id}>
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-ink-700">{b.label}</span>
                  <span className="tabular-nums text-ink-500">
                    {b.unclear} unclear · {b.notMet} not met
                  </span>
                </div>
                <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-ink-100">
                  <div className="bg-rose-400" style={{ width: `${(b.notMet / total) * 100}%` }} />
                  <div className="bg-amber-300" style={{ width: `${(b.unclear / total) * 100}%` }} />
                </div>
              </div>
            ))}
            {bottlenecks.length === 0 && <p className="text-xs text-ink-400">No active mandatory requirements.</p>}
          </div>
          {bottlenecks[0] && bottlenecks[0].blocked > 0 && (
            <Callout tone="blue" title="Suggested calibration topic">
              “{bottlenecks[0].label}” affects {bottlenecks[0].blocked} of {total} candidates. Validate with the hiring manager whether it is truly non-negotiable or can be assessed in screening.
            </Callout>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ImpactCalculator />
        </div>
        <Card title="Ready for outreach" subtitle="Tier 1 candidates — recruiter approval still required">
          <ul className="divide-y divide-ink-100">
            {list
              .filter((a) => a.tier === 'tier1')
              .sort((a, b) => b.match - a.match)
              .map((a) => {
                const c = state.candidates.find((x) => x.id === a.candidateId)!;
                const approved = state.overlays[c.id].review === 'approved_outreach';
                return (
                  <li key={c.id}>
                    <button className="flex w-full items-center justify-between gap-2 py-2 text-left hover:bg-ink-50" onClick={() => setOpenCandidate(c.id)}>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium">{c.name}</div>
                        <div className="truncate text-[11px] text-ink-400">{c.currentCompany}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold tabular-nums">{a.match}%</span>
                        {approved ? <Badge tone="green">Approved</Badge> : <Badge tone="amber">Review</Badge>}
                      </div>
                    </button>
                  </li>
                );
              })}
          </ul>
        </Card>
      </div>
    </div>
  );
}
