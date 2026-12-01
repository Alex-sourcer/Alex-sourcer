// First-visit explainer so anyone opening a shared link understands the tool in ~30 seconds.
import { useEffect } from 'react';
import { useUI } from '../store/ui';
import { Button } from './ui';

const KEY = 'talent-orchestrator:welcomed';

const STEPS = [
  { n: '1', t: 'Role Intelligence', d: 'A job description becomes structured criteria: 3 must-haves, 8 competencies, calibration questions.' },
  { n: '2', t: 'Market & Sourcing', d: 'Salary bands, talent pools and copy-ready Boolean / X-Ray / GitHub searches.' },
  { n: '3', t: 'Scoring & shortlist', d: '15 fictional candidates scored 0–4 with evidence, sorted into tiers automatically.' },
  { n: '4', t: 'HM calibration', d: 'Recruiter and hiring manager challenge requirements and see rankings move live.' },
];

export function Welcome() {
  const { setDemoStep, welcomeOpen, setWelcomeOpen } = useUI();

  useEffect(() => {
    try {
      if (!localStorage.getItem(KEY)) setWelcomeOpen(true);
    } catch {
      setWelcomeOpen(true);
    }
  }, [setWelcomeOpen]);

  const close = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* ignore */
    }
    setWelcomeOpen(false);
  };

  if (!welcomeOpen) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-ink-900/40 p-4 backdrop-blur-[2px]">
      <div className="w-full max-w-2xl rounded-2xl border border-ink-200 bg-white shadow-2xl">
        <div className="border-b border-ink-100 px-6 py-5 sm:px-8">
          <div className="text-xs font-medium text-accent-600">Proof of concept · synthetic data</div>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink-900">Talent Orchestrator</h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-600">
            A working prototype of how a Talent Engineer can make hiring decisions <b>faster, evidence-based and shared</b> between recruiter and hiring manager. AI drafts the work; humans make every decision.
          </p>
        </div>
        <div className="grid gap-3 px-6 py-5 sm:grid-cols-2 sm:px-8">
          {STEPS.map((s) => (
            <div key={s.n} className="flex gap-3 rounded-lg border border-ink-100 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-ink-900 text-xs font-semibold text-white">{s.n}</span>
              <div className="min-w-0">
                <div className="text-sm font-semibold">{s.t}</div>
                <div className="text-xs leading-relaxed text-ink-500">{s.d}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mx-6 mb-5 rounded-lg bg-ink-50 px-4 py-3 text-xs leading-relaxed text-ink-600 sm:mx-8">
          <b>Good to know:</b> every candidate, company and salary is fictional. “Simulated AI” labels mark outputs generated locally by rules, not a real model. Nothing is sent to candidates. Your changes are saved in your browser only and can be reset any time.
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-ink-100 px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
          <Button variant="ghost" onClick={close}>
            Explore on my own
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              close();
              setDemoStep(0);
            }}
          >
            ▶ Start 4-minute guided demo
          </Button>
        </div>
      </div>
    </div>
  );
}
