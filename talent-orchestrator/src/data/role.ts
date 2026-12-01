// SYNTHETIC DEMO DATA — fictional company and role. Not based on any real organisation.
import type { RoleProfile, ScoringConfig } from '../types';

export const SAMPLE_JOB_DESCRIPTION = `Senior Backend Engineer — Payments Platform
Company: Fintara (fictional AI-native fintech, Series B)
Location: Madrid, Spain (Hybrid, 2 days/week) or Remote within CET ±2
Seniority: Senior (IC3)
Experience: 6+ years of professional software engineering, ideally 4+ in backend roles

About Fintara
Fintara is building an AI-native finance operations platform for European SMEs: automated reconciliation, real-time payments and cash-flow forecasting. We process card, SEPA and instant payments for 12,000 businesses and are growing 3x year over year.

The role
You will join the Payments Platform squad (6 engineers) and own critical backend services: our double-entry ledger, payment orchestration and the event pipeline that feeds our forecasting models. You will make architectural decisions, operate what you build, and work closely with Product and our ML team.

What you will do
- Design, build and operate high-throughput backend services in Go and Kotlin.
- Evolve our event-driven architecture (Kafka, PostgreSQL, Redis) with strong consistency and idempotency guarantees.
- Own services end-to-end on AWS (EKS, Terraform), including on-call, observability and incident response.
- Partner with Product to turn ambiguous problems into pragmatic technical plans.
- Use AI-assisted development tools daily and help shape how the team adopts them.

Must have
- Has designed, built and operated production backend services (Go, Kotlin, Java or similar).
- Hands-on experience with distributed systems in production (event-driven architecture, queues, consistency, idempotency).
- Experience with high-integrity financial data: payments, ledgers, billing, reconciliation or similarly regulated data.

Nice to have
- PSD2, SEPA or card-scheme integrations.
- Experience with ML/LLM-powered product features or data pipelines.
- Early-stage startup experience or founding-engineer background.
- Kubernetes and infrastructure-as-code at scale.
- Mentoring other engineers.

Scale
~40M events/day, 99.95% availability target, PCI-DSS scope, multi-region roadmap for 2027.`;

