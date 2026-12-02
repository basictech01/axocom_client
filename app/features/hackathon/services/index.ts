import { gql, type TypedDocumentNode } from "@apollo/client";
import type {
  ApplyMentorInput,
  MentorApplication,
  Pagination,
  PublicSolution,
  ReviewStatus,
  SolutionSubmission,
  SolutionStatus,
  SolutionTeamMember,
  SolutionTeamMemberInput,
  TeamLeaderDashboard,
  UpdateTeamSolutionInput,
  SubmitSolutionInput,
  CertificateParticipant,
  CertificateLookupResult,
  AdminFinalSubmission,
  FinalEvidenceStatus,
  FinalReport,
  FinalReviewStatus,
  FinalSubmissionListItem,
  FinalSubmissionSummary,
  TeamFinalSubmission,
} from "~/features/hackathon/types";

// A mutation because the backend issues the certificate on first lookup.
export const CERTIFICATE_LOOKUP_BY_EMAIL_MUTATION: TypedDocumentNode<
  { certificateLookupByEmail: CertificateLookupResult },
  { email: string }
> = gql`
  mutation CertificateLookupByEmail($email: String!) {
    certificateLookupByEmail(email: $email) {
      registered
      certificate {
        id hash fullName institution course city issuedAt
      }
    }
  }
`;

export const CERTIFICATE_BY_HASH_QUERY: TypedDocumentNode<
  { certificateByHash: CertificateParticipant | null },
  { hash: string }
> = gql`
  query CertificateByHash($hash: String!) {
    certificateByHash(hash: $hash) {
      id hash fullName institution course city issuedAt
    }
  }
`;

export const PUBLIC_SOLUTIONS_QUERY: TypedDocumentNode<
  { publicSolutions: { data: PublicSolution[]; pagination: Pagination } },
  { problemCode?: string; page?: number; limit?: number }
> = gql`
  query PublicSolutions($problemCode: String, $page: Int, $limit: Int) {
    publicSolutions(problemCode: $problemCode, page: $page, limit: $limit) {
      data {
        id
        fullName
        problemCode
        solutionTitle
        solutionDescription
        prototypeUrl
        createdAt
        status
      }
      pagination {
        total
        page
        limit
        totalPages
      }
    }
  }
`;

export const SUBMIT_SOLUTION_MUTATION: TypedDocumentNode<
  { submitSolution: { submissionId: string; status: string; accessToken: string } },
  { input: SubmitSolutionInput }
> = gql`
  mutation SubmitSolution($input: SubmitSolutionInput!) {
    submitSolution(input: $input) {
      submissionId
      status
      accessToken
    }
  }
`;

export const SOLUTION_STATUS_QUERY: TypedDocumentNode<
  { solutionStatus: SolutionStatus | null },
  { contact: string }
> = gql`
  query SolutionStatus($contact: String!) {
    solutionStatus(contact: $contact) {
      id
      problemCode
      solutionTitle
      status
      reviewedAt
      createdAt
      updatedAt
    }
  }
`;

const TEAM_LEADER_DASHBOARD_FIELDS = `
  accessToken
  id
  fullName
  email
  phone
  problemCode
  solutionTitle
  solutionDescription
  prototypeUrl
  status
  createdAt
  updatedAt
  members { id fullName email phone createdAt }
`;

// A mutation because signing in mints a scoped dashboard access token.
export const OPEN_TEAM_LEADER_DASHBOARD_MUTATION: TypedDocumentNode<
  { openTeamLeaderDashboard: TeamLeaderDashboard },
  { email: string; phone: string }
> = gql`
  mutation OpenTeamLeaderDashboard($email: String!, $phone: String!) {
    openTeamLeaderDashboard(email: $email, phone: $phone) {
      ${TEAM_LEADER_DASHBOARD_FIELDS}
    }
  }
`;

export const TEAM_DASHBOARD_QUERY: TypedDocumentNode<
  { teamDashboard: TeamLeaderDashboard | null },
  { accessToken: string }
> = gql`
  query TeamDashboard($accessToken: String!) {
    teamDashboard(accessToken: $accessToken) {
      ${TEAM_LEADER_DASHBOARD_FIELDS}
    }
  }
`;

export const UPDATE_TEAM_SOLUTION_MUTATION: TypedDocumentNode<
  { updateTeamSolution: boolean },
  { accessToken: string; input: UpdateTeamSolutionInput }
