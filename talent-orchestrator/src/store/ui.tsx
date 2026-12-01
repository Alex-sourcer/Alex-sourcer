// Ephemeral UI state (navigation, open panels, demo mode). Not persisted, except the view in the URL hash.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type View = 'dashboard' | 'role' | 'market' | 'discovery' | 'shortlist' | 'calibration' | 'governance' | 'settings';
export type ShortlistTab = 'tiers' | 'matrix' | 'guide';

export const VIEWS: View[] = ['dashboard', 'role', 'market', 'discovery', 'shortlist', 'calibration', 'governance', 'settings'];

function viewFromHash(): View {
  const h = window.location.hash.replace('#/', '').split('/')[0] as View;
  return VIEWS.includes(h) ? h : 'dashboard';
}

function useUIValue() {
  const [view, setViewState] = useState<View>(viewFromHash);
  const [shortlistTab, setShortlistTab] = useState<ShortlistTab>('tiers');
  const [openCandidate, setOpenCandidate] = useState<string | null>(null);
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [welcomeOpen, setWelcomeOpen] = useState(false);

  useEffect(() => {
    const onHash = () => setViewState(viewFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const setView = useCallback((v: View) => {
    setViewState(v);
    if (window.location.hash !== `#/${v}`) window.history.replaceState(null, '', `#/${v}`);
    window.scrollTo({ top: 0 });
  }, []);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 3200);
  }, []);

  return { view, setView, shortlistTab, setShortlistTab, openCandidate, setOpenCandidate, demoStep, setDemoStep, highlight, setHighlight, toast, notify, welcomeOpen, setWelcomeOpen };
}

type UI = ReturnType<typeof useUIValue>;
const UIContext = createContext<UI | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const value = useUIValue();
  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI(): UI {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within UIProvider');
  return ctx;
}
