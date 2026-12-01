// Domain types for Talent Orchestrator.
// Kept free of React so the scoring engine and data layer stay framework-agnostic.

export type CompetencyId = string;
export type MandatoryId = string;

export interface Competency {
  id: CompetencyId;
  name: string;
  lookingFor: string;
  strong: string;
  solid: string;
  weak: string;
  insufficient: string;
}

export interface MandatoryRequirement {
  id: MandatoryId;
  label: string;
  description: string;
  /** Inactive requirements are kept for history but ignored by the tier engine. */
  active: boolean;
}

export interface RoleProfile {
  companyName: string;
  title: string;
  location: string;
  seniority: string;
  yearsOfExperience: string;
  technicalRequirements: string[];
  domainExperience: string[];
  scopeComplexity: string;
  competencies: Competency[];
  mandatory: MandatoryRequirement[];
  niceToHave: string[];
  calibrationQuestions: string[];
}

export interface TierRules {
  tier1MinMatch: number;
  tier1RequireAllMandatory: boolean;
  tier2MinMatch: number;
  tier2MaxUnclear: number;
  excludeOnConfirmedMismatch: boolean;
}

export interface ScoringConfig {
  maxPointsPerCompetency: number;
  outreachThreshold: number;
  maxExploratory: number;
  tierRules: TierRules;
}

export type Tier = 'tier1' | 'tier2' | 'tier3' | 'excluded';
export type Confidence = 'high' | 'medium' | 'low';
export type MandatoryStatus = 'met' | 'unclear' | 'not_met';
export type EvidenceCompleteness = 'complete' | 'partial' | 'limited';

export interface CompetencyScore {
  score: number; // 0..maxPointsPerCompetency
  evidence: string;
  confidence: Confidence;
}

export interface MandatoryAssessment {
  status: MandatoryStatus;
  evidence: string;
}

export type Archetype =
  | 'Established tech company'
  | 'Early-stage startup'
  | 'Strong tech, limited fintech'
  | 'Entrepreneurial / independent builder'
  | 'Incomplete evidence'
  | 'Does not meet mandatory requirements';

export interface Candidate {
  id: string;
  name: string;
  currentCompany: string;
  companyDescriptor: string;
  currentTitle: string;
  location: string;
  yearsOfExperience: number;
  archetype: Archetype;
  background: string;
  skills: string[];
  domainExperience: string[];
  scope: string;
  strengths: string[];
  gaps: string[];
  evidence: string[];
  evidenceCompleteness: EvidenceCompleteness;
  scores: Record<CompetencyId, CompetencyScore>;
  mandatory: Record<MandatoryId, MandatoryAssessment>;
  risks: string[];
  clarificationQuestions: string[];
}

export type ReviewStatus =
  | 'pending'
  | 'approved_outreach'
  | 'approved_exclusion'
  | 'exploratory'
  | 'on_hold';

export type CalibrationDecision = 'approved' | 'rejected' | 'hold' | null;

export interface RecruiterOverlay {
  tierOverride: Tier | null;
  overrideReason: string;
  notes: string;
  review: ReviewStatus;
  calibration: {
    selected: boolean;
    decision: CalibrationDecision;
    reason: string;
    hmFeedback: string;
  };
}

export type Actor = 'Recruiter' | 'Hiring Manager' | 'System' | 'AI (simulated)' | 'AI (Claude)';

export interface AuditEntry {
  id: string;
  ts: string;
  actor: Actor;
  candidateId?: string;
  action: string;
  detail: string;
}

export interface SourcingQuery {
  id: string;
  channel: 'LinkedIn Boolean' | 'Google X-Ray' | 'GitHub';
  label: string;
  query: string;
}

export interface MarketIntel {
  currency: string;
  salary: { p25: number; p50: number; p75: number; note: string };
  talentPools: string[];
  targetCompanies: { name: string; why: string }[];
  alternativeTitles: string[];
  geography: string[];
  challenges: string[];
  queries: SourcingQuery[];
}

export interface CalibrationSummary {
  agreedProfile: string;
  clarifications: string;
  unrealisticExpectations: string;
  sourcingAdjustments: string;
  nextActions: string;
}

export interface ImpactAssumptions {
  manualHours: number;
  aiHours: number;
  searchesPerMonth: number;
  hourlyCost: number;
}

export interface AiSettings {
  apiKey: string;
  model: string;
}

export interface ExtractionMeta {
  source: 'seed' | 'simulated' | 'claude';
  at: string | null;
  notes: string[];
}

export interface AppState {
  version: number;
  jobDescription: string;
  role: RoleProfile;
  extraction: ExtractionMeta;
  config: ScoringConfig;
  market: MarketIntel;
  candidates: Candidate[];
  overlays: Record<string, RecruiterOverlay>;
  /** Tier snapshot used to show ranking movement during calibration. */
  calibrationBaseline: Record<string, Tier>;
  audit: AuditEntry[];
  calibrationSummary: CalibrationSummary;
  impact: ImpactAssumptions;
  actor: 'Recruiter' | 'Hiring Manager';
  ai: AiSettings;
}