export const DEFAULT_ROLE: RoleProfile = {
  companyName: 'Fintara (fictional)',
  title: 'Senior Backend Engineer — Payments Platform',
  location: 'Madrid, Spain (Hybrid) or Remote within CET ±2',
  seniority: 'Senior (IC3)',
  yearsOfExperience: '6+ years (guidance only — not used in scoring)',
  technicalRequirements: ['Go', 'Kotlin', 'Java', 'Kafka', 'PostgreSQL', 'Redis', 'AWS', 'Kubernetes', 'Terraform', 'Event-driven architecture'],
  domainExperience: ['Payments', 'Ledgers / double-entry accounting', 'Reconciliation', 'SEPA / instant payments', 'Regulated data (PCI-DSS)'],
  scopeComplexity: '~40M events/day, 99.95% availability target, PCI-DSS scope, multi-region roadmap. Owns critical services end-to-end including on-call.',
  competencies: [
    {
      id: 'backend',
      name: 'Backend engineering expertise',
      lookingFor: 'Depth in designing and building production backend services: API design, data modelling, testing, performance.',
      strong: 'Has led design and delivery of multiple production services; concrete examples of trade-offs, performance work and code quality practices.',
      solid: 'Has built and maintained production services in a modern backend language with clear personal contribution.',
      weak: 'Backend work is limited in scope, mostly maintenance, or contribution is unclear.',
      insufficient: 'Profile does not describe backend work in enough detail to assess.',
    },
    {
      id: 'distributed',
      name: 'Distributed systems and architecture',
      lookingFor: 'Hands-on experience with event-driven systems, messaging, consistency, idempotency and failure handling.',
      strong: 'Designed event-driven or distributed architectures; can discuss consistency models, exactly-once/idempotency and failure modes with examples.',
      solid: 'Built and operated services using queues/streams; understands retries, ordering and eventual consistency.',
      weak: 'Exposure to distributed components but mainly as a consumer; limited design involvement.',
      insufficient: 'No information about system architecture or inter-service communication.',
    },
    {
      id: 'cloud',
      name: 'Cloud infrastructure and scalability',
      lookingFor: 'Running services in the cloud at scale: containers, IaC, observability, capacity and reliability.',
      strong: 'Owned infrastructure for high-scale services; IaC, autoscaling, SLOs and incident response with measurable outcomes.',
      solid: 'Deploys and operates services on a major cloud with containers and basic IaC; participates in on-call.',
      weak: 'Uses cloud services but infrastructure is handled by others.',
      insufficient: 'No information about deployment or operational environment.',
    },
    {
      id: 'ownership',
      name: 'Technical ownership',
      lookingFor: 'Takes end-to-end responsibility: from design to production, on-call, and continuous improvement.',
      strong: 'Clear examples of owning a system or domain end-to-end, driving decisions and being accountable for outcomes.',
      solid: 'Owns features or services in production and participates in operational responsibility.',
      weak: 'Delivers assigned tasks; limited evidence of driving decisions or operating systems.',
      insufficient: 'Not enough information to assess ownership.',
    },
    {
      id: 'product',
      name: 'Product and business understanding',
      lookingFor: 'Connects technical decisions to customer and business outcomes; collaborates with Product.',
      strong: 'Shaped product direction or prioritised work by business impact; can quantify outcomes.',
      solid: 'Works closely with Product and understands the customer problem behind their work.',
      weak: 'Primarily technical focus; limited exposure to product decisions.',
      insufficient: 'No information about product collaboration or business context.',
    },
    {
      id: 'fintech',
      name: 'Fintech or payments domain experience',
      lookingFor: 'Experience with payments, ledgers, reconciliation, billing or other high-integrity financial data.',
      strong: 'Built core payments/ledger/reconciliation systems; understands money movement, auditability and regulation.',
      solid: 'Worked on billing, invoicing or payment integrations with real money flows.',
      weak: 'Adjacent exposure (e.g. consumed a PSP API) without depth.',
      insufficient: 'No information about financial data or payments exposure.',
    },
    {
      id: 'ai_learning',
      name: 'AI-assisted engineering and learning ability',
      lookingFor: 'Uses AI tools effectively in engineering work and learns new domains and technologies quickly.',
      strong: 'Concrete examples of adopting AI tooling to improve delivery, or rapidly mastering a new domain/stack with results.',
      solid: 'Uses AI-assisted tools regularly and has picked up new technologies successfully.',
      weak: 'Limited evidence of learning new areas or using AI tooling.',
      insufficient: 'No information about learning or AI tool usage.',
    },
    {
      id: 'ambiguity',
      name: 'Operating in ambiguous or fast-moving environments',
      lookingFor: 'Thrives in early-stage or rapidly changing contexts; makes progress without complete specifications.',
      strong: 'Has worked in early-stage or hyper-growth environments and shipped meaningful outcomes amid ambiguity.',
      solid: 'Has handled changing priorities and loosely defined problems successfully.',
      weak: 'Mostly worked in stable, well-defined environments.',
      insufficient: 'No information about working environment or pace.',
    },
  ],
  mandatory: [
    {
      id: 'm_backend',
      label: 'Production backend ownership',
      description: 'Has designed, built and operated production backend services (Go, Kotlin, Java or similar).',
      active: true,
    },
    {
      id: 'm_distributed',
      label: 'Distributed systems in production',
      description: 'Hands-on experience with event-driven architecture, queues, consistency and idempotency in production.',
      active: true,
    },
    {
      id: 'm_financial',
      label: 'High-integrity financial data',
      description: 'Experience with payments, ledgers, billing, reconciliation or similarly regulated data.',
      active: true,
    },
  ],
  niceToHave: [
    'PSD2, SEPA or card-scheme integrations',
    'ML/LLM-powered product features or data pipelines',
    'Early-stage startup or founding-engineer background',
    'Kubernetes and infrastructure-as-code at scale',
    'Mentoring other engineers',
  ],
  calibrationQuestions: [
    'Is payments/ledger experience truly non-negotiable, or can strong distributed-systems engineers learn the domain in 3–6 months?',
    'Go and Kotlin are listed — would you consider strong Java or Rust engineers?',
    'What does "senior" mean for this team: technical depth, autonomy, or mentoring?',
    'How much on-call and incident ownership will this person have in the first 90 days?',
    'Is hybrid in Madrid required, or is fully remote within CET ±2 equally acceptable?',
    'Which is more important for the first 6 months: ledger re-architecture or new payment rails?',
  ],
};

export const DEFAULT_CONFIG: ScoringConfig = {
  maxPointsPerCompetency: 4,
  outreachThreshold: 75,
  maxExploratory: 3,
  tierRules: {
    tier1MinMatch: 75,
    tier1RequireAllMandatory: true,
    tier2MinMatch: 75,
    tier2MaxUnclear: 1,
    excludeOnConfirmedMismatch: true,
  },
};

export const SCORE_SCALE = [
  { score: 4, label: 'Strong', description: 'Clear and substantial supporting evidence.' },
  { score: 3, label: 'Solid', description: 'Relevant evidence that meets expectations.' },
  { score: 2, label: 'Weak', description: 'Partial or limited supporting evidence.' },
  { score: 1, label: 'No evidence', description: 'Available information does not demonstrate the competency.' },
  { score: 0, label: 'Confirmed mismatch', description: 'Available evidence demonstrates that the requirement is not met.' },
];
