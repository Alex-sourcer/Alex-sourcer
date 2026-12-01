// Application store: single state tree persisted to localStorage.
// Every mutation that affects a candidate assessment or the evaluation framework
// writes an audit entry (who, what, when) to support human oversight.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { assess, type Assessment, TIER_LABEL } from '../engine/scoring';
import type {
  Actor,
  AppState,
  CalibrationDecision,
  Competency,
  Confidence,
  MandatoryRequirement,
  MandatoryStatus,
  ReviewStatus,
  Tier,
} from '../types';
import { createSeedState, emptyOverlay, STATE_VERSION } from './seed';

export const STORAGE_KEY = 'talent-orchestrator:state';

function load(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed.version === STATE_VERSION) return parsed;
    }
  } catch {
    /* storage unavailable or corrupted → fall back to seed */
  }
  return createSeedState();
}

let auditCounter = 0;
const uid = () => `${Date.now().toString(36)}-${(auditCounter++).toString(36)}`;

interface AuditInput {
  action: string;
  detail: string;
  candidateId?: string;
  actor?: Actor;
}

type Mutator = (draft: AppState) => void;

const REVIEW_LABEL: Record<ReviewStatus, string> = {
  pending: 'Pending review',
  approved_outreach: 'Approved for outreach',
  approved_exclusion: 'Exclusion confirmed',
  exploratory: 'Exploratory',
  on_hold: 'On hold',
};
export { REVIEW_LABEL };

