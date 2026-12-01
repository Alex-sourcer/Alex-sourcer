import { useMemo, useState } from 'react';
import { useStore } from '../store/store';
import { useUI } from '../store/ui';
import type { Archetype } from '../types';
import { Badge, cx, INPUT_CLS, SELECT_CLS, MatchBar, PageHeader, SyntheticTag, TierBadge } from '../components/ui';

const ARCHETYPES: Archetype[] = [
  'Established tech company',
  'Early-stage startup',
  'Strong tech, limited fintech',
  'Entrepreneurial / independent builder',
  'Incomplete evidence',
  'Does not meet mandatory requirements',
];

export function Discovery() {
  const { state, assessments } = useStore();
  const { setOpenCandidate, highlight } = useUI();
  const [q, setQ] = useState('');
  const [arch, setArch] = useState<Archetype | 'all'>('all');

  const list = useMemo(
    () =>
      state.candidates.filter((c) => {
        if (arch !== 'all' && c.archetype !== arch) return false;
        const hay = `${c.name} ${c.currentCompany} ${c.currentTitle} ${c.location} ${c.skills.join(' ')} ${c.domainExperience.join(' ')}`.toLowerCase();
        return hay.includes(q.toLowerCase());
      }),
    [state.candidates, q, arch],
  );

  return (
    <div>
      <PageHeader
        eyebrow="Step 3 · Candidate Discovery"
        title="Candidate Discovery"
        description={`${state.candidates.length} entirely fictional profiles with different backgrounds, seniority and evidence quality. No real people, profiles or links are used.`}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <input className={cx(INPUT_CLS, 'h-9 max-w-xs py-1')} placeholder="Search name, company, skill…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={SELECT_CLS} value={arch} onChange={(e) => setArch(e.target.value as Archetype | 'all')}>
          <option value="all">All backgrounds</option>
          {ARCHETYPES.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </div>
      <div className={cx('grid gap-3 md:grid-cols-2 xl:grid-cols-3', highlight === 'discovery' && 'demo-highlight')}>
        {list.map((c) => {
          const a = assessments[c.id];
          return (
            <button key={c.id} onClick={() => setOpenCandidate(c.id)} className="group flex flex-col rounded-xl border border-ink-200 bg-white p-4 text-left shadow-panel transition hover:border-ink-300 hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{c.name}</div>
                  <div className="truncate text-xs text-ink-500">
                    {c.currentTitle} · {c.currentCompany}
                  </div>
                  <div className="text-[11px] text-ink-400">
                    {c.location} · {c.yearsOfExperience} yrs
                  </div>
                </div>
                <TierBadge tier={a.tier} overridden={a.overridden} />
              </div>
              <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-600">{c.background}</p>
              <div className="mt-3 flex flex-wrap gap-1">
                {c.skills.slice(0, 6).map((s) => (
                  <Badge key={s} tone="slate">
                    {s}
                  </Badge>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <div className="text-ink-400">Domain</div>
                  <div className="truncate text-ink-700">{c.domainExperience.join(', ')}</div>
                </div>
                <div>
                  <div className="text-ink-400">Scope</div>
                  <div className="line-clamp-2 text-ink-700">{c.scope}</div>
                </div>
              </div>
              <div className="mt-auto flex items-center justify-between gap-2 border-t border-ink-100 pt-3">
                <MatchBar match={a.match} threshold={state.config.outreachThreshold} />
                <div className="flex gap-1">
                  <Badge tone={c.evidenceCompleteness === 'complete' ? 'green' : c.evidenceCompleteness === 'partial' ? 'amber' : 'red'}>{c.evidenceCompleteness} evidence</Badge>
                  <SyntheticTag />
                </div>
              </div>
              <div className="mt-2 text-[11px] text-ink-400">{c.archetype}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
