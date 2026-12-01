# Talent Orchestrator — AI-Powered Talent Intelligence & Calibration

A standalone proof of concept showing how a Talent Engineer can build systems that improve **how an organisation hires**: from a job description to structured criteria, market mapping, evidence-based scoring, a pre-curated shortlist and a hiring-manager calibration workspace — with humans in control at every step.

> **All data is synthetic.** Every candidate, company, salary figure and evidence source is fictional and created for demonstration. No real profiles, links, proprietary information or personal data are used.

**Live demo:** https://claude.ai/artifact/7JoPygx8pmX94tpHzuFS3t (web build without the optional Claude extension; build it yourself with `npm run build:hosted`).

---

## Quick start

Requirements: **Node.js 18+** (tested with Node 22) and npm.

```bash
cd talent-orchestrator
npm install
npm run dev
```

Open **http://localhost:5173**. No API keys, accounts or external services are needed.

Other commands:

```bash
npm test          # unit tests for the scoring engine and JD parser (Vitest)
npm run build     # type-check + production build into dist/
npm run preview   # serve the production build locally
```

Click **▶ Guided demo** in the sidebar for a 3–5 minute walkthrough. **Reset demo data** restores the original dataset at any time.

---

## Workflow

`Job Description → Role Intelligence → Market Mapping → Sourcing Strategy → Candidate Discovery → Structured Scoring → Pre-Curated List → Hiring Manager Calibration`

| Area | What it does |
|---|---|
| **Talent Intelligence** (dashboard) | Totals, tiers, mandatory-requirement compliance, average match, clarification needs, outreach readiness, most common competency gaps, mandatory bottlenecks, calibration progress, editable business-impact calculator (labelled as estimates). |
| **1. Role Intelligence** | Paste a JD → extract title, location, seniority, years (guidance only), tech, domain, scope, 3 mandatory requirements, nice-to-haves, calibration questions. Everything editable. |
| **2. Market & Sourcing** | Illustrative P25/P50/P75 salary, talent pools, fictional target-company archetypes, alternative titles, geography, editable + copyable LinkedIn Boolean, Google X-Ray and GitHub queries, sourcing challenges. |
| **3. Candidate Discovery** | 15 fictional profiles across six background types, with evidence completeness indicators. |
| **4. Pre-Curated List** | **Candidate Tiers** (filters, sorting, manual overrides with reason, notes, detailed assessment panel), **Scoring Matrix** (8 × 0–4 scores editable inline, live totals/match/tier, evidence, risks, questions), **Scoring Guide & Configuration** (editable competency guide and all rules). |
| **5. HM Calibration** | Select & compare candidates side by side, capture HM feedback, approve/hold/reject with mandatory reasons, relax/re-activate/add mandatory requirements, edit competency definitions, live ranking with movement vs. baseline, calibration summary. |
| **Responsible AI & Audit** | Principles, simulated-vs-real labelling, full filterable audit log. |
| **Settings** | Optional Claude API key, JSON export. |

### Scoring model

* 8 competencies × 0–4 points = **32 max** (all configurable).
* **Match % = total score / maximum possible score × 100.**
* Scale: 4 Strong · 3 Solid · 2 Weak · **1 No evidence** · **0 Confirmed mismatch**. Missing information is never treated as a mismatch.
* Default tier rules (all configurable):
  * **Tier 1 — Contact now:** match ≥ 75% and all mandatory requirements met.
  * **Tier 2 — Contact and clarify:** match ≥ 75%, none confirmed unmet, up to 1 needing clarification.
  * **Tier 3 — On hold:** below threshold or substantial clarification needed.
  * **Excluded — Do not contact:** a non-negotiable requirement is *confirmed* unmet — suggested only; a recruiter must confirm.
* Max 3 exploratory candidates outside mandatory requirements (configurable, enforced).
* Years of experience, company names and location are shown as context but are **not** inputs to the score.

---

## Architecture

```
src/
  types/          Domain types (framework-free)
  data/           Synthetic data: role + JD, market intel, 15 candidates
  engine/         Business logic (pure functions, no React)
    scoring.ts      totals, match %, mandatory summary, tier rules, uncertainty, next action, aggregations
    jdParser.ts     simulated (rule-based) JD → criteria extraction
    calibration.ts  simulated calibration-summary drafting
    claude.ts       OPTIONAL real AI extraction via the Anthropic SDK (lazy-loaded)
  store/          State (React context) + localStorage persistence + audit logging; UI/navigation state
  components/     Presentation primitives, layout, candidate detail drawer
  views/          One file per screen
  demo/           Guided demo mode
```

* **React 18 + TypeScript + Tailwind CSS**, built with Vite. Runtime dependencies: `react`, `react-dom`, and `@anthropic-ai/sdk` (only loaded when the optional AI extension is used).
* **Persistence:** the whole state lives in `localStorage` (`talent-orchestrator:state`). Reload-safe; reset from the sidebar.
* **Scoring engine** is pure and unit-tested (`src/engine/*.test.ts`).

---

## Simulated vs. genuinely operational

