// Guided demo: walks through the full workflow in ~3–5 minutes.
// Each step navigates, highlights the relevant area and offers idempotent "do it for me" actions.
import { useEffect, useState } from 'react';
import { Button, cx } from '../components/ui';
import { draftCalibrationSummary } from '../engine/calibration';
import { simulateExtraction } from '../engine/jdParser';
import { useStore } from '../store/store';
import { type ShortlistTab, type View, useUI } from '../store/ui';

interface Step {
  title: string;
  seconds: number;
  view: View;
  tab?: ShortlistTab;
  open?: string | null;
  highlight?: string;
  say: string;
  actions?: { label: string; run: () => void; done?: boolean }[];
}

const JONAS = 'c06';

export function DemoPanel() {
  const ui = useUI();
  const { state, actions, assessments } = useStore();
  const { demoStep, setDemoStep } = ui;
  const [collapsed, setCollapsed] = useState(false);

  const jonas = state.candidates.find((c) => c.id === JONAS);
  const correctionDone = jonas?.scores.fintech?.score === 3 && jonas.mandatory.m_financial?.status === 'met';
  const financial = state.role.mandatory.find((m) => m.id === 'm_financial');
  const hmDone = financial ? !financial.active : true;

  const steps: Step[] = [
    {
      title: 'Job description → structured criteria',
      seconds: 30,
      view: 'role',
      highlight: 'criteria',
      say: 'We start from a plain job description for a fictional Senior Backend Engineer. The system extracts title, location, seniority, tech stack, domain, scope, 3 mandatory requirements, nice-to-haves and calibration questions — all editable by the recruiter. This run uses the local simulated extractor; with an API key it can use Claude instead.',
      actions: [
        {
          label: state.extraction.source === 'seed' ? 'Run simulated extraction' : 'Extraction done ✓ (run again)',
          done: state.extraction.source !== 'seed',
          run: () => {
            const { patch, notes } = simulateExtraction(state.jobDescription, state.role);
            actions.applyExtraction(patch, 'simulated', notes);
            ui.notify('Criteria extracted (simulated AI).');
          },
        },
      ],
    },
    {
      title: 'Market intelligence & sourcing strategy',
      seconds: 25,
      view: 'market',
      highlight: 'queries',
      say: 'Next, a market map: illustrative salary bands (clearly labelled as demo data), talent pools, fictional target-company archetypes, alternative titles and geography. Boolean, X-Ray and GitHub queries are editable and copy-ready — the tool never scrapes anything.',
    },
    {
      title: '15 fictional candidates',
      seconds: 20,
      view: 'discovery',
      highlight: 'discovery',
      say: 'Fifteen synthetic profiles with deliberately mixed backgrounds: established companies, early-stage startups, strong engineers without fintech, an independent founder, a profile with incomplete evidence, and people who do not meet a mandatory requirement.',
    },
    {
      title: 'Scoring matrix & tiers',
      seconds: 35,
      view: 'shortlist',
      tab: 'matrix',
      highlight: 'matrix',
      say: 'Every candidate is scored 0–4 on eight competencies, each with evidence and confidence. Match % = total / 32 × 100. Tiers combine the match threshold (75%) with mandatory requirements. Any score can be changed inline and everything recalculates instantly.',
      actions: [{ label: 'Show candidate tiers', run: () => ui.setShortlistTab('tiers') }],
    },
    {
      title: 'A candidate requiring clarification',
      seconds: 30,
      view: 'shortlist',
      tab: 'tiers',
      open: JONAS,
      say: 'Jonas Weber is a strong distributed-systems engineer, but there is no evidence of financial-data experience. Note the system scores that as 1 — "no evidence" — not 0. Missing information is uncertainty to resolve, not a reason to reject. He lands in Tier 2: contact and clarify.',
    },
    {
      title: 'Recruiter corrects the assessment',
      seconds: 30,
      view: 'shortlist',
      tab: 'tiers',
      open: JONAS,
      say: 'After a (simulated) screening call, the recruiter learns Jonas built carrier settlement and invoice reconciliation. They update the score and the mandatory requirement with evidence. The match and tier recalculate, and the change is written to the audit history.',
      actions: [
        {
          label: correctionDone ? 'Correction applied ✓' : 'Apply recruiter correction',
          done: correctionDone,
          run: () => {
            if (correctionDone) return;
            const ev = 'Screening call (synthetic): built carrier settlement & invoice reconciliation service handling ~€40M/month.';
            actions.setScore(JONAS, 'fintech', 3, ev, 'high');
            actions.setMandatoryStatus(JONAS, 'm_financial', 'met', ev);
            actions.setNotes(JONAS, 'Screening call: strong motivation for fintech; owns settlement reconciliation. Recommend fast-track.');
          },
        },
      ],
    },
    {
      title: 'Hiring manager calibration',
      seconds: 45,
      view: 'calibration',
      highlight: 'requirements',
      say: 'In calibration, recruiter and hiring manager compare candidates side by side. The HM agrees payments experience is learnable and relaxes that mandatory requirement — rankings recalculate live (watch the arrows). Decisions are recorded with reasons, and the summary captures the agreed profile and next steps.',
      actions: [
        {
          label: hmDone ? 'HM decisions recorded ✓' : 'Run HM calibration decisions',
          done: hmDone,
          run: () => {
            if (hmDone) return;
            actions.setActor('Hiring Manager');
            ['c05', 'c06', 'c07', 'c08'].forEach((id) => actions.toggleCalibration(id, true));
            actions.updateMandatory('m_financial', { active: false }, 'HM: strong distributed-systems engineers can learn the payments domain within ~3 months');
            actions.setHmFeedback('c06', 'Exactly the platform depth we need. Settlement work is relevant.');
            actions.setCalibrationDecision('c06', 'approved', 'Proven exactly-once event backbone at 60M events/day; settlement experience confirmed.');
            actions.setCalibrationDecision('c05', 'approved', 'Strong product sense and Go; payments depth to validate in technical interview.');
            actions.setCalibrationDecision('c07', 'hold', 'Excellent ownership, but distributed-systems depth unverified — clarify previous role first.');
            actions.setActor('Recruiter');
          },
        },
        {
          label: 'Draft calibration summary',
          run: () => {
            actions.updateSummary(draftCalibrationSummary(state, assessments));
            ui.setHighlight('summary');
            window.setTimeout(() => document.querySelector('.demo-highlight')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 120);
          },
        },
      ],
    },
    {
      title: 'Estimated business impact',
      seconds: 25,
      view: 'dashboard',
      highlight: 'impact',
      say: 'Finally, the dashboard shows the funnel by tier, the biggest competency gaps and requirement bottlenecks, and an editable impact calculator. With illustrative assumptions — 6 hours manual vs. 2 hours AI-assisted per search — that is 4 hours saved per search. These are estimates to validate, not measured results.',
    },
  ];

  const step = demoStep !== null ? steps[demoStep] : null;

  useEffect(() => {
    if (demoStep === null) {
      ui.setHighlight(null);
      return;
    }
    const s = steps[demoStep];
    ui.setView(s.view);
    if (s.tab) ui.setShortlistTab(s.tab);
    ui.setOpenCandidate(s.open ?? null);
    ui.setHighlight(s.highlight ?? null);
    setCollapsed(false);
    const t = window.setTimeout(() => document.querySelector('.demo-highlight')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
    return () => window.clearTimeout(t);
  }, [demoStep]);

  if (!step || demoStep === null) return null;
  const totalSeconds = steps.reduce((s, x) => s + x.seconds, 0);

  return (
    <div className={cx('fixed bottom-3 right-3 z-[55] w-[calc(100%-1.5rem)] rounded-xl border border-ink-200 bg-white shadow-2xl sm:w-[400px]', step.open && 'sm:right-[calc(min(42rem,100vw)+0.75rem)] max-sm:bottom-auto max-sm:top-3')}>
      <div className="flex items-center justify-between border-b border-ink-100 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded bg-accent-500 px-1.5 py-0.5 font-semibold text-white">Demo</span>
          <span className="font-medium text-ink-600">
            Step {demoStep + 1} of {steps.length}
          </span>
          <span className="text-ink-400">· ~{step.seconds}s · total ~{Math.round(totalSeconds / 60)} min</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="rounded px-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700" onClick={() => setCollapsed(!collapsed)} aria-label="Collapse">
            {collapsed ? '▴' : '▾'}
          </button>
          <button className="rounded px-1.5 text-ink-400 hover:bg-ink-100 hover:text-ink-700" onClick={() => setDemoStep(null)} aria-label="Close demo">
            ✕
          </button>
        </div>
      </div>
      {!collapsed && (
        <div className="px-4 py-3">
          <h4 className="text-sm font-semibold">{step.title}</h4>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-600">{step.say}</p>
          {step.actions && (
            <div className="mt-3 flex flex-wrap gap-2">
              {step.actions.map((a) => (
                <Button key={a.label} size="sm" variant={a.done ? 'secondary' : 'primary'} onClick={a.run}>
                  {a.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="flex items-center justify-between border-t border-ink-100 px-4 py-2.5">
        <div className="flex gap-1">
          {steps.map((_, i) => (
            <button key={i} onClick={() => setDemoStep(i)} className={cx('h-1.5 rounded-full transition-all', i === demoStep ? 'w-5 bg-accent-500' : i < demoStep ? 'w-1.5 bg-ink-400' : 'w-1.5 bg-ink-200')} aria-label={`Go to step ${i + 1}`} />
          ))}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" disabled={demoStep === 0} onClick={() => setDemoStep(demoStep - 1)}>
            Back
          </Button>
          {demoStep < steps.length - 1 ? (
            <Button size="sm" variant="primary" onClick={() => setDemoStep(demoStep + 1)}>
              Next →
            </Button>
          ) : (
            <Button size="sm" variant="primary" onClick={() => setDemoStep(null)}>
              Finish
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
