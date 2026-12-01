import { useMemo, useState } from 'react';
import { OverrideModal } from '../components/CandidateDrawer';
import {
  Badge,
  Button,
  Callout,
  Card,
  CommitInput,
  CommitTextarea,
  cx,
  Field,
  INPUT_CLS, SELECT_CLS,
  MandatoryDot,
  MatchBar,
  PageHeader,
  scoreStyle,
  SimulatedTag,
  Tabs,
  TierBadge,
} from '../components/ui';
import { SCORE_SCALE } from '../data/role';
import { type Assessment, getScore, TIER_LABEL, TIER_STATUS } from '../engine/scoring';
import { REVIEW_LABEL, useStore } from '../store/store';
import { type ShortlistTab, useUI } from '../store/ui';
import type { Candidate, Tier } from '../types';

const TIERS: Tier[] = ['tier1', 'tier2', 'tier3', 'excluded'];

function domainFit(c: Candidate, max: number): { label: string; tone: 'green' | 'blue' | 'amber' | 'neutral' | 'red' } {
  const s = c.scores.fintech?.score ?? 1;
  if (s === 0) return { label: 'None (confirmed)', tone: 'red' };
  if (s === 1) return { label: 'Unknown', tone: 'neutral' };
  const r = s / max;
  if (r >= 0.9) return { label: 'Strong', tone: 'green' };
  if (r >= 0.7) return { label: 'Good', tone: 'blue' };
  return { label: 'Partial', tone: 'amber' };
}

type SortKey = 'match' | 'name' | 'years' | 'uncertainty';