| Feature | Status |
|---|---|
| JD extraction ("Extract criteria") | **Simulated AI** — deterministic rule-based parser running locally. Labelled "◌ Simulated AI". |
| JD extraction with Claude | **Real AI (optional)** — uses your own Anthropic API key (Settings). Labelled "● AI-generated (Claude)". |
| Candidate profiles and initial scores/evidence | **Synthetic, pre-authored** — stand-in for an AI pre-assessment. Labelled as simulated. |
| Calibration summary draft | **Simulated** — template logic over current data. |
| Market data, salaries, target companies | **Illustrative demo data**, not research. |
| Scoring engine, match %, tier rules, overrides, approvals, exploratory cap, calibration recalculation, audit log, persistence, impact calculator | **Fully operational.** |
| Outreach, scraping, ATS sync | **Not implemented by design.** "Approve outreach" records a decision only — no message is sent. |

### Optional: Claude integration

1. Get an API key at console.anthropic.com.
2. In the app: **Settings → Anthropic API key → Save**.
3. In **Role Intelligence**, click **Extract with Claude (optional)**.

The call uses structured outputs (JSON schema), model `claude-opus-5-5` by default (editable), with server-side refusal fallbacks enabled. The key is stored only in your browser's localStorage and the request goes directly from the browser to the Anthropic API — acceptable for a local PoC, **not** for production (see next steps).

---

## Responsible AI & human oversight

* Evidence + confidence attached to every score; uncertainty level per candidate.
* "No evidence" (1) is distinct from "confirmed mismatch" (0); new requirements start as "needs clarification" for everyone.
* Recruiter approval required before outreach or exclusion; the system never contacts or rejects anyone.
* Manual overrides of scores, evidence, mandatory status and tiers; overrides require a reason and keep the automatic tier visible.
* Transparent, editable rules and competency definitions.
* Audit log of every material change (actor: Recruiter / Hiring Manager / System / AI).
* No protected characteristics or personal attributes are used; years of experience and company prestige are not scoring inputs.

---

## Suggested 3-minute demo script (for a founder)

1. **(0:00) Hook.** "Most hiring problems aren't sourcing problems — they're alignment problems. This is a system that makes the recruiter–HM decision explicit, evidence-based and auditable."
2. **(0:15) Role Intelligence.** Click *Extract criteria*. "A JD becomes structured criteria: 3 mandatory requirements, 8 competencies, and the calibration questions I'd bring to the hiring manager. I own every field."
3. **(0:40) Market & Sourcing.** "Salary bands, pools, alternative titles and copy-ready Boolean/X-Ray/GitHub strings. Market numbers are illustrative here; in production they'd come from a benchmark."
4. **(1:00) Scoring Matrix.** "15 synthetic candidates, 8 competencies, 0–4 with evidence. Match = score/32. Change a score and everything recalculates."
5. **(1:25) Clarification case — Jonas.** "Great distributed-systems engineer, no visible fintech. The system says *no evidence*, not *no*. He's Tier 2: contact and clarify."
6. **(1:45) Recruiter correction.** Apply the correction: "After a screening call I add evidence; he moves to Tier 1 and it's logged."
7. **(2:10) Calibration.** "The HM agrees payments is learnable — I relax that requirement and three candidates move up live. Decisions need a reason; the summary writes itself as a draft."
8. **(2:40) Impact.** "6 hours → 2 hours per search is an assumption, editable. At 8 searches/month that's ~32 hours back. We'd validate it with real time-tracking."
9. **(2:55) Close.** "AI drafts, humans decide, everything is auditable."

The built-in **Guided demo** follows the same 8 steps with one-click actions.

---

## Known limitations

* Single-user, single-role, browser-only; no authentication, roles/permissions or multi-device sync.
* The simulated JD parser is heuristic (keyword/section based). Mandatory-requirement slots are reused by position so the synthetic candidate assessments stay linked when re-extracting.
* Candidate scores are pre-authored synthetic data; there is no CV parsing.
* Storing an API key in localStorage and calling the API from the browser is only suitable for a local demo.
* Audit log is append-only in the UI but stored in localStorage, so it is not tamper-proof.
* Business-impact figures are assumptions, not measurements.

## Next steps toward production

1. **Backend + auth:** move state to a database (e.g. Postgres) behind an API with SSO, role-based access (recruiter, HM, admin) and an immutable audit store.
2. **Real AI, server-side:** proxy Claude calls through the backend; use it for JD extraction, CV/evidence summarisation with citations to source text, clarification-question generation and calibration summaries. Keep the deterministic scoring engine as the final calculator so AI suggests evidence but rules stay transparent.
3. **ATS integration:** sync jobs, candidates, stages and notes via the ATS API (e.g. Ashby, Greenhouse, Lever, Workday) and webhooks; write back tier/decisions as custom fields and tags — never auto-advance or auto-reject.
4. **Data protection:** lawful basis and candidate notices (GDPR), data minimisation, retention policies, DPA with AI providers, regional data residency, and per-country review for cross-border hiring.
5. **Fairness monitoring:** periodic adverse-impact analysis on outcomes, evaluation sets for AI outputs, and calibration of scores against interview outcomes.
6. **Measure impact:** instrument time-to-shortlist, HM-acceptance rate of shortlisted candidates and recruiter hours per search to replace the estimates with measured results.