> = gql`
  mutation UpdateTeamSolution($accessToken: String!, $input: UpdateTeamSolutionInput!) {
    updateTeamSolution(accessToken: $accessToken, input: $input)
  }
`;

export const ADD_SOLUTION_TEAM_MEMBER_MUTATION: TypedDocumentNode<
  { addSolutionTeamMember: SolutionTeamMember },
  { accessToken: string; input: SolutionTeamMemberInput }
> = gql`
  mutation AddSolutionTeamMember($accessToken: String!, $input: SolutionTeamMemberInput!) {
    addSolutionTeamMember(accessToken: $accessToken, input: $input) {
      id fullName email phone createdAt
    }
  }
`;

export const APPLY_MENTOR_MUTATION: TypedDocumentNode<
  { applyAsMentor: { submissionId: string; status: string } },
  { input: ApplyMentorInput }
> = gql`
  mutation ApplyAsMentor($input: ApplyMentorInput!) {
    applyAsMentor(input: $input) {
      submissionId
      status
    }
  }
`;

export const ADMIN_SOLUTION_SUBMISSIONS_QUERY: TypedDocumentNode<
  { adminSolutionSubmissions: { data: SolutionSubmission[]; pagination: Pagination } },
  { status?: ReviewStatus; search?: string; problemCode?: string; page?: number; limit?: number }
> = gql`
  query AdminSolutionSubmissions(
    $status: ReviewStatus
    $search: String
    $problemCode: String
    $page: Int
    $limit: Int
  ) {
    adminSolutionSubmissions(
      status: $status
      search: $search
      problemCode: $problemCode
      page: $page
      limit: $limit
    ) {
      data {
        id
        fullName
        email
        phone
        problemCode
        solutionTitle
        solutionDescription
        prototypeUrl
        contactConsentAt
        status
        adminNote
        reviewedAt
        reviewedByAdminId
        createdAt
        updatedAt
      }
      pagination {
        total
        page
        limit
        totalPages
      }
    }
  }
`;

export const ADMIN_MENTOR_APPLICATIONS_QUERY: TypedDocumentNode<
  { adminMentorApplications: { data: MentorApplication[]; pagination: Pagination } },
  { status?: ReviewStatus; search?: string; page?: number; limit?: number }
> = gql`
  query AdminMentorApplications($status: ReviewStatus, $search: String, $page: Int, $limit: Int) {
    adminMentorApplications(status: $status, search: $search, page: $page, limit: $limit) {
      data {
        id
        fullName
        email
        phone
        currentRole
        organisation
        expertise
        experienceSummary
        motivation
        profileUrl
        contactConsentAt
        status
        adminNote
        reviewedAt
        reviewedByAdminId
        createdAt
        updatedAt
      }
      pagination {
        total
        page
        limit
        totalPages
      }
    }
  }
`;

export const UPDATE_SOLUTION_STATUS_MUTATION: TypedDocumentNode<
  { updateSolutionStatus: boolean },
  { id: string; input: { status: ReviewStatus; adminNote?: string | null } }
> = gql`
  mutation UpdateSolutionStatus($id: ID!, $input: UpdateReviewStatusInput!) {
    updateSolutionStatus(id: $id, input: $input)
  }
`;

export const UPDATE_MENTOR_STATUS_MUTATION: TypedDocumentNode<
  { updateMentorStatus: boolean },
  { id: string; input: { status: ReviewStatus; adminNote?: string | null } }
> = gql`
  mutation UpdateMentorStatus($id: ID!, $input: UpdateReviewStatusInput!) {
    updateMentorStatus(id: $id, input: $input)
  }
`;

const TEAM_FINAL_SUBMISSION_FIELDS = `
  id status version report submittedAt
  reviewStatus clarificationMessage updatedAt
`;

export const TEAM_FINAL_SUBMISSION_QUERY: TypedDocumentNode<
  { teamFinalSubmission: TeamFinalSubmission | null },
  { accessToken: string }
> = gql`
  query TeamFinalSubmission($accessToken: String!) {
    teamFinalSubmission(accessToken: $accessToken) {
      ${TEAM_FINAL_SUBMISSION_FIELDS}
    }
  }
`;

export const SAVE_FINAL_SUBMISSION_DRAFT_MUTATION: TypedDocumentNode<
  { saveTeamFinalSubmissionDraft: TeamFinalSubmission },
  { accessToken: string; report: FinalReport; expectedVersion: number | null }
