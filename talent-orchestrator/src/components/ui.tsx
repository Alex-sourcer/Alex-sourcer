// Presentation primitives. No business logic here.
import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import type { Confidence, MandatoryStatus, Tier } from '../types';
import { TIER_LABEL, TIER_STATUS } from '../engine/scoring';

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ');
}

export function Card({ children, className, title, subtitle, actions, id }: { children: ReactNode; className?: string; title?: ReactNode; subtitle?: ReactNode; actions?: ReactNode; id?: string }) {
  return (
    <section id={id} className={cx('rounded-xl border border-ink-200 bg-white shadow-panel', className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-ink-100 px-5 py-3.5">
          <div className="min-w-0">
            {title && <h3 className="text-sm font-semibold text-ink-900">{title}</h3>}
            {subtitle && <p className="mt-0.5 text-xs text-ink-500">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
export function Button({ variant = 'secondary', size = 'md', className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' }) {
  const v: Record<BtnVariant, string> = {
    primary: 'bg-ink-900 text-white hover:bg-ink-800 border-ink-900',
    secondary: 'bg-white text-ink-800 hover:bg-ink-50 border-ink-200',
    ghost: 'bg-transparent text-ink-600 hover:bg-ink-100 border-transparent',
    danger: 'bg-white text-rose-700 hover:bg-rose-50 border-rose-200',
    success: 'bg-emerald-600 text-white hover:bg-emerald-700 border-emerald-600',
  };
  return (
    <button
      {...props}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500/40 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' ? 'h-7 px-2.5 text-xs' : 'h-9 px-3.5 text-sm',
        v[variant],
        className,
      )}
    />
  );
}

export function Badge({ children, tone = 'neutral', className, title }: { children: ReactNode; tone?: 'neutral' | 'green' | 'amber' | 'red' | 'blue' | 'violet' | 'slate'; className?: string; title?: string }) {
  const t = {
    neutral: 'bg-ink-100 text-ink-700 ring-ink-200',
    green: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    amber: 'bg-amber-50 text-amber-800 ring-amber-200',
    red: 'bg-rose-50 text-rose-700 ring-rose-200',
    blue: 'bg-sky-50 text-sky-700 ring-sky-200',
    violet: 'bg-accent-50 text-accent-700 ring-accent-100',
    slate: 'bg-white text-ink-600 ring-ink-200',
  }[tone];
  return (
    <span title={title} className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset', t, className)}>
      {children}
    </span>
  );
}

export const TIER_STYLE: Record<Tier, { dot: string; badge: string; bar: string }> = {
  tier1: { dot: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-800 ring-emerald-200', bar: 'bg-emerald-500' },
  tier2: { dot: 'bg-sky-500', badge: 'bg-sky-50 text-sky-800 ring-sky-200', bar: 'bg-sky-500' },
  tier3: { dot: 'bg-amber-400', badge: 'bg-amber-50 text-amber-800 ring-amber-200', bar: 'bg-amber-400' },
  excluded: { dot: 'bg-ink-400', badge: 'bg-ink-100 text-ink-600 ring-ink-200', bar: 'bg-ink-300' },
};

export function TierBadge({ tier, overridden, withStatus }: { tier: Tier; overridden?: boolean; withStatus?: boolean }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset', TIER_STYLE[tier].badge)} title={overridden ? 'Manual override by recruiter' : 'Automatically calculated'}>
      <span className={cx('h-1.5 w-1.5 rounded-full', TIER_STYLE[tier].dot)} />
      {TIER_LABEL[tier]}
      {withStatus && <span className="font-normal opacity-80">· {TIER_STATUS[tier]}</span>}
      {overridden && <span className="font-normal">· manual</span>}
    </span>
  );
}

export const SCORE_STYLE = ['bg-rose-100 text-rose-800', 'bg-ink-100 text-ink-500', 'bg-amber-100 text-amber-800', 'bg-sky-100 text-sky-800', 'bg-emerald-100 text-emerald-800'];
export function scoreStyle(score: number, max: number) {
  if (max === 4) return SCORE_STYLE[score] ?? SCORE_STYLE[1];
  const r = score / max;
  if (score === 0) return SCORE_STYLE[0];
  return r >= 0.9 ? SCORE_STYLE[4] : r >= 0.7 ? SCORE_STYLE[3] : r >= 0.45 ? SCORE_STYLE[2] : SCORE_STYLE[1];
}

export function ScorePill({ score, max, title }: { score: number; max: number; title?: string }) {
  return (
    <span title={title} className={cx('inline-flex h-6 w-6 items-center justify-center rounded-md text-xs font-semibold tabular-nums', scoreStyle(score, max))}>
      {score}
    </span>
  );
}

export function ConfidenceTag({ c }: { c: Confidence }) {
  const tone = c === 'high' ? 'green' : c === 'medium' ? 'slate' : 'amber';
  return <Badge tone={tone}>{c === 'low' ? 'Low confidence' : c === 'medium' ? 'Medium confidence' : 'High confidence'}</Badge>;
}

export const MANDATORY_STYLE: Record<MandatoryStatus, { label: string; cls: string; icon: string }> = {
  met: { label: 'Met', cls: 'bg-emerald-500 text-white', icon: '✓' },
  unclear: { label: 'Needs clarification', cls: 'bg-amber-100 text-amber-800 ring-1 ring-inset ring-amber-300', icon: '?' },
  not_met: { label: 'Confirmed not met', cls: 'bg-rose-500 text-white', icon: '×' },
};

export function MandatoryDot({ status, title }: { status: MandatoryStatus; title?: string }) {
  const s = MANDATORY_STYLE[status];
  return (
    <span title={title ?? s.label} className={cx('inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold', s.cls)}>
      {s.icon}
    </span>
  );
}

export function SimulatedTag({ source = 'simulated' }: { source?: 'simulated' | 'claude' | 'seed' }) {
  if (source === 'claude') return <Badge tone="violet" title="Generated by the Claude API using your key">● AI-generated (Claude)</Badge>;
  return <Badge tone="amber" title="Rule-based simulation running locally — not a real AI model output">◌ Simulated AI</Badge>;
}

export function IllustrativeTag({ children = 'Illustrative demo data' }: { children?: ReactNode }) {
  return <Badge tone="amber">{children}</Badge>;
}

export function SyntheticTag() {
  return <Badge tone="slate" title="Entirely fictional profile created for this demo">Synthetic profile</Badge>;
}

export function Field({ label, hint, children, className }: { label: ReactNode; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1 block text-xs font-medium text-ink-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-ink-400">{hint}</span>}
    </label>
  );
}

const inputCls = 'w-full rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20';
export const INPUT_CLS = inputCls;
export const SELECT_CLS = 'h-9 rounded-lg border border-ink-200 bg-white px-2.5 text-sm text-ink-800 focus:border-accent-500 focus:outline-none focus:ring-2 focus:ring-accent-500/20';

/** Text input that commits on blur/Enter, so typing doesn't spam the audit log. */
export function CommitInput({ value, onCommit, className, placeholder, type = 'text' }: { value: string | number; onCommit: (v: string) => void; className?: string; placeholder?: string; type?: string }) {
  const [v, setV] = useState(String(value));
  useEffect(() => setV(String(value)), [value]);
  return (
    <input
      type={type}
      className={cx(inputCls, className)}
      value={v}
      placeholder={placeholder}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v !== String(value) && onCommit(v)}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  );
}

export function CommitTextarea({ value, onCommit, rows = 3, className, placeholder }: { value: string; onCommit: (v: string) => void; rows?: number; className?: string; placeholder?: string }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return <textarea rows={rows} className={cx(inputCls, 'resize-y', className)} value={v} placeholder={placeholder} onChange={(e) => setV(e.target.value)} onBlur={() => v !== value && onCommit(v)} />;
}

export function EditableList({ items, onChange, placeholder = 'Add item…', chip }: { items: string[]; onChange: (items: string[]) => void; placeholder?: string; chip?: boolean }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const t = draft.trim();
    if (!t) return;
    onChange([...items, t]);
    setDraft('');
  };
  return (
    <div>
      <div className={chip ? 'flex flex-wrap gap-1.5' : 'space-y-1.5'}>
        {items.map((it, i) =>
          chip ? (
            <span key={i} className="group inline-flex items-center gap-1 rounded-md bg-ink-100 px-2 py-1 text-xs text-ink-800">
              {it}
              <button className="text-ink-400 hover:text-rose-600" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove ${it}`}>
                ×
              </button>
            </span>
          ) : (
            <div key={i} className="group flex items-start gap-2 rounded-lg border border-ink-100 bg-ink-50/60 px-3 py-2 text-sm text-ink-800">
              <span className="flex-1">{it}</span>
              <button className="text-ink-400 opacity-60 hover:text-rose-600 group-hover:opacity-100" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label="Remove">
                ×
              </button>
            </div>
          ),
        )}
      </div>
      <div className="mt-2 flex gap-2">
        <input className={cx(inputCls, 'h-8 py-1 text-xs')} value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <Button size="sm" onClick={add}>
          Add
        </Button>
      </div>
    </div>
  );
}

export function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          const ta = document.createElement('textarea');
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          ta.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? 'Copied ✓' : label}
    </Button>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: ReactNode; tone?: 'default' | 'green' | 'amber' }) {
  return (
    <div className="rounded-xl border border-ink-200 bg-white p-4 shadow-panel">
      <div className="text-xs font-medium text-ink-500">{label}</div>
      <div className={cx('mt-1.5 text-2xl font-semibold tabular-nums tracking-tight', tone === 'green' ? 'text-emerald-700' : tone === 'amber' ? 'text-amber-700' : 'text-ink-900')}>{value}</div>
      {hint && <div className="mt-1 text-[11px] text-ink-400">{hint}</div>}
    </div>
  );
}

export function Bar({ value, max, className, color = 'bg-ink-800' }: { value: number; max: number; className?: string; color?: string }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-ink-100', className)}>
      <div className={cx('h-full rounded-full transition-all duration-500', color)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function MatchBar({ match, threshold }: { match: number; threshold: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cx('w-11 text-right text-xs font-semibold tabular-nums', match >= threshold ? 'text-ink-900' : 'text-ink-400')}>{match}%</span>
      <div className="relative h-1.5 w-20 rounded-full bg-ink-100">
        <div className={cx('absolute inset-y-0 left-0 rounded-full transition-all duration-500', match >= threshold ? 'bg-ink-800' : 'bg-ink-300')} style={{ width: `${Math.min(100, match)}%` }} />
        <div className="absolute -top-0.5 h-2.5 w-px bg-rose-400" style={{ left: `${threshold}%` }} title={`Outreach threshold ${threshold}%`} />
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (t: T) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-ink-200">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={cx('-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition-colors', value === t.id ? 'border-ink-900 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-800')}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 max-w-3xl">
        {eyebrow && <div className="mb-1 text-xs font-medium uppercase tracking-wider text-ink-400">{eyebrow}</div>}
        <h1 className="text-xl font-semibold tracking-tight text-ink-900 sm:text-2xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-ink-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Callout({ children, tone = 'neutral', title }: { children: ReactNode; tone?: 'neutral' | 'amber' | 'blue'; title?: ReactNode }) {
  const t = { neutral: 'border-ink-200 bg-ink-50 text-ink-700', amber: 'border-amber-200 bg-amber-50 text-amber-900', blue: 'border-sky-200 bg-sky-50 text-sky-900' }[tone];
  return (
    <div className={cx('rounded-lg border px-4 py-3 text-xs leading-relaxed', t)}>
      {title && <div className="mb-0.5 font-semibold">{title}</div>}
      {children}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink-900/30 p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div className="w-full max-w-md rounded-xl border border-ink-200 bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="border-b border-ink-100 px-5 py-3.5 text-sm font-semibold">{title}</div>
        <div className="space-y-3 p-5 text-sm">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-ink-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-lg border border-dashed border-ink-200 px-4 py-8 text-center text-sm text-ink-400">{children}</div>;
}
