import { useState, type ReactNode } from 'react';
import { useStore } from '../store/store';
import { type View, useUI } from '../store/ui';
import { Button, cx, Modal } from './ui';

const NAV: { section: string; items: { id: View; label: string; step?: number }[] }[] = [
  { section: 'Overview', items: [{ id: 'dashboard', label: 'Talent Intelligence' }] },
  {
    section: 'Hiring workflow',
    items: [
      { id: 'role', label: 'Role Intelligence', step: 1 },
      { id: 'market', label: 'Market & Sourcing', step: 2 },
      { id: 'discovery', label: 'Candidate Discovery', step: 3 },
      { id: 'shortlist', label: 'Pre-Curated List', step: 4 },
      { id: 'calibration', label: 'HM Calibration', step: 5 },
    ],
  },
  {
    section: 'Governance',
    items: [
      { id: 'governance', label: 'Responsible AI & Audit' },
      { id: 'settings', label: 'Settings' },
    ],
  },
];

const FLOW: { label: string; view: View }[] = [
  { label: 'Job Description', view: 'role' },
  { label: 'Role Intelligence', view: 'role' },
  { label: 'Market Mapping', view: 'market' },
  { label: 'Sourcing Strategy', view: 'market' },
  { label: 'Candidate Discovery', view: 'discovery' },
  { label: 'Structured Scoring', view: 'shortlist' },
  { label: 'Pre-Curated List', view: 'shortlist' },
  { label: 'HM Calibration', view: 'calibration' },
];

function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ink-900 text-white">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
          <path d="M3 4h10M8 4v9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12.5" cy="11.5" r="1.5" fill="currentColor" />
        </svg>
      </div>
      <div className="leading-tight">
        <div className="text-sm font-semibold tracking-tight">Talent Orchestrator</div>
        <div className="text-[10px] text-ink-400">Talent intelligence & calibration</div>
      </div>
    </div>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const { view, setView, setDemoStep, demoStep, notify, toast, setWelcomeOpen } = useUI();
  const { state, actions, assessments } = useStore();
  const [resetOpen, setResetOpen] = useState(false);
  const pending = Object.values(assessments).filter((a) => state.overlays[a.candidateId]?.review === 'pending' && (a.tier === 'tier1' || a.tier === 'excluded')).length;

  return (
    <div className="min-h-screen">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-ink-200 bg-white lg:flex">
        <div className="px-4 py-4">
          <Logo />
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto px-2 py-2">
          {NAV.map((g) => (
            <div key={g.section}>
              <div className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-ink-400">{g.section}</div>
              {g.items.map((it) => (
                <button
                  key={it.id}
                  onClick={() => setView(it.id)}
                  className={cx('flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm transition-colors', view === it.id ? 'bg-ink-100 font-medium text-ink-900' : 'text-ink-600 hover:bg-ink-50 hover:text-ink-900')}
                >
                  {it.step ? (
                    <span className={cx('flex h-4 w-4 items-center justify-center rounded text-[10px] font-semibold tabular-nums', view === it.id ? 'bg-ink-900 text-white' : 'bg-ink-100 text-ink-500')}>{it.step}</span>
                  ) : (
                    <span className="h-4 w-4 rounded border border-ink-300" />
                  )}
                  <span className="flex-1">{it.label}</span>
                  {it.id === 'shortlist' && pending > 0 && <span className="rounded bg-amber-100 px-1.5 text-[10px] font-semibold text-amber-800">{pending}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="space-y-2 border-t border-ink-100 p-3">
          <Button variant="primary" className="w-full" onClick={() => setDemoStep(demoStep === null ? 0 : null)}>
            {demoStep === null ? '▶ Guided demo' : 'Exit guided demo'}
          </Button>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="flex-1" onClick={() => setWelcomeOpen(true)}>
              About this demo
            </Button>
            <Button variant="ghost" size="sm" className="flex-1" onClick={() => setResetOpen(true)}>
              Reset data
            </Button>
          </div>
          <p className="px-1 text-[10px] leading-snug text-ink-400">All candidates, companies and market figures are synthetic and for demonstration only.</p>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:pl-60">
        <header className="sticky top-[env(safe-area-inset-top,0px)] z-20 border-b border-ink-200 bg-white/85 backdrop-blur">
          <div className="flex items-center gap-3 px-4 py-2.5 sm:px-6">
            <div className="lg:hidden">
              <Logo />
            </div>
            <div className="hidden min-w-0 flex-1 items-center gap-1 overflow-x-auto text-[11px] text-ink-400 md:flex">
              {FLOW.map((f, i) => (
                <span key={f.label} className="flex items-center gap-1 whitespace-nowrap">
                  <button onClick={() => setView(f.view)} className={cx('rounded px-1.5 py-0.5 hover:bg-ink-100', view === f.view && 'font-medium text-ink-900')}>
                    {f.label}
                  </button>
                  {i < FLOW.length - 1 && <span className="text-ink-300">→</span>}
                </span>
              ))}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <span className="hidden rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200 sm:inline">Synthetic demo data</span>
              <div className="flex rounded-lg border border-ink-200 bg-white p-0.5 text-xs" title="Actions are recorded in the audit log under the selected role">
                {(['Recruiter', 'Hiring Manager'] as const).map((r) => (
                  <button key={r} onClick={() => actions.setActor(r)} className={cx('rounded-md px-2 py-1 font-medium transition-colors', state.actor === r ? 'bg-ink-900 text-white' : 'text-ink-500 hover:text-ink-900')}>
                    {r === 'Recruiter' ? 'Recruiter' : 'Hiring Mgr'}
                  </button>
                ))}
              </div>
            </div>
          </div>
          {/* Mobile nav */}
          <div className="flex items-center gap-2 border-t border-ink-100 px-4 py-2 lg:hidden">
            <select className="h-8 flex-1 rounded-md border border-ink-200 bg-white px-2 text-sm" value={view} onChange={(e) => setView(e.target.value as View)}>
              {NAV.flatMap((g) => g.items).map((it) => (
                <option key={it.id} value={it.id}>
                  {it.step ? `${it.step}. ` : ''}
                  {it.label}
                </option>
              ))}
            </select>
            <Button size="sm" variant="primary" onClick={() => setDemoStep(demoStep === null ? 0 : null)}>
              {demoStep === null ? '▶ Demo' : 'Exit'}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setWelcomeOpen(true)} aria-label="About this demo">
              ?
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setResetOpen(true)}>
              Reset
            </Button>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      </div>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                actions.reset();
                setResetOpen(false);
                setDemoStep(null);
                setView('dashboard');
                notify('Demo reset to the original synthetic dataset.');
              }}
            >
              Reset everything
            </Button>
          </>
        }
      >
        <p className="text-ink-600">This restores the original role, 15 synthetic candidates, scores, configuration and clears the audit log and calibration decisions. Your optional API key is kept.</p>
      </Modal>

      {toast && (
        <div className="toast-in fixed bottom-5 left-1/2 z-[70] -translate-x-1/2 rounded-lg bg-ink-900 px-4 py-2.5 text-sm text-white shadow-lg">{toast}</div>
      )}
    </div>
  );
}
