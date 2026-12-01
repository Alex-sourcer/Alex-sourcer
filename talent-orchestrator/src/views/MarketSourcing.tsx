import { useStore } from '../store/store';
import { useUI } from '../store/ui';
import { Badge, Callout, Card, CommitInput, CommitTextarea, CopyButton, cx, EditableList, Field, IllustrativeTag, PageHeader } from '../components/ui';

export function MarketSourcing() {
  const { state, actions } = useStore();
  const { highlight } = useUI();
  const m = state.market;
  const fmt = (n: number) => `€${Math.round(n / 1000)}k`;
  const lo = m.salary.p25 * 0.85;
  const hi = m.salary.p75 * 1.1;
  const pos = (n: number) => `${((n - lo) / (hi - lo)) * 100}%`;
  const channels = ['LinkedIn Boolean', 'Google X-Ray', 'GitHub'] as const;

  return (
    <div>
      <PageHeader
        eyebrow="Step 2 · Market Mapping → Sourcing Strategy"
        title="Market Intelligence & Sourcing Strategy"
        description="A structured map of where the talent is, what it costs and how to reach it. All market figures and companies are illustrative demonstration data, not verified research."
      />
      <Callout tone="amber" title="Illustrative data">
        Salary bands, talent pools and target companies are fictional examples created for this demo. Validate against a real compensation benchmark and your own market research before making decisions.
      </Callout>

      <div className={cx('mt-4 grid gap-4 lg:grid-cols-3', highlight === 'market' && 'demo-highlight')}>
        <Card title="Illustrative salary range" subtitle="Base salary, annual" actions={<IllustrativeTag />} className="lg:col-span-2">
          <div className="relative mx-2 mt-6 h-16">
            <div className="absolute top-6 h-2 w-full rounded-full bg-ink-100" />
            <div className="absolute top-6 h-2 rounded-full bg-ink-800/80" style={{ left: pos(m.salary.p25), width: `calc(${pos(m.salary.p75)} - ${pos(m.salary.p25)})` }} />
            {(['p25', 'p50', 'p75'] as const).map((k) => (
              <div key={k} className="absolute -translate-x-1/2 text-center" style={{ left: pos(m.salary[k]) }}>
                <div className="text-[11px] font-medium uppercase text-ink-400">{k}</div>
                <div className="mx-auto mt-1 h-4 w-0.5 bg-ink-900" />
                <div className="mt-2 text-sm font-semibold tabular-nums">{fmt(m.salary[k])}</div>
              </div>
            ))}
          </div>
          <div className="mt-8 grid grid-cols-3 gap-3">
            {(['p25', 'p50', 'p75'] as const).map((k) => (
              <Field key={k} label={`${k.toUpperCase()} (${m.currency})`}>
                <CommitInput type="number" value={m.salary[k]} onCommit={(v) => actions.updateMarket({ salary: { ...m.salary, [k]: Math.max(0, Number(v) || 0) } })} />
              </Field>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-ink-400">{m.salary.note}</p>
        </Card>

        <Card title="Alternative job titles" subtitle="Widen search beyond the exact title">
          <EditableList chip items={m.alternativeTitles} onChange={(v) => actions.updateMarket({ alternativeTitles: v })} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Potential talent pools">
          <EditableList items={m.talentPools} onChange={(v) => actions.updateMarket({ talentPools: v })} />
        </Card>
        <Card title="Target companies" subtitle="Fictional archetypes" actions={<IllustrativeTag>Fictional</IllustrativeTag>}>
          <ul className="space-y-2">
            {m.targetCompanies.map((t) => (
              <li key={t.name} className="rounded-lg border border-ink-100 px-3 py-2">
                <div className="text-sm font-medium">{t.name}</div>
                <div className="text-xs text-ink-500">{t.why}</div>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Geographic considerations">
          <EditableList items={m.geography} onChange={(v) => actions.updateMarket({ geography: v })} />
        </Card>
      </div>

      <Card className={cx('mt-4', highlight === 'queries' && 'demo-highlight')} title="Sourcing queries" subtitle="Editable and copy-ready. Run them manually in each platform — this app does not scrape or query external services.">
        <div className="grid gap-5 lg:grid-cols-3">
          {channels.map((ch) => (
            <div key={ch}>
              <div className="mb-2 flex items-center gap-2">
                <Badge tone={ch === 'LinkedIn Boolean' ? 'blue' : ch === 'Google X-Ray' ? 'amber' : 'neutral'}>{ch}</Badge>
              </div>
              <div className="space-y-3">
                {m.queries
                  .filter((q) => q.channel === ch)
                  .map((q) => (
                    <div key={q.id} className="rounded-lg border border-ink-200 p-3">
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-ink-700">{q.label}</span>
                        <CopyButton text={q.query} />
                      </div>
                      <CommitTextarea rows={4} className="font-mono text-[11px] leading-relaxed" value={q.query} onCommit={(v) => actions.updateQuery(q.id, v)} />
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-4" title="Potential sourcing challenges">
        <EditableList items={m.challenges} onChange={(v) => actions.updateMarket({ challenges: v })} />
      </Card>
    </div>
  );
}