// ---------------- Tab 1: Candidate tiers ----------------
function TiersTab() {
  const { state, assessments } = useStore();
  const { setOpenCandidate, highlight } = useUI();
  const [q, setQ] = useState('');
  const [tierFilter, setTierFilter] = useState<Tier | 'all'>('all');
  const [mandFilter, setMandFilter] = useState<'all' | 'all_met' | 'clarify' | 'not_met'>('all');
  const [reviewFilter, setReviewFilter] = useState<'all' | 'pending' | 'decided'>('all');
  const [sort, setSort] = useState<SortKey>('match');
  const [override, setOverride] = useState<{ id: string; tier: Tier } | null>(null);
  const max = state.config.maxPointsPerCompetency;

  const rows = useMemo(() => {
    const unc = { Low: 0, Medium: 1, High: 2 };
    return state.candidates
      .map((c) => ({ c, a: assessments[c.id], o: state.overlays[c.id] }))
      .filter(({ c, a, o }) => {
        if (tierFilter !== 'all' && a.tier !== tierFilter) return false;
        if (mandFilter === 'all_met' && a.mandatory.met !== a.mandatory.total) return false;
        if (mandFilter === 'clarify' && a.mandatory.unclear === 0) return false;
        if (mandFilter === 'not_met' && a.mandatory.notMet === 0) return false;
        if (reviewFilter === 'pending' && o.review !== 'pending') return false;
        if (reviewFilter === 'decided' && o.review === 'pending') return false;
        return `${c.name} ${c.currentCompany} ${c.skills.join(' ')}`.toLowerCase().includes(q.toLowerCase());
      })
      .sort((x, y) => {
        if (sort === 'name') return x.c.name.localeCompare(y.c.name);
        if (sort === 'years') return y.c.yearsOfExperience - x.c.yearsOfExperience;
        if (sort === 'uncertainty') return unc[y.a.uncertainty.level] - unc[x.a.uncertainty.level];
        return y.a.match - x.a.match;
      });
  }, [state.candidates, state.overlays, assessments, q, tierFilter, mandFilter, reviewFilter, sort]);

  return (
    <div className={cx(highlight === 'tiers' && 'demo-highlight')}>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={cx(INPUT_CLS, 'h-9 max-w-[220px] py-1')} placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={SELECT_CLS} value={tierFilter} onChange={(e) => setTierFilter(e.target.value as Tier | 'all')}>
          <option value="all">All tiers</option>
          {TIERS.map((t) => (
            <option key={t} value={t}>
              {TIER_LABEL[t]}
            </option>
          ))}
        </select>
        <select className={SELECT_CLS} value={mandFilter} onChange={(e) => setMandFilter(e.target.value as typeof mandFilter)}>
          <option value="all">All mandatory states</option>
          <option value="all_met">All mandatory met</option>
          <option value="clarify">Needs clarification</option>
          <option value="not_met">Confirmed not met</option>
        </select>
        <select className={SELECT_CLS} value={reviewFilter} onChange={(e) => setReviewFilter(e.target.value as typeof reviewFilter)}>
          <option value="all">All review states</option>
          <option value="pending">Pending recruiter review</option>
          <option value="decided">Reviewed</option>
        </select>
        <div className="ml-auto flex items-center gap-2 text-xs text-ink-500">
          Sort
          <select className={SELECT_CLS} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="match">Match %</option>
            <option value="name">Name</option>
            <option value="years">Years of experience</option>
            <option value="uncertainty">Uncertainty</option>
          </select>
        </div>
      </div>

      <div className="space-y-5">
        {TIERS.filter((t) => tierFilter === 'all' || tierFilter === t).map((t) => {
          const group = rows.filter((r) => r.a.tier === t);
          return (
            <Card key={t} title={<span className="flex items-center gap-2"><TierBadge tier={t} /> <span className="font-normal text-ink-500">{TIER_STATUS[t]} · {group.length}</span></span>}>
              {group.length === 0 ? (
                <p className="text-xs text-ink-400">No candidates in this tier with current filters.</p>
              ) : (
                <div className="-mx-5 -my-5 overflow-x-auto">
                  <table className="w-full min-w-[1100px] text-left text-sm">
                    <thead className="border-b border-ink-100 bg-ink-50/70 text-[11px] uppercase tracking-wider text-ink-400">
                      <tr>
                        <th className="px-5 py-2 font-medium">Candidate</th>
                        <th className="px-3 py-2 font-medium">Yrs</th>
                        <th className="px-3 py-2 font-medium">Domain fit</th>
                        <th className="px-3 py-2 font-medium">Key strength</th>
                        <th className="px-3 py-2 font-medium">Match</th>
                        <th className="px-3 py-2 font-medium">Mandatory</th>
                        <th className="px-3 py-2 font-medium">Status</th>
                        <th className="px-3 py-2 font-medium">Key gap / clarification</th>
                        <th className="px-3 py-2 font-medium">Next action</th>
                        <th className="px-3 py-2 font-medium">Tier</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-ink-100">
                      {group.map(({ c, a, o }) => {
                        const fit = domainFit(c, max);
                        return (
                          <tr key={c.id} className="cursor-pointer align-top transition-colors hover:bg-ink-50/70" onClick={() => setOpenCandidate(c.id)}>
                            <td className="px-5 py-3">
                              <div className="font-medium">{c.name}</div>
                              <div className="text-xs text-ink-500">{c.currentCompany}</div>
                              <div className="mt-1 flex flex-wrap gap-1">
                                {o.notes && <Badge tone="slate" title={o.notes}>✎ note</Badge>}
                                {a.uncertainty.level === 'High' && <Badge tone="red">High uncertainty</Badge>}
                              </div>
                            </td>
                            <td className="px-3 py-3 tabular-nums text-ink-600">{c.yearsOfExperience}</td>
                            <td className="px-3 py-3">
                              <Badge tone={fit.tone}>{fit.label}</Badge>
                            </td>
                            <td className="max-w-[180px] px-3 py-3 text-xs text-ink-600">{c.strengths[0]}</td>
                            <td className="px-3 py-3">
                              <MatchBar match={a.match} threshold={state.config.outreachThreshold} />
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-1">
                                {state.role.mandatory
                                  .filter((m) => m.active)
                                  .map((m) => (
                                    <MandatoryDot key={m.id} status={c.mandatory[m.id]?.status ?? 'unclear'} title={`${m.label}: ${c.mandatory[m.id]?.evidence ?? 'No evidence yet'}`} />
                                  ))}
                                <span className="ml-1 text-xs tabular-nums text-ink-500">
                                  {a.mandatory.met}/{a.mandatory.total}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="text-xs font-medium">{a.status}</div>
                              <div className="text-[11px] text-ink-400">{REVIEW_LABEL[o.review]}</div>
                            </td>
                            <td className="max-w-[200px] px-3 py-3 text-xs text-ink-600">{a.keyGap}</td>
                            <td className="max-w-[220px] px-3 py-3 text-xs text-ink-600">{a.nextAction}</td>
                            <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                              <select
                                className="h-7 rounded-md border border-ink-200 bg-white px-1.5 text-xs"
                                value={a.tier}
                                onChange={(e) => setOverride({ id: c.id, tier: e.target.value as Tier })}
                                aria-label="Override tier"
                              >
                                {TIERS.map((tt) => (
                                  <option key={tt} value={tt}>
                                    {TIER_LABEL[tt]}
                                    {tt === a.autoTier ? ' (auto)' : ''}
                                  </option>
                                ))}
                              </select>
                              {a.overridden && <div className="mt-1 text-[10px] text-accent-600">manual override</div>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          );
        })}
      </div>
      {override && <OverrideModal open candidateId={override.id} initialTier={override.tier} onClose={() => setOverride(null)} />}
    </div>
  );
}

// ---------------- Tab 2: Scoring matrix ----------------
function MatrixTab() {
  const { state, actions, assessments } = useStore();
  const { setOpenCandidate, highlight } = useUI();
  const max = state.config.maxPointsPerCompetency;
  const comps = state.role.competencies;
  const sorted = [...state.candidates].sort((a, b) => assessments[b.id].match - assessments[a.id].match);

  return (
    <div className={cx(highlight === 'matrix' && 'demo-highlight')}>
      <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-ink-500">
        <SimulatedTag />
        <span>Scale 0–{max}. Change any score inline — totals, match % and tiers recalculate instantly. Hover a score to see its evidence; open a candidate to edit evidence.</span>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {SCORE_SCALE.filter((s) => s.score <= max).map((s) => (
          <span key={s.score} className="flex items-center gap-1.5 text-[11px] text-ink-500">
            <span className={cx('inline-flex h-5 w-5 items-center justify-center rounded text-[11px] font-semibold', scoreStyle(s.score, max))}>{s.score}</span>
            {s.label}
          </span>
        ))}
      </div>
      <div className="overflow-x-auto rounded-xl border border-ink-200 bg-white shadow-panel">
        <table className="table-sticky w-full min-w-[1800px] text-left text-xs">
          <thead className="border-b border-ink-200 bg-ink-50 text-[10px] uppercase tracking-wider text-ink-500">
            <tr>
              <th className="bg-ink-50 px-4 py-2.5 font-medium">Candidate</th>
              <th className="px-2 py-2.5 font-medium">Location</th>
              <th className="px-2 py-2.5 font-medium">Yrs</th>
              <th className="px-2 py-2.5 font-medium">Scope & scale</th>
              {comps.map((c, i) => (
                <th key={c.id} className="px-1 py-2.5 text-center font-medium" title={c.name}>
                  <div className="mx-auto w-16 whitespace-normal leading-tight normal-case tracking-normal">
                    <span className="text-ink-400">C{i + 1}</span> {c.name.split(' ').slice(0, 2).join(' ')}
                  </div>
                </th>
              ))}
              <th className="px-2 py-2.5 text-center font-medium">Total</th>
              <th className="px-2 py-2.5 font-medium">Match</th>
              <th className="px-2 py-2.5 font-medium">Mandatory</th>
              <th className="px-2 py-2.5 font-medium">Auto tier</th>
              <th className="px-2 py-2.5 font-medium">Evidence</th>
              <th className="px-2 py-2.5 font-medium">Risks / flags</th>
              <th className="px-2 py-2.5 font-medium">Clarification questions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100 bg-white">
            {sorted.map((c) => {
              const a: Assessment = assessments[c.id];
              return (
                <tr key={c.id} className="align-top hover:bg-ink-50/50">
                  <td className="bg-white px-4 py-2.5">
                    <button className="text-left font-medium text-ink-900 hover:underline" onClick={() => setOpenCandidate(c.id)}>
                      {c.name}
                    </button>
                    <div className="text-[11px] text-ink-500">{c.currentCompany}</div>
                  </td>
                  <td className="max-w-[110px] px-2 py-2.5 text-ink-600">{c.location}</td>
                  <td className="px-2 py-2.5 tabular-nums text-ink-600">{c.yearsOfExperience}</td>
                  <td className="max-w-[200px] px-2 py-2.5 text-ink-600">{c.scope}</td>
                  {comps.map((comp) => {
                    const s = getScore(c, comp.id, state.config);
                    return (
                      <td key={comp.id} className="px-1 py-2.5 text-center">
                        <select
                          value={s.score}
                          title={`${comp.name}\nEvidence: ${s.evidence}\nConfidence: ${s.confidence}`}
                          onChange={(e) => actions.setScore(c.id, comp.id, Number(e.target.value))}
                          className={cx('h-7 w-10 cursor-pointer appearance-none rounded-md border-0 text-center text-xs font-semibold', scoreStyle(s.score, max), s.confidence === 'low' && 'ring-1 ring-dashed ring-amber-400')}
                        >
                          {Array.from({ length: max + 1 }, (_, i) => (
                            <option key={i} value={i}>
                              {i}
                            </option>
                          ))}
                        </select>
                      </td>
                    );
                  })}
                  <td className="px-2 py-2.5 text-center font-semibold tabular-nums">
                    {a.total}
                    <span className="font-normal text-ink-400">/{a.max}</span>
                  </td>
                  <td className="px-2 py-2.5">
                    <MatchBar match={a.match} threshold={state.config.outreachThreshold} />
                  </td>
                  <td className="px-2 py-2.5">
                    <div className="flex gap-1">
                      {state.role.mandatory
                        .filter((m) => m.active)
                        .map((m) => (
                          <MandatoryDot key={m.id} status={c.mandatory[m.id]?.status ?? 'unclear'} title={`${m.label}: ${c.mandatory[m.id]?.evidence ?? 'No evidence yet'}`} />
                        ))}
                    </div>
                    <div className="mt-1 text-[11px] text-ink-500">
                      {a.mandatory.met}/{a.mandatory.total} met
                    </div>
                  </td>
                  <td className="px-2 py-2.5">
                    <TierBadge tier={a.autoTier} />
                    {a.overridden && (
                      <div className="mt-1 text-[10px] text-accent-600">
                        → {TIER_LABEL[a.tier]} (manual)
                      </div>
                    )}
                  </td>
                  <td className="max-w-[240px] px-2 py-2.5 text-ink-600">
                    <ul className="space-y-0.5">
                      {c.evidence.slice(0, 2).map((e) => (
                        <li key={e} className="line-clamp-2">
                          ▸ {e}
                        </li>
                      ))}
                    </ul>
                    <button className="mt-1 text-[11px] text-accent-600 hover:underline" onClick={() => setOpenCandidate(c.id)}>
                      Edit evidence →
                    </button>
                  </td>
                  <td className="max-w-[200px] px-2 py-2.5 text-ink-600">
                    {c.risks.map((r) => (
                      <div key={r}>⚑ {r}</div>
                    ))}
                    {a.uncertainty.level !== 'Low' && <div className="mt-1 text-amber-700">{a.uncertainty.level} uncertainty</div>}
                  </td>
                  <td className="max-w-[220px] px-2 py-2.5 text-ink-600">
                    {c.clarificationQuestions.map((r) => (
                      <div key={r}>? {r}</div>
                    ))}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-[11px] text-ink-400">Dashed outline = low-confidence score. Match % = total score / maximum possible score × 100. Years of experience and company names are shown for context only and are not inputs to the score.</p>
    </div>
  );
}

// ---------------- Tab 3: Scoring guide & configuration ----------------
function GuideTab() {
  const { state, actions } = useStore();
  const { highlight } = useUI();
  const cfg = state.config;
  const r = cfg.tierRules;
  const maxTotal = state.role.competencies.length * cfg.maxPointsPerCompetency;
  const num = (v: string, lo: number, hi: number) => Math.max(lo, Math.min(hi, Number(v) || 0));

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="space-y-4 xl:col-span-2">
        <Card title="Scoring scale" subtitle="Applied identically to every competency">
          <div className="grid gap-2 sm:grid-cols-5">
            {SCORE_SCALE.map((s) => (
              <div key={s.score} className="rounded-lg border border-ink-200 p-3">
                <div className={cx('inline-flex h-6 w-6 items-center justify-center rounded text-xs font-semibold', scoreStyle(s.score, 4))}>{s.score}</div>
                <div className="mt-1.5 text-sm font-medium">{s.label}</div>
                <div className="text-[11px] leading-snug text-ink-500">{s.description}</div>
              </div>
            ))}
          </div>
          <div className="mt-3">
            <Callout tone="blue" title="Missing information ≠ mismatch">
              A score of 1 means the available information does not demonstrate the competency. It signals uncertainty to resolve in screening. Only use 0 when evidence confirms the requirement is not met.
            </Callout>
          </div>
        </Card>

        <Card
          title={`Competency guide (${state.role.competencies.length})`}
          subtitle="Every field is editable. Changes are logged and apply to all candidates instantly."
          actions={
            <Button size="sm" onClick={actions.addCompetency}>
              + Add competency
            </Button>
          }
        >
          <div className="space-y-4">
            {state.role.competencies.map((c, i) => (
              <details key={c.id} className="group rounded-lg border border-ink-200" open={i === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className="text-xs tabular-nums text-ink-400">C{i + 1}</span>
                    {c.name}
                  </span>
                  <span className="text-xs text-ink-400 group-open:hidden">Expand</span>
                </summary>
                <div className="grid gap-3 border-t border-ink-100 p-4 sm:grid-cols-2">
                  <Field label="Competency name" className="sm:col-span-2">
                    <CommitInput value={c.name} onCommit={(v) => actions.updateCompetency(c.id, { name: v })} />
                  </Field>
                  <Field label="What we are looking for" className="sm:col-span-2">
                    <CommitTextarea rows={2} value={c.lookingFor} onCommit={(v) => actions.updateCompetency(c.id, { lookingFor: v })} />
                  </Field>
                  <Field label="4 — Strong">
                    <CommitTextarea rows={2} value={c.strong} onCommit={(v) => actions.updateCompetency(c.id, { strong: v })} />
                  </Field>
                  <Field label="3 — Solid">
                    <CommitTextarea rows={2} value={c.solid} onCommit={(v) => actions.updateCompetency(c.id, { solid: v })} />
                  </Field>
                  <Field label="2 — Weak">
                    <CommitTextarea rows={2} value={c.weak} onCommit={(v) => actions.updateCompetency(c.id, { weak: v })} />
                  </Field>
                  <Field label="1 — Insufficient evidence">
                    <CommitTextarea rows={2} value={c.insufficient} onCommit={(v) => actions.updateCompetency(c.id, { insufficient: v })} />
                  </Field>
                  <div className="sm:col-span-2">
                    <Button size="sm" variant="danger" disabled={state.role.competencies.length <= 1} onClick={() => actions.removeCompetency(c.id)}>
                      Remove competency
                    </Button>
                  </div>
                </div>
              </details>
            ))}
          </div>
        </Card>
      </div>

      <div className={cx('space-y-4', highlight === 'config' && 'demo-highlight')}>
        <Card title="Configuration" subtitle="All parameters are editable">
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-ink-50 p-2">
                <div className="text-lg font-semibold tabular-nums">{state.role.competencies.length}</div>
                <div className="text-[10px] text-ink-500">Competencies</div>
              </div>
              <div className="rounded-lg bg-ink-50 p-2">
                <div className="text-lg font-semibold tabular-nums">{cfg.maxPointsPerCompetency}</div>
                <div className="text-[10px] text-ink-500">Max / competency</div>
              </div>
              <div className="rounded-lg bg-ink-50 p-2">
                <div className="text-lg font-semibold tabular-nums">{maxTotal}</div>
                <div className="text-[10px] text-ink-500">Max total</div>
              </div>
            </div>
            <Field label="Maximum points per competency" hint="Max total = competencies × max points (derived).">
              <CommitInput type="number" value={cfg.maxPointsPerCompetency} onCommit={(v) => actions.updateConfig({ maxPointsPerCompetency: num(v, 2, 10) }, `Max points per competency → ${num(v, 2, 10)}`)} />
            </Field>
            <Field label="Minimum match % for outreach" hint="Also updates the Tier 1 and Tier 2 thresholds.">
              <CommitInput
                type="number"
                value={cfg.outreachThreshold}
                onCommit={(v) => {
                  const t = num(v, 0, 100);
                  actions.updateConfig({ outreachThreshold: t, tierRules: { ...r, tier1MinMatch: t, tier2MinMatch: t } }, `Outreach threshold → ${t}%`);
                }}
              />
            </Field>
            <Field label="Max exploratory candidates (outside mandatory requirements)">
              <CommitInput type="number" value={cfg.maxExploratory} onCommit={(v) => actions.updateConfig({ maxExploratory: num(v, 0, 20) }, `Max exploratory candidates → ${num(v, 0, 20)}`)} />
            </Field>
          </div>
        </Card>

        <Card title="Tier assignment rules" subtitle="Illustrative defaults — fully configurable">
          <div className="space-y-4 text-xs">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3">
              <div className="mb-2 font-semibold text-emerald-800">Tier 1 · Contact now</div>
              <div className="flex items-center gap-2">
                Match ≥
                <CommitInput type="number" className="h-7 w-16 py-0.5 text-xs" value={r.tier1MinMatch} onCommit={(v) => actions.updateTierRules({ tier1MinMatch: num(v, 0, 100) }, `Tier 1 min match → ${num(v, 0, 100)}%`)} />%
              </div>
              <label className="mt-2 flex items-center gap-2">
                <input type="checkbox" checked={r.tier1RequireAllMandatory} onChange={(e) => actions.updateTierRules({ tier1RequireAllMandatory: e.target.checked }, `Tier 1 requires all mandatory → ${e.target.checked}`)} />
                All active mandatory requirements met
              </label>
            </div>
            <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-3">
              <div className="mb-2 font-semibold text-sky-800">Tier 2 · Contact and clarify</div>
              <div className="flex items-center gap-2">
                Match ≥
                <CommitInput type="number" className="h-7 w-16 py-0.5 text-xs" value={r.tier2MinMatch} onCommit={(v) => actions.updateTierRules({ tier2MinMatch: num(v, 0, 100) }, `Tier 2 min match → ${num(v, 0, 100)}%`)} />%
              </div>
              <div className="mt-2 flex items-center gap-2">
                Up to
                <CommitInput type="number" className="h-7 w-14 py-0.5 text-xs" value={r.tier2MaxUnclear} onCommit={(v) => actions.updateTierRules({ tier2MaxUnclear: num(v, 0, 10) }, `Tier 2 max unclear → ${num(v, 0, 10)}`)} />
                mandatory requirement(s) needing clarification, none confirmed unmet
              </div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-3">
              <div className="font-semibold text-amber-800">Tier 3 · On hold</div>
              <p className="mt-1 text-ink-600">Below the outreach threshold, or more requirements needing clarification than Tier 2 allows.</p>
            </div>
            <div className="rounded-lg border border-ink-200 bg-ink-50 p-3">
              <div className="font-semibold text-ink-700">Excluded · Do not contact</div>
              <label className="mt-2 flex items-center gap-2">
                <input type="checkbox" checked={r.excludeOnConfirmedMismatch} onChange={(e) => actions.updateTierRules({ excludeOnConfirmedMismatch: e.target.checked }, `Exclude on confirmed mismatch → ${e.target.checked}`)} />
                Suggest exclusion when a non-negotiable requirement is confirmed not met
              </label>
              <p className="mt-1 text-ink-500">Subject to recruiter review — exclusion only takes effect when a recruiter confirms it.</p>
            </div>
          </div>
        </Card>

        <Card title="Mandatory requirements" subtitle="Edit in Role Intelligence or during calibration">
          <ul className="space-y-1.5 text-xs">
            {state.role.mandatory.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-2">
                <span className={cx(!m.active && 'text-ink-400 line-through')}>{m.label}</span>
                <label className="flex shrink-0 items-center gap-1 text-ink-500">
                  <input type="checkbox" checked={m.active} onChange={(e) => actions.updateMandatory(m.id, { active: e.target.checked })} />
                  gating
                </label>
              </li>
            ))}
          </ul>
        </Card>

        <Callout tone="amber" title="Decision support, not decisions">
          Scores and tiers summarise available evidence to help prioritise human review. They are not definitive assessments of a candidate's ability and must never be the sole basis for rejection.
        </Callout>
      </div>
    </div>
  );
}

export function Shortlist() {
  const { shortlistTab, setShortlistTab } = useUI();
  const { assessments, state } = useStore();
  const counts = TIERS.map((t) => Object.values(assessments).filter((a) => a.tier === t).length);
  return (
    <div>
      <PageHeader
        eyebrow="Step 4 · Structured Scoring → Pre-Curated List"
        title="Pre-Curated List"
        description={
          <>
            {state.candidates.length} candidates · {counts[0]} Tier 1 · {counts[1]} Tier 2 · {counts[2]} Tier 3 · {counts[3]} Excluded. Click any candidate for the full reasoning behind their score.
          </>
        }
      />
      <Tabs<ShortlistTab>
        tabs={[
          { id: 'tiers', label: 'Candidate Tiers' },
          { id: 'matrix', label: 'Scoring Matrix' },
          { id: 'guide', label: 'Scoring Guide & Configuration' },
        ]}
        value={shortlistTab}
        onChange={setShortlistTab}
      />
      <div className="mt-5">
        {shortlistTab === 'tiers' && <TiersTab />}
        {shortlistTab === 'matrix' && <MatrixTab />}
        {shortlistTab === 'guide' && <GuideTab />}
      </div>
    </div>
  );
}
