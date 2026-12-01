// ILLUSTRATIVE DEMONSTRATION DATA — not verified market research.
// Company names below are fictional archetypes used to show how a sourcing map is structured.
import type { MarketIntel } from '../types';

export const DEFAULT_MARKET: MarketIntel = {
  currency: 'EUR',
  salary: {
    p25: 68000,
    p50: 80000,
    p75: 95000,
    note: 'Illustrative base salary bands for a Senior Backend Engineer in Madrid / remote Spain. Demonstration values only — validate against a real compensation benchmark before use.',
  },
  talentPools: [
    'Payments scale-ups and PSPs (ledger, acquiring, payouts teams)',
    'Neobanks and digital banking platforms',
    'Marketplaces with in-house billing / payouts',
    'Cloud & infrastructure companies (billing and metering platforms)',
    'Logistics & mobility platforms with settlement systems',
    'Insurtech and lending startups',
    'Ex-founders and founding engineers of seed-stage fintechs',
    'Open-source contributors to event-streaming and database projects',
  ],
  targetCompanies: [
    { name: 'Kestrel Payments (fictional)', why: 'Payments scale-up with an in-house double-entry ledger team.' },
    { name: 'Halcyon Bank (fictional)', why: 'Digital bank — core banking, card processing and SEPA instant.' },
    { name: 'Orbitra Cloud (fictional)', why: 'Large cloud provider — billing & metering platform at very high scale.' },
    { name: 'Brightfield Commerce (fictional)', why: 'Marketplace with checkout, payouts and refund flows.' },
    { name: 'Mosaic Logistics (fictional)', why: 'Event-driven logistics platform; carrier settlement systems.' },
    { name: 'Vaultmere (fictional)', why: 'Lending/BNPL start-up — credit decisioning and repayments.' },
  ],
  alternativeTitles: [
    'Senior Software Engineer (Backend)',
    'Senior Platform Engineer',
    'Payments Engineer',
    'Ledger Engineer',
    'Senior Go Developer',
    'Senior Kotlin Engineer',
    'Staff Engineer (smaller companies)',
    'Founding Engineer',
    'Backend Tech Lead',
  ],
  geography: [
    'Madrid & Barcelona: deepest local pool; strong competition from scale-ups and banks.',
    'Lisbon, Porto, Valencia, Málaga: growing hubs with relocation-friendly profiles.',
    'Remote CET ±2 (DE, NL, PL, RO, PT): widens the pool; check employment model (EOR vs. contractor) per country.',
    'Cross-border hiring: review local employment law, payroll and candidate data-protection (GDPR) obligations per country.',
    'Do not filter by nationality — filter only by the work location and time-zone requirement.',
  ],
  challenges: [
    'Payments/ledger engineers are a scarce sub-pool; mandatory fintech requirement may shrink the funnel by ~50% (illustrative).',
    'Strong Go + Kotlin overlap is rare; consider stack-agnostic evaluation focused on distributed systems.',
    'Senior candidates in banks may expect higher base than illustrative P75; equity story matters.',
    'Many strong engineers have sparse public profiles — evidence will often be incomplete until screening.',
    'Hybrid requirement in Madrid reduces the remote pool; clarify flexibility with the hiring manager.',
  ],
  queries: [
    {
      id: 'q1',
      channel: 'LinkedIn Boolean',
      label: 'Core: backend + payments',
      query: '("backend engineer" OR "software engineer" OR "platform engineer") AND (Go OR Golang OR Kotlin OR Java) AND (payments OR ledger OR reconciliation OR billing OR "money movement") AND (Kafka OR "event-driven" OR "distributed systems")',
    },
    {
      id: 'q2',
      channel: 'LinkedIn Boolean',
      label: 'Adjacent: distributed systems without fintech',
      query: '("senior backend" OR "senior software engineer") AND (Kafka OR "event sourcing" OR CQRS OR "distributed systems") AND (AWS OR Kubernetes) NOT (intern OR junior OR "QA")',
    },
    {
      id: 'q3',
      channel: 'LinkedIn Boolean',
      label: 'Founding / early-stage builders',
      query: '("founding engineer" OR "first engineer" OR "co-founder" OR CTO) AND (fintech OR payments OR "open banking") AND (backend OR Go OR Kotlin)',
    },
    {
      id: 'q4',
      channel: 'Google X-Ray',
      label: 'LinkedIn profiles — Madrid payments backend',
      query: 'site:linkedin.com/in ("backend engineer" OR "software engineer") (payments OR ledger) (Golang OR Kotlin) ("Madrid" OR "Barcelona")',
    },
    {
      id: 'q5',
      channel: 'Google X-Ray',
      label: 'Conference talks on ledgers & idempotency',
      query: '(site:speakerdeck.com OR site:slideshare.net OR site:youtube.com) ("double-entry ledger" OR idempotency OR "exactly-once") (payments OR fintech)',
    },
    {
      id: 'q6',
      channel: 'Google X-Ray',
      label: 'Engineering blogs on payments architecture',
      query: 'inurl:blog ("payments platform" OR "ledger service") (Kafka OR "event-driven") ("we built" OR "how we") -jobs -careers',
    },
    {
      id: 'q7',
      channel: 'GitHub',
      label: 'GitHub users — Go in Spain',
      query: 'location:Spain language:Go followers:>20 repos:>10',
    },
    {
      id: 'q8',
      channel: 'GitHub',
      label: 'Repositories — ledger / idempotency',
      query: 'ledger OR "double-entry" OR idempotency in:readme,description language:Go language:Kotlin stars:>10',
    },
  ],
};
