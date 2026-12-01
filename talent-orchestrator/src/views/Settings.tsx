import { useState } from 'react';
import { Button, Callout, Card, cx, Field, INPUT_CLS, PageHeader } from '../components/ui';
import { DEFAULT_MODEL } from '../store/seed';
import { STORAGE_KEY, useStore } from '../store/store';
import { useUI } from '../store/ui';

export function Settings() {
  const { state, actions } = useStore();
  const { notify } = useUI();
  const [key, setKey] = useState(state.ai.apiKey);
  const [model, setModel] = useState(state.ai.model);

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ ...state, ai: { ...state.ai, apiKey: '' } }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'talent-orchestrator-export.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="max-w-3xl">
      <PageHeader eyebrow="Settings" title="Settings" description="Optional AI integration and local data management." />
      <Card title="Optional: real AI extraction with Claude" subtitle="The core demo works fully without this.">
        <div className="space-y-3">
          {import.meta.env.VITE_HOSTED === 'true' && (
            <Callout tone="blue" title="Shared web version">
              Real AI extraction is only available when running the app locally (see README). Everything else works here.
            </Callout>
          )}
          <Field label="Anthropic API key" hint="Stored only in this browser's localStorage. Requests go directly from your browser to the Anthropic API.">
            <input type="password" className={INPUT_CLS} value={key} onChange={(e) => setKey(e.target.value)} placeholder="sk-ant-…" autoComplete="off" />
          </Field>
          <Field label="Model" hint={`Default: ${DEFAULT_MODEL}`}>
            <input className={INPUT_CLS} value={model} onChange={(e) => setModel(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <Button
              variant="primary"
              onClick={() => {
                actions.setAi({ apiKey: key.trim(), model: model.trim() || DEFAULT_MODEL });
                notify(key.trim() ? 'API key saved locally. "Extract with Claude" is now available.' : 'API key cleared.');
              }}
            >
              Save
            </Button>
            {state.ai.apiKey && (
              <Button
                variant="ghost"
                onClick={() => {
                  setKey('');
                  actions.setAi({ apiKey: '' });
                  notify('API key removed.');
                }}
              >
                Remove key
              </Button>
            )}
          </div>
          <Callout tone="amber" title="Proof-of-concept only">
            Calling the API from the browser exposes the key to anyone with access to this machine's browser profile. In production, route AI calls through a backend service and never send real candidate data without a lawful basis and a data-processing agreement.
          </Callout>
        </div>
      </Card>

      <Card className="mt-4" title="Local data" subtitle={`All state is persisted in localStorage under "${STORAGE_KEY}".`}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={exportData}>Export JSON (key excluded)</Button>
        </div>
        <p className={cx('mt-3 text-xs text-ink-500')}>Use “Reset demo data” in the sidebar to restore the original synthetic dataset.</p>
      </Card>
    </div>
  );
}