> = gql`
  mutation SaveTeamFinalSubmissionDraft($accessToken: String!, $report: JSON!, $expectedVersion: Int) {
    saveTeamFinalSubmissionDraft(accessToken: $accessToken, report: $report, expectedVersion: $expectedVersion) {
      ${TEAM_FINAL_SUBMISSION_FIELDS}
    }
  }
`;

export const SUBMIT_FINAL_SUBMISSION_MUTATION: TypedDocumentNode<
  { submitTeamFinalSubmission: TeamFinalSubmission },
  { accessToken: string; report: FinalReport; expectedVersion: number | null }
> = gql`
  mutation SubmitTeamFinalSubmission($accessToken: String!, $report: JSON!, $expectedVersion: Int) {
    submitTeamFinalSubmission(accessToken: $accessToken, report: $report, expectedVersion: $expectedVersion) {
      ${TEAM_FINAL_SUBMISSION_FIELDS}
    }
  }
`;

export type AdminFinalSubmissionFilters = {
  submissionStatus?: string;
  reviewStatus?: FinalReviewStatus;
  problemCode?: string;
  stage?: string;
  deploymentStatus?: string;
  revenueStatus?: string;
  search?: string;
  page?: number;
  limit?: number;
};

export const ADMIN_FINAL_SUBMISSIONS_QUERY: TypedDocumentNode<
  { adminFinalSubmissions: { data: FinalSubmissionListItem[]; pagination: Pagination } },
  AdminFinalSubmissionFilters
> = gql`
  query AdminFinalSubmissions(
    $submissionStatus: String
    $reviewStatus: FinalReviewStatus
    $problemCode: String
    $stage: String
    $deploymentStatus: String
    $revenueStatus: String
    $search: String
    $page: Int
    $limit: Int
  ) {
    adminFinalSubmissions(
      submissionStatus: $submissionStatus
      reviewStatus: $reviewStatus
      problemCode: $problemCode
      stage: $stage
      deploymentStatus: $deploymentStatus
      revenueStatus: $revenueStatus
      search: $search
      page: $page
      limit: $limit
    ) {
      data {
        solutionId teamLeadName email phone problemCode solutionTitle solutionStatus teamSize
        finalSubmissionId submissionStatus stage deploymentStatus revenueStatus reviewStatus
        evidenceStatus submittedAt updatedAt
      }
      pagination { total page limit totalPages }
    }
  }
`;

export const ADMIN_FINAL_SUBMISSION_QUERY: TypedDocumentNode<
  { adminFinalSubmission: AdminFinalSubmission | null },
  { solutionId: string }
> = gql`
  query AdminFinalSubmission($solutionId: ID!) {
    adminFinalSubmission(solutionId: $solutionId) {
      solutionId problemCode solutionTitle solutionStatus
      team { id fullName email phone isLead }
      finalSubmissionId submissionStatus report
      submittedAt draftUpdatedAt reviewStatus evidenceStatus
      adminNote clarificationMessage reviewedAt reviewedByAdminId
    }
  }
`;

export const ADMIN_FINAL_SUBMISSION_SUMMARY_QUERY: TypedDocumentNode<
  { adminFinalSubmissionSummary: FinalSubmissionSummary },
  Record<string, never>
> = gql`
  query AdminFinalSubmissionSummary {
    adminFinalSubmissionSummary {
      eligibleTeams notStartedTeams draftTeams submittedTeams unreviewedSubmissions
      needsClarification registeredParticipants activeContributors
      byStage { key count }
      byDeploymentStatus { key count }
      projectsDeployedInField deploymentSites revenueGeneratingProjects
      revenueByCurrency { currency amount projects }
      directBeneficiaries { total projects }
      uniqueUsers { total projects }
      activeUsers { total projects }
      organisationsServed { total projects }
      stakeholderEngagements distinctOrganisationsEngaged adoptionCommitments
      measuredOutcomes estimatedOutcomes
    }
  }
`;

export const REVIEW_FINAL_SUBMISSION_MUTATION: TypedDocumentNode<
  { reviewFinalSubmission: boolean },
  {
    solutionId: string;
    input: {
      reviewStatus: FinalReviewStatus;
      evidenceStatus: FinalEvidenceStatus;
      adminNote?: string | null;
      clarificationMessage?: string | null;
    };
  }
> = gql`
  mutation ReviewFinalSubmission($solutionId: ID!, $input: ReviewFinalSubmissionInput!) {
    reviewFinalSubmission(solutionId: $solutionId, input: $input)
  }
`;
