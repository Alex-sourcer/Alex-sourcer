// SIMULATED AI: deterministic, rule-based job-description extraction that runs locally.
// It imitates what an LLM extraction step would produce so the demo works offline
// and without API keys. Output is always labelled "Simulated" in the UI.
import type { RoleProfile } from '../types';

const TECH = ['Go', 'Golang', 'Kotlin', 'Java', 'Python', 'Rust', 'Scala', 'Node.js', 'TypeScript', 'Kafka', 'RabbitMQ', 'PostgreSQL', 'MySQL', 'Redis', 'DynamoDB', 'ClickHouse', 'AWS', 'GCP', 'Azure', 'Kubernetes', 'EKS', 'Docker', 'Terraform', 'gRPC', 'GraphQL', 'Event-driven architecture', 'Microservices'];
const DOMAIN: [RegExp, string][] = [
  [/payments?/i, 'Payments'],
  [/ledger|double-entry/i, 'Ledgers / double-entry accounting'],
  [/reconciliation/i, 'Reconciliation'],
  [/sepa|instant payments/i, 'SEPA / instant payments'],
  [/pci/i, 'Regulated data (PCI-DSS)'],
  [/psd2|open banking/i, 'PSD2 / open banking'],
  [/card/i, 'Card schemes'],
  [/lending|credit/i, 'Lending / credit'],
  [/billing|invoic/i, 'Billing / invoicing'],
  [/fraud/i, 'Fraud'],
];

function lineValue(text: string, key: string): string | null {
  const m = text.match(new RegExp(`^\\s*${key}\\s*:\\s*(.+)$`, 'im'));
  return m ? m[1].trim() : null;
}

function section(text: string, heading: RegExp): string[] {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((l) => heading.test(l.trim()));
  if (start < 0) return [];
  const out: string[] = [];
  for (let i = start + 1; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l) {
      if (out.length) break;
      continue;
    }
    if (/^[-*•]\s+/.test(l)) out.push(l.replace(/^[-*•]\s+/, '').trim());
    else if (out.length) break;
  }
  return out;
}

function shortLabel(s: string): string {
  let clean = s.replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
  if (clean.includes(':')) clean = clean.split(':')[0];
  clean = clean.replace(/^(hands-on |proven |strong |solid )?(experience (with|in|of) |has |have |knowledge of )/i, '').replace(/\.$/, '').trim();
  clean = clean.charAt(0).toUpperCase() + clean.slice(1);
  const words = clean.split(' ');
  return words.length <= 6 ? clean : words.slice(0, 6).join(' ') + '…';
}

/** Keep the recruiter's existing label when the new line clearly describes the same requirement. */
function sameRequirement(label: string, line: string): boolean {
  const words = label.toLowerCase().split(/[^a-z0-9-]+/).filter((w) => w.length > 2);
  if (!words.length) return false;
  const hay = line.toLowerCase();
  return words.filter((w) => hay.includes(w)).length / words.length >= 0.66;
}

export interface ExtractionResult {
  patch: Partial<RoleProfile>;
  notes: string[];
}

export function simulateExtraction(jd: string, current: RoleProfile): ExtractionResult {
  const notes: string[] = [];
  const firstLine = jd.split(/\r?\n/).find((l) => l.trim())?.trim() ?? '';
  const title = lineValue(jd, 'Title') ?? firstLine;
  const location = lineValue(jd, 'Location') ?? current.location;
  const companyName = lineValue(jd, 'Company') ?? current.companyName;

  let seniority = lineValue(jd, 'Seniority');
  if (!seniority) {
    if (/\bstaff\b/i.test(jd)) seniority = 'Staff';
    else if (/\blead\b/i.test(title)) seniority = 'Lead';
    else if (/\bsenior\b/i.test(jd)) seniority = 'Senior';
    else if (/\bjunior\b/i.test(jd)) seniority = 'Junior';
    else seniority = 'Mid-level';
    notes.push(`Seniority inferred from keywords: "${seniority}".`);
  }

  const yrs = jd.match(/(\d+)\s*\+?\s*years?/i);
  const yearsOfExperience = yrs ? `${yrs[1]}+ years (guidance only — not used in scoring)` : 'Not specified';
  if (yrs) notes.push(`Years of experience detected (${yrs[1]}+) — recorded as guidance only; never used as a proxy for competency.`);

  const technicalRequirements = TECH.filter((t) => new RegExp(`\\b${t.replace(/[.+]/g, '\\$&')}\\b`, 'i').test(jd));
  const domainExperience = DOMAIN.filter(([re]) => re.test(jd)).map(([, label]) => label);

  const scaleLines = jd
    .split(/\r?\n/)
    .filter((l) => /(events?\/day|availability|req\/s|rps|tps|multi-region|scale|SLO)/i.test(l) && !/^\s*-/.test(l));
  const scopeComplexity = scaleLines.length ? scaleLines.map((s) => s.replace(/^scale\s*:?/i, '').trim()).filter(Boolean).join(' ') : current.scopeComplexity;

  const must = section(jd, /^(must[- ]have|requirements|what you bring)/i);
  const nice = section(jd, /^(nice[- ]to[- ]have|bonus|preferred)/i);

  let mandatory = current.mandatory;
  if (must.length) {
    mandatory = must.slice(0, 3).map((m, i) => ({
      id: current.mandatory[i]?.id ?? `m_${i + 1}`,
      label: current.mandatory[i] && sameRequirement(current.mandatory[i].label, m) ? current.mandatory[i].label : shortLabel(m),
      description: m,
      active: true,
    }));
    if (must.length > 3) notes.push(`${must.length} must-haves found — kept the first 3 as mandatory; review the rest as nice-to-have.`);
    notes.push('Mandatory requirement slots are reused by position so existing candidate assessments stay linked.');
  } else {
    notes.push('No "Must have" section detected — mandatory requirements left unchanged.');
  }

  const questions: string[] = [];
  if (/\bgo\b|golang/i.test(jd) && /kotlin/i.test(jd)) questions.push('Go and Kotlin are both listed — is either sufficient, and would strong Java/Rust engineers be considered?');
  if (/hybrid/i.test(jd)) questions.push('Is the hybrid office requirement firm, or is fully remote within the time-zone band acceptable?');
  if (domainExperience.length) questions.push(`Is ${domainExperience[0].toLowerCase()} experience truly non-negotiable, or learnable within 3–6 months?`);
  if (yrs) questions.push(`Is "${yrs[1]}+ years" a hard requirement, or a proxy for scope and autonomy we can assess directly?`);
  if (/on-?call/i.test(jd)) questions.push('What on-call load should the new hire expect in the first 90 days?');
  questions.push('What would make someone clearly successful at 6 and 12 months?');

  return {
    patch: {
      title,
      companyName,
      location,
      seniority,
      yearsOfExperience,
      technicalRequirements: technicalRequirements.length ? technicalRequirements : current.technicalRequirements,
      domainExperience: domainExperience.length ? domainExperience : current.domainExperience,
      scopeComplexity,
      mandatory,
      niceToHave: nice.length ? nice : current.niceToHave,
      calibrationQuestions: questions,
    },
    notes,
  };
}
