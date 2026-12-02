import type {
  ClaimBasis,
  Deployment,
  DeploymentStatus,
  EngagementFormat,
  EngagementOutcome,
  FinalEvidenceStatus,
  FinalListStatus,
  FinalReport,
  FinalReviewStatus,
  OutcomeMetric,
  ProductStage,
  RevenueEntry,
  RevenueStatus,
  StakeholderEngagement,
} from "~/features/hackathon/types";

export const STAGE_LABELS: Record<ProductStage, string> = {
  research: "Research / discovery",
  prototype: "Prototype",
  mvp: "Working MVP",
  field_pilot: "Field pilot",
  live: "Live deployment",
};

export const DEPLOYMENT_LABELS: Record<DeploymentStatus, string> = {
  not_deployed: "Not deployed yet",
  internal_testing: "Internal testing only",
  field_pilot: "Field pilot with real users",
  live: "Live in regular operation",
};

export const CLAIM_BASIS_LABELS: Record<ClaimBasis, string> = {
  measured: "Measured",
  estimated: "Estimated",
};

export const REVENUE_LABELS: Record<RevenueStatus, string> = {
  generated: "Revenue received",
  none: "No revenue yet",
  not_applicable: "Not applicable (public-good / non-commercial)",
};

export const ENGAGEMENT_FORMAT_LABELS: Record<EngagementFormat, string> = {
  demo: "Product demo",
  field_visit: "Field visit",
  meeting: "Meeting",
  formal_presentation: "Formal presentation",
  other: "Other",
};

export const ENGAGEMENT_OUTCOME_LABELS: Record<EngagementOutcome, string> = {
  feedback_only: "Feedback only",
  interested: "Expressed interest",
  follow_up: "Follow-up scheduled",
  pilot_agreed: "Pilot agreed",
  deployed: "Deployed / adopted",
  declined: "Declined",
};

export const SUBMISSION_STATUS_LABELS: Record<FinalListStatus, string> = {
  not_started: "Not started",
  draft: "Draft",
  submitted: "Submitted",
};

export const REVIEW_STATUS_LABELS: Record<FinalReviewStatus, string> = {
  unreviewed: "Awaiting review",
  reviewed: "Reviewed",
  needs_clarification: "Needs clarification",
};

export const EVIDENCE_STATUS_LABELS: Record<FinalEvidenceStatus, string> = {
  unreviewed: "Not checked",
  supported: "Supported by evidence",
  partially_supported: "Partially supported",
  unsupported: "Not supported",
};

export function emptyFinalReport(roster: Array<{ memberId: string; name: string }>): FinalReport {
  return {
    solution: {
      oneLiner: "",
      uniqueInsight: "",
      problemSummary: "",
      affectedUsers: "",
      priorWork: "",
      workingFeatures: "",
      incompleteFeatures: "",
      stage: null,
      demoUrl: "",
      repositoryUrl: "",
      presentationUrl: "",
    },
    journey: {
      initialUnderstanding: "",
      initialBuild: "",
      initialAssumptions: "",
      researchMethods: "",
      keyFindings: "",
      assumptionsChanged: "",
      days1To30: "",
      days31To60: "",
      days61To90: "",
      initialVsFinal: "",
      remainingGaps: "",
      fullReportUrl: "",
    },
    implementation: {
      status: null,
      summary: "",
      deployments: [],
      whatWorked: "",
      whatFailed: "",
      adoptionBarriers: "",
    },
    impact: { outcomeSummary: "", beneficiaryGroups: "", metrics: [] },
    reach: {
      directBeneficiaries: null,
      indirectReach: null,
      uniqueUsers: null,
      activeUsers: null,
      organisationsServed: null,
      usageEvents: null,
      basis: null,
      periodStart: "",
      periodEnd: "",
      countingMethod: "",
      activeUserDefinition: "",
    },
    revenue: {
      status: null,
      entries: [],
      invoicedUnpaid: "",
      grantsAndInvestment: "",
      projections: "",
      costSavings: "",
    },
    engagements: { status: null, entries: [] },
    security: {
      dataCollected: "",
      dataStorage: "",
      securityMeasures: "",
      thirdPartyServices: "",
      thirdPartyFailure: "",
      aiUsage: "",
      consentAndCompliance: "",
    },
    usability: {
      lowLiteracyUse: "",
      languages: "",
      lowConnectivity: "",
      localDeployment: "",
      devices: "",
      accessibility: "",
    },
    team: {
      contributions: roster.map((member) => ({
        memberId: member.memberId,
        name: member.name,
        role: "",
        active: false,
        contribution: "",
        resumeUrl: "",
      })),
      teamFit: "",
      lessonsLearned: "",
    },
    plans: {
      fundingPlan: "",
      risks: "",
      next30Days: "",
      next90Days: "",
      supportNeeded: "",
      maintenanceOwner: "",
    },
    declaration: { accurate: false, evidencePermission: false },
  };
}

export const emptyDeployment = (): Deployment => ({
  location: "",
  organisation: "",
  startDate: "",
  endDate: "",
  ongoing: false,
  targetUsers: "",
  useCase: "",
  fieldActivities: "",
  operatedBy: "",
});

export const emptyMetric = (): OutcomeMetric => ({
  name: "",
  unit: "",
  baseline: null,
  result: null,
  periodStart: "",
  periodEnd: "",
  sampleSize: null,
  method: "",
  basis: null,
  evidenceUrl: "",
});

export const emptyRevenueEntry = (): RevenueEntry => ({
  amount: "",
  currency: "INR",
  periodStart: "",
  periodEnd: "",
  payingCustomers: null,
  source: "",
  evidenceUrl: "",
});

export const emptyEngagement = (): StakeholderEngagement => ({
  organisation: "",
  department: "",
  stakeholderRole: "",
  stakeholderName: "",
  date: "",
  format: null,
  presented: "",
  feedback: "",
  changesMade: "",
  outcome: null,
  nextAction: "",
  evidenceUrl: "",
});

export function formatMoney(amount: string, currency: string): string {
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(Number(amount));
  } catch {
    return `${currency} ${amount}`;
  }
}

export function formatCount(value: number | null): string {
  return value === null ? "Not reported" : new Intl.NumberFormat("en-IN").format(value);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}
