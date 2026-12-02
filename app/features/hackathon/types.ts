export type ReviewStatus = "pending" | "accepted" | "rejected";

export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PublicSolution {
  id: string;
  fullName: string;
  problemCode: string;
  solutionTitle: string;
  solutionDescription: string;
  prototypeUrl: string | null;
  createdAt: string;
  status: ReviewStatus;
}

export interface PublicMentor {
  id: string;
  fullName: string;
  currentRole: string;
  organisation: string | null;
  expertise: string;
  experienceSummary: string;
  motivation: string;
  profileUrl: string | null;
  createdAt: string;
  status: ReviewStatus;
}

export interface SolutionSubmission extends PublicSolution {
  email: string;
  phone: string;
  contactConsentAt: string;
  adminNote: string | null;
  reviewedAt: string | null;
  reviewedByAdminId: number | null;
  updatedAt: string;
}

export interface SolutionStatus {
  id: string;
  problemCode: string;
  solutionTitle: string;
  status: ReviewStatus;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SolutionTeamMember {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
}

export interface TeamLeaderDashboard {
  accessToken: string;
  id: string;
  fullName: string;
  email: string;
  phone: string;
  problemCode: string;
  solutionTitle: string;
  solutionDescription: string;
  prototypeUrl: string | null;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  members: SolutionTeamMember[];
}

export interface SolutionTeamMemberInput {
  fullName: string;
  email: string;
  phone: string;
}

export interface UpdateTeamSolutionInput {
  solutionTitle: string;
  solutionDescription: string;
  prototypeUrl?: string | null;
}

export interface MentorApplication extends PublicMentor {
  email: string;
  phone: string;
  contactConsentAt: string;
  adminNote: string | null;
  reviewedAt: string | null;
  reviewedByAdminId: number | null;
  updatedAt: string;
}

export interface SubmitSolutionInput {
  fullName: string;
  email: string;
  phone: string;
  problemCode: string;
  solutionTitle: string;
  solutionDescription: string;
  prototypeUrl?: string | null;
  contactConsent: boolean;
}

export interface ApplyMentorInput {
  fullName: string;
  email: string;
  phone: string;
  currentRole: string;
  organisation?: string | null;
  expertise: string[];
  experienceSummary: string;
  motivation: string;
  profileUrl?: string | null;
  contactConsent: boolean;
}

export interface CertificateParticipant {
  id: string;
  hash: string;
  fullName: string;
  institution: string | null;
  course: string | null;
  city: string | null;
  issuedAt: string;
}

export interface CertificateLookupResult {
  registered: boolean;
  certificate: CertificateParticipant | null;
}

export type ProductStage = "research" | "prototype" | "mvp" | "field_pilot" | "live";
export type DeploymentStatus = "not_deployed" | "internal_testing" | "field_pilot" | "live";
export type ClaimBasis = "measured" | "estimated";
export type RevenueStatus = "generated" | "none" | "not_applicable";
export type EngagementStatus = "presented" | "none";
export type EngagementFormat = "demo" | "field_visit" | "meeting" | "formal_presentation" | "other";
export type EngagementOutcome =
  | "feedback_only"
  | "interested"
  | "follow_up"
  | "pilot_agreed"
  | "deployed"
  | "declined";
export type FinalSubmissionStatus = "draft" | "submitted";
export type FinalListStatus = FinalSubmissionStatus | "not_started";
export type FinalReviewStatus = "unreviewed" | "reviewed" | "needs_clarification";
export type FinalEvidenceStatus = "unreviewed" | "supported" | "partially_supported" | "unsupported";

/** Mirrors the backend's canonical report. "" means not provided; null counts mean unknown. */
export interface Deployment {
  location: string;
  organisation: string;
  startDate: string;
  endDate: string;
  ongoing: boolean;
  targetUsers: string;
  useCase: string;
  fieldActivities: string;
  operatedBy: string;
}

export interface OutcomeMetric {
  name: string;
  unit: string;
  baseline: number | null;
  result: number | null;
  periodStart: string;
  periodEnd: string;
  sampleSize: number | null;
  method: string;
  basis: ClaimBasis | null;
  evidenceUrl: string;
}

export interface RevenueEntry {
  amount: string;
  currency: string;
  periodStart: string;
  periodEnd: string;
  payingCustomers: number | null;
  source: string;
  evidenceUrl: string;
}

export interface StakeholderEngagement {
  organisation: string;
  department: string;
  stakeholderRole: string;
  stakeholderName: string;
  date: string;
  format: EngagementFormat | null;
  presented: string;
  feedback: string;
  changesMade: string;
  outcome: EngagementOutcome | null;
  nextAction: string;
  evidenceUrl: string;
}

export interface TeamContribution {
  memberId: string;
  name: string;
  role: string;
  active: boolean;
  contribution: string;
  resumeUrl: string;
}

export interface FinalReport {
  solution: {
    oneLiner: string;
    uniqueInsight: string;
    problemSummary: string;
    affectedUsers: string;
    priorWork: string;
    workingFeatures: string;
    incompleteFeatures: string;
    stage: ProductStage | null;
    demoUrl: string;
    repositoryUrl: string;
    presentationUrl: string;
  };
  journey: {
    initialUnderstanding: string;
    initialBuild: string;
    initialAssumptions: string;
    researchMethods: string;
    keyFindings: string;
    assumptionsChanged: string;
    days1To30: string;
    days31To60: string;
    days61To90: string;
    initialVsFinal: string;
    remainingGaps: string;
    fullReportUrl: string;
  };
  implementation: {
    status: DeploymentStatus | null;
    summary: string;
    deployments: Deployment[];
    whatWorked: string;
    whatFailed: string;
    adoptionBarriers: string;
  };
  impact: {
    outcomeSummary: string;
    beneficiaryGroups: string;
    metrics: OutcomeMetric[];
  };
  reach: {
    directBeneficiaries: number | null;
    indirectReach: number | null;
    uniqueUsers: number | null;
    activeUsers: number | null;
    organisationsServed: number | null;
    usageEvents: number | null;
    basis: ClaimBasis | null;
    periodStart: string;
    periodEnd: string;
    countingMethod: string;
    activeUserDefinition: string;
  };
  revenue: {
    status: RevenueStatus | null;
    entries: RevenueEntry[];
    invoicedUnpaid: string;
    grantsAndInvestment: string;
    projections: string;
    costSavings: string;
  };
  engagements: {
    status: EngagementStatus | null;
    entries: StakeholderEngagement[];
  };
  security: {
    dataCollected: string;
    dataStorage: string;
    securityMeasures: string;
    thirdPartyServices: string;
    thirdPartyFailure: string;
    aiUsage: string;
    consentAndCompliance: string;
  };
  usability: {
    lowLiteracyUse: string;
    languages: string;
    lowConnectivity: string;
    localDeployment: string;
    devices: string;
    accessibility: string;
  };
  team: {
    contributions: TeamContribution[];
    teamFit: string;
    lessonsLearned: string;
  };
  plans: {
    fundingPlan: string;
    risks: string;
    next30Days: string;
    next90Days: string;
    supportNeeded: string;
    maintenanceOwner: string;
  };
  declaration: {
    accurate: boolean;
    evidencePermission: boolean;
  };
}

export interface TeamFinalSubmission {
  id: string;
  status: FinalSubmissionStatus;
  version: number;
  report: FinalReport;
  submittedAt: string | null;
  reviewStatus: FinalReviewStatus;
  clarificationMessage: string | null;
  updatedAt: string;
}

export interface FinalSubmissionListItem {
  solutionId: string;
  teamLeadName: string;
  email: string;
  phone: string;
  problemCode: string;
  solutionTitle: string;
  solutionStatus: ReviewStatus;
  teamSize: number;
  finalSubmissionId: string | null;
  submissionStatus: FinalListStatus;
  stage: ProductStage | null;
  deploymentStatus: DeploymentStatus | null;
  revenueStatus: RevenueStatus | null;
  reviewStatus: FinalReviewStatus | null;
  evidenceStatus: FinalEvidenceStatus | null;
  submittedAt: string | null;
  updatedAt: string | null;
}

export interface AdminFinalSubmission {
  solutionId: string;
  problemCode: string;
  solutionTitle: string;
  solutionStatus: ReviewStatus;
  team: Array<{ id: string; fullName: string; email: string; phone: string; isLead: boolean }>;
  finalSubmissionId: string | null;
  submissionStatus: FinalListStatus;
  report: FinalReport | null;
  submittedAt: string | null;
  draftUpdatedAt: string | null;
  reviewStatus: FinalReviewStatus | null;
  evidenceStatus: FinalEvidenceStatus | null;
  adminNote: string | null;
  clarificationMessage: string | null;
  reviewedAt: string | null;
  reviewedByAdminId: number | null;
}

export interface FinalSubmissionSummary {
  eligibleTeams: number;
  notStartedTeams: number;
  draftTeams: number;
  submittedTeams: number;
  unreviewedSubmissions: number;
  needsClarification: number;
  registeredParticipants: number;
  activeContributors: number;
  byStage: Array<{ key: string; count: number }>;
  byDeploymentStatus: Array<{ key: string; count: number }>;
  projectsDeployedInField: number;
  deploymentSites: number;
  revenueGeneratingProjects: number;
  revenueByCurrency: Array<{ currency: string; amount: string; projects: number }>;
  directBeneficiaries: { total: number; projects: number };
  uniqueUsers: { total: number; projects: number };
  activeUsers: { total: number; projects: number };
  organisationsServed: { total: number; projects: number };
  stakeholderEngagements: number;
  distinctOrganisationsEngaged: number;
  adoptionCommitments: number;
  measuredOutcomes: number;
  estimatedOutcomes: number;
}
