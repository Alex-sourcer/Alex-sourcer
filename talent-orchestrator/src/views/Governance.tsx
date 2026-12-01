import { useState } from 'react';
import { Badge, Card, cx, INPUT_CLS, SELECT_CLS, PageHeader } from '../components/ui';
import { useStore } from '../store/store';
import { useUI } from '../store/ui';
import type { Actor } from '../types';

const PRINCIPLES: { title: string; body: string }[] = [
  { title: 'Evidence-based scoring', body: 'Every competency score carries written evidence and a confidence level. Scores without evidence are flagged, not hidden.' },
  { title: 'Missing evidence ≠ mismatch', body: 'Score 1 means "no evidence yet"; 0 is reserved for confirmed mismatches. New requirements start as "needs clarification" for everyone.' },
  { title: 'Human review before action', body: 'Outreach and exclusion require explicit recruiter approval. The tool never sends messages, scrapes profiles or rejects candidates.' },
  { title: 'Manual overrides', body: 'Recruiters can change any score, evidence, mandatory status or tier. Overrides require a reason and never alter the underlying evidence.' },
  { title: 'Transparent rules', body: 'Scoring scale, competency definitions, thresholds and tier rules are visible and editable in the Scoring Guide & Configuration tab.' },
  { title: 'Audit trail', body: 'Changes to scores, tiers, requirements, rules and decisions are logged with actor, timestamp and detail.' },
  { title: 'Explicit uncertainty', body: 'Each candidate shows an uncertainty level derived from missing evidence, low-confidence scores and unclear mandatory requirements.' },
  { title: 'No proxies or protected attributes', body: 'Scoring never uses age, gender, nationality, appearance or other personal attributes. Years of experience and company prestige are shown as context only and are not inputs.' },
];

const ACTORS: (Actor | 'all')[] = ['all', 'Recruiter', 'Hiring Manager', 'System', 'AI (simulated)', 'AI (Claude)'];

export function Governance() {
  const { state } = useStore();
  const { setOpenCandidate } = useUI();
  const [actor, setActor] = useState<Actor | 'all'>('all');
  const [q, setQ] = useState('');
  const entries = state.audit.filter((e) => (actor === 'all' || e.actor === actor) && `${e.action} ${e.detail}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <PageHeader eyebrow="Governance" title="Responsible AI & Audit" description="How the system keeps humans in control of hiring decisions, and a complete history of what changed." />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {PRINCIPLES.map((p) => (
          <div key={p.title} className="rounded-xl border border-ink-200 bg-white p-4 shadow-panel">
            <div className="text-sm font-semibold">{p.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-ink-500">{p.body}</p>
          </div>
        ))}
      </div>

      <Card className="mt-4" title="What is simulated vs. operational" subtitle="Clear labelling of AI outputs">
        <div className="grid gap-4 text-xs md:grid-cols-3">
          <div>
            <Badge tone="amber">◌ Simulated AI</Badge>
            <p className="mt-2 text-ink-600">Job description extraction (rule-based parser), initial candidate pre-assessment (pre-authored synthetic scores) and calibration summary drafts (template logic). Deterministic and local.</p>
          </div>
          <div>
            <Badge tone="violet">● AI-generated (Claude)</Badge>
            <p className="mt-2 text-ink-600">Optional. Only job description extraction, and only when you add your own API key in Settings. Output is labelled and must be reviewed.</p>
          </div>
          <div>
            <Badge tone="green">Operational</Badge>
            <p className="mt-2 text-ink-600">Scoring engine, match %, tier rules, overrides, approvals, calibration recalculation, audit log, local persistence and business-impact calculator.</p>
          </div>
        </div>
      </Card>

      <Card className="mt-4" title={`Audit log (${state.audit.length})`} subtitle="Stored locally in this browser">
        <div className="mb-3 flex flex-wrap gap-2">
          <input className={cx(INPUT_CLS, 'h-9 max-w-xs py-1')} placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className={SELECT_CLS} value={actor} onChange={(e) => setActor(e.target.value as Actor | 'all')}>
            {ACTORS.map((a) => (
              <option key={a} value={a}>
                {a === 'all' ? 'All actors' : a}
              </option>
            ))}
          </select>
        </div>
        <div className="-mx-5 -mb-5 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="border-y border-ink-100 bg-ink-50/70 text-[10px] uppercase tracking-wider text-ink-400">
              <tr>
                <th className="px-5 py-2 font-medium">When</th>
                <th className="px-3 py-2 font-medium">Actor</th>
                <th className="px-3 py-2 font-medium">Action</th>
                <th className="px-3 py-2 font-medium">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-100">
              {entries.map((e) => (
                <tr key={e.id} className="align-top">
                  <td className="whitespace-nowrap px-5 py-2 text-ink-400">{new Date(e.ts).toLocaleString()}</td>
                  <td className="px-3 py-2">
                    <Badge tone={e.actor === 'Recruiter' ? 'blue' : e.actor === 'Hiring Manager' ? 'violet' : e.actor.startsWith('AI') ? 'amber' : 'neutral'}>{e.actor}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 font-medium">{e.action}</td>
                  <td className="px-3 py-2 text-ink-600">
                    {e.detail}
                    {e.candidateId && (
                      <button className="ml-2 text-accent-600 hover:underline" onClick={() => setOpenCandidate(e.candidateId!)}>
                        open
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