function useStoreValue() {
  const [state, setState] = useState<AppState>(load);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* ignore quota / private mode */
    }
  }, [state]);

  const commit = useCallback((mutator: Mutator, audit?: AuditInput | AuditInput[]) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      mutator(draft);
      const entries = audit ? (Array.isArray(audit) ? audit : [audit]) : [];
      for (const a of entries) {
        draft.audit.unshift({ id: uid(), ts: new Date().toISOString(), actor: a.actor ?? draft.actor, candidateId: a.candidateId, action: a.action, detail: a.detail });
      }
      return draft;
    });
  }, []);

  const name = (id: string) => stateRef.current.candidates.find((c) => c.id === id)?.name ?? id;
  const compName = (id: string) => stateRef.current.role.competencies.find((c) => c.id === id)?.name ?? id;
  const reqLabel = (id: string) => stateRef.current.role.mandatory.find((m) => m.id === id)?.label ?? id;

  const actions = useMemo(
    () => ({
      commit,
      setActor: (actor: AppState['actor']) => commit((d) => void (d.actor = actor)),
      setJobDescription: (text: string) => commit((d) => void (d.jobDescription = text)),
      applyExtraction: (patch: Partial<AppState['role']>, source: 'simulated' | 'claude', notes: string[]) =>
        commit(
          (d) => {
            d.role = { ...d.role, ...patch };
            d.extraction = { source, at: new Date().toISOString(), notes };
          },
          { actor: source === 'claude' ? 'AI (Claude)' : 'AI (simulated)', action: 'Role intelligence extracted', detail: 'Structured hiring criteria generated from the job description — pending recruiter review.' },
        ),
      updateRole: (patch: Partial<AppState['role']>, auditDetail?: string) =>
        commit((d) => void (d.role = { ...d.role, ...patch }), auditDetail ? { action: 'Role criteria edited', detail: auditDetail } : undefined),
      updateCompetency: (id: string, patch: Partial<Competency>) =>
        commit(
          (d) => {
            const c = d.role.competencies.find((x) => x.id === id);
            if (c) Object.assign(c, patch);
          },
          { action: 'Competency definition edited', detail: `${compName(id)}: updated ${Object.keys(patch).join(', ')}.` },
        ),
      addCompetency: () =>
        commit(
          (d) => {
            const id = `comp_${uid()}`;
            d.role.competencies.push({ id, name: 'New competency', lookingFor: '', strong: '', solid: '', weak: '', insufficient: '' });
          },
          { action: 'Competency added', detail: 'New competency added. Existing candidates default to "No evidence" (1) for it — not a mismatch.' },
        ),
      removeCompetency: (id: string) =>
        commit((d) => void (d.role.competencies = d.role.competencies.filter((c) => c.id !== id)), { action: 'Competency removed', detail: `${compName(id)} removed from the evaluation framework.` }),
      updateMandatory: (id: string, patch: Partial<MandatoryRequirement>, why?: string) =>
        commit(
          (d) => {
            const m = d.role.mandatory.find((x) => x.id === id);
            if (m) Object.assign(m, patch);
          },
          {
            action: patch.active === undefined ? 'Mandatory requirement edited' : patch.active ? 'Mandatory requirement re-activated' : 'Mandatory requirement relaxed',
            detail: `${reqLabel(id)}${patch.active === false ? ' moved to nice-to-have (no longer gates tiers)' : ''}${why ? ` — ${why}` : ''}.`,
          },
        ),
      addMandatory: (label: string, description: string) =>
        commit(
          (d) => void d.role.mandatory.push({ id: `m_${uid()}`, label, description, active: true }),
          { action: 'Mandatory requirement added', detail: `"${label}" added. All candidates start as "Needs clarification" until evidence is recorded.` },
        ),
      removeMandatory: (id: string) =>
        commit((d) => void (d.role.mandatory = d.role.mandatory.filter((m) => m.id !== id)), { action: 'Mandatory requirement removed', detail: `${reqLabel(id)} removed.` }),
      setMandatoryStatus: (candidateId: string, reqId: string, status: MandatoryStatus, evidence?: string) =>
        commit(
          (d) => {
            const c = d.candidates.find((x) => x.id === candidateId);
            if (!c) return;
            const prev = c.mandatory[reqId] ?? { status: 'unclear', evidence: '' };
            c.mandatory[reqId] = { status, evidence: evidence ?? prev.evidence };
          },
          { candidateId, action: 'Mandatory assessment changed', detail: `${name(candidateId)} · ${reqLabel(reqId)} → ${status.replace('_', ' ')}${evidence ? ` (evidence: "${evidence}")` : ''}.` },
        ),
      setMandatoryEvidence: (candidateId: string, reqId: string, evidence: string) =>
        commit((d) => {
          const c = d.candidates.find((x) => x.id === candidateId);
          if (!c) return;
          c.mandatory[reqId] = { status: c.mandatory[reqId]?.status ?? 'unclear', evidence };
        }),
      setScore: (candidateId: string, compId: string, score: number, evidence?: string, confidence?: Confidence) => {
        const c = stateRef.current.candidates.find((x) => x.id === candidateId);
        const prev = c?.scores[compId]?.score ?? 1;
        commit(
          (d) => {
            const cand = d.candidates.find((x) => x.id === candidateId);
            if (!cand) return;
            const cur = cand.scores[compId] ?? { score: 1, confidence: 'low' as Confidence, evidence: '' };
            cand.scores[compId] = { score, evidence: evidence ?? cur.evidence, confidence: confidence ?? cur.confidence };
          },
          { candidateId, action: 'Score changed', detail: `${name(candidateId)} · ${compName(compId)}: ${prev} → ${score}${evidence ? ` (evidence: "${evidence}")` : ''}.` },
        );
      },
      setEvidence: (candidateId: string, compId: string, evidence: string) =>
        commit(
          (d) => {
            const cand = d.candidates.find((x) => x.id === candidateId);
            if (!cand) return;
            const cur = cand.scores[compId] ?? { score: 1, confidence: 'low' as Confidence, evidence: '' };
            cand.scores[compId] = { ...cur, evidence };
          },
          { candidateId, action: 'Evidence edited', detail: `${name(candidateId)} · ${compName(compId)}: "${evidence}".` },
        ),
      setConfidence: (candidateId: string, compId: string, confidence: Confidence) =>
        commit((d) => {
          const cand = d.candidates.find((x) => x.id === candidateId);
          if (!cand) return;
          const cur = cand.scores[compId] ?? { score: 1, confidence: 'low' as Confidence, evidence: '' };
          cand.scores[compId] = { ...cur, confidence };
        }),
      setTierOverride: (candidateId: string, tier: Tier | null, reason: string) =>
        commit(
          (d) => {
            const o = (d.overlays[candidateId] ??= emptyOverlay());
            o.tierOverride = tier;
            o.overrideReason = tier ? reason : '';
          },
          { candidateId, action: tier ? 'Manual tier override' : 'Tier override removed', detail: tier ? `${name(candidateId)} → ${TIER_LABEL[tier]}. Reason: ${reason}` : `${name(candidateId)} returned to the automatically calculated tier.` },
        ),
      setNotes: (candidateId: string, notes: string) =>
        commit(
          (d) => void ((d.overlays[candidateId] ??= emptyOverlay()).notes = notes),
          { candidateId, action: 'Recruiter note saved', detail: `${name(candidateId)}: "${notes.slice(0, 140)}${notes.length > 140 ? '…' : ''}"` },
        ),
      /** Returns an error message when blocked (e.g. exploratory cap reached). */
      setReview: (candidateId: string, review: ReviewStatus): string | null => {
        const s = stateRef.current;
        if (review === 'exploratory') {
          const count = Object.entries(s.overlays).filter(([id, o]) => o.review === 'exploratory' && id !== candidateId).length;
          if (count >= s.config.maxExploratory) return `Exploratory limit reached (${s.config.maxExploratory}). Change the limit in Scoring Guide & Configuration or release another candidate.`;
        }
        commit(
          (d) => void ((d.overlays[candidateId] ??= emptyOverlay()).review = review),
          { candidateId, action: 'Recruiter review decision', detail: `${name(candidateId)} → ${REVIEW_LABEL[review]}.${review === 'approved_outreach' ? ' (No message is sent by the system.)' : ''}` },
        );
        return null;
      },
      toggleCalibration: (candidateId: string, selected?: boolean) =>
        commit((d) => {
          const o = (d.overlays[candidateId] ??= emptyOverlay());
          o.calibration.selected = selected ?? !o.calibration.selected;
        }),
      setCalibrationDecision: (candidateId: string, decision: CalibrationDecision, reason: string) =>
        commit(
          (d) => {
            const o = (d.overlays[candidateId] ??= emptyOverlay());
            o.calibration.decision = decision;
            o.calibration.reason = reason;
            o.calibration.selected = true;
          },
          { candidateId, action: 'Calibration decision', detail: `${name(candidateId)} → ${decision ?? 'cleared'}${reason ? `. Reason: ${reason}` : ''}` },
        ),
      setHmFeedback: (candidateId: string, text: string) =>
        commit((d) => void ((d.overlays[candidateId] ??= emptyOverlay()).calibration.hmFeedback = text), { candidateId, action: 'Hiring manager feedback', detail: `${name(candidateId)}: "${text.slice(0, 140)}"` }),
      snapshotBaseline: () =>
        commit(
          (d) => {
            for (const c of d.candidates) d.calibrationBaseline[c.id] = assess(c, d.role, d.config, d.overlays[c.id]).tier;
          },
          { action: 'Calibration baseline captured', detail: 'Current tiers saved as the reference point for ranking movement.' },
        ),
      updateSummary: (patch: Partial<AppState['calibrationSummary']>) => commit((d) => void Object.assign(d.calibrationSummary, patch)),
      updateConfig: (patch: Partial<AppState['config']>, detail: string) => commit((d) => void Object.assign(d.config, patch), { action: 'Scoring configuration changed', detail }),
      updateTierRules: (patch: Partial<AppState['config']['tierRules']>, detail: string) => commit((d) => void Object.assign(d.config.tierRules, patch), { action: 'Tier rule changed', detail }),
      updateMarket: (patch: Partial<AppState['market']>) => commit((d) => void Object.assign(d.market, patch)),
      updateQuery: (id: string, query: string) =>
        commit((d) => {
          const q = d.market.queries.find((x) => x.id === id);
          if (q) q.query = query;
        }),
      updateImpact: (patch: Partial<AppState['impact']>) => commit((d) => void Object.assign(d.impact, patch)),
      setAi: (patch: Partial<AppState['ai']>) => commit((d) => void Object.assign(d.ai, patch)),
      reset: () => {
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          /* ignore */
        }
        const seed = createSeedState();
        // keep the API key so a reset does not wipe the optional integration
        seed.ai = { ...stateRef.current.ai };
        setState(seed);
      },
    }),
    [commit],
  );

  const assessments = useMemo(() => {
    const map: Record<string, Assessment> = {};
    for (const c of state.candidates) map[c.id] = assess(c, state.role, state.config, state.overlays[c.id]);
    return map;
  }, [state.candidates, state.role, state.config, state.overlays]);

  return { state, actions, assessments };
}

type Store = ReturnType<typeof useStoreValue>;
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}
