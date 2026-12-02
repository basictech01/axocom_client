import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { useApolloClient } from "@apollo/client/react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight, Loader2, Save, Search, XCircle } from "lucide-react";
import { toast } from "sonner";
import { FinalReportView } from "~/features/hackathon/components/FinalReportView";
import { getProblemById } from "~/features/hackathon/lib/data";
import {
  DEPLOYMENT_LABELS,
  EVIDENCE_STATUS_LABELS,
  REVENUE_LABELS,
  REVIEW_STATUS_LABELS,
  STAGE_LABELS,
  SUBMISSION_STATUS_LABELS,
  formatDate,
  formatMoney,
} from "~/features/hackathon/lib/final-report";
import {
  ADMIN_FINAL_SUBMISSION_QUERY,
  ADMIN_FINAL_SUBMISSION_SUMMARY_QUERY,
  ADMIN_FINAL_SUBMISSIONS_QUERY,
  REVIEW_FINAL_SUBMISSION_MUTATION,
} from "~/features/hackathon/services";
import type {
  AdminFinalSubmission,
  FinalEvidenceStatus,
  FinalListStatus,
  FinalReviewStatus,
  FinalSubmissionListItem,
  FinalSubmissionSummary,
  Pagination,
} from "~/features/hackathon/types";

const selectClass = "px-3 py-1.5 rounded-lg bg-card border border-border text-sm outline-none focus:border-primary/50";
const textareaClass = "w-full px-4 py-3 rounded-xl bg-card border border-border text-foreground outline-none focus:border-primary/50 transition-all resize-y text-sm";
const number = (value: number) => new Intl.NumberFormat("en-IN").format(value);

const submissionStatusClass: Record<FinalListStatus, string> = {
  not_started: "text-muted-foreground",
  draft: "text-warning",
  submitted: "text-success",
};

function labelFor(key: string, labels: Record<string, string>) {
  return labels[key] ?? (key === "unspecified" ? "Not specified" : key);
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function StatCard({ label, value, detail }: { label: string; value: ReactNode; detail?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</p>
      <div className="mt-2 font-display text-2xl font-bold text-foreground">{value}</div>
      {detail && <div className="mt-1 text-xs text-muted-foreground">{detail}</div>}
    </div>
  );
}

function Distribution({ title, rows, labels }: { title: string; rows: Array<{ key: string; count: number }>; labels: Record<string, string> }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{title}</p>
      {total === 0 ? <p className="mt-3 text-sm text-muted-foreground">No submissions yet.</p> : (
        <div className="mt-3 space-y-2">
          {rows.map((row) => (
            <div key={row.key}>
              <div className="flex justify-between text-xs text-foreground"><span>{labelFor(row.key, labels)}</span><span className="font-semibold">{row.count}</span></div>
              <div className="mt-1 h-1.5 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(row.count / total) * 100}%` }} /></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SummaryPanel({ summary }: { summary: FinalSubmissionSummary }) {
  const reach = (value: { total: number; projects: number }) =>
    value.projects === 0 ? "—" : number(value.total);
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Final reports submitted"
          value={<>{summary.submittedTeams} <span className="text-base font-medium text-muted-foreground">/ {summary.eligibleTeams} teams</span></>}
          detail={`${summary.draftTeams} in draft · ${summary.notStartedTeams} not started`}
        />
        <StatCard label="Awaiting review" value={summary.unreviewedSubmissions} detail={`${summary.needsClarification} need clarification`} />
        <StatCard label="Participants" value={number(summary.registeredParticipants)} detail={`${number(summary.activeContributors)} active contributors in submitted reports`} />
        <StatCard label="Field deployments" value={summary.projectsDeployedInField} detail={`projects · ${summary.deploymentSites} pilot / live sites`} />
        <StatCard
          label="Revenue received"
          value={summary.revenueByCurrency.length === 0 ? "—" : (
            <div className="space-y-0.5">{summary.revenueByCurrency.map((row) => <p key={row.currency} className="text-xl">{formatMoney(row.amount, row.currency)}</p>)}</div>
          )}
          detail={`${summary.revenueGeneratingProjects} revenue-generating projects`}
        />
        <StatCard
          label="Direct beneficiaries"
          value={reach(summary.directBeneficiaries)}
          detail={`Team-reported by ${summary.directBeneficiaries.projects} projects; may overlap`}
        />
        <StatCard
          label="Product users"
          value={reach(summary.uniqueUsers)}
          detail={`${reach(summary.activeUsers)} active · ${reach(summary.organisationsServed)} organisations served`}
        />
        <StatCard
          label="Stakeholder engagements"
          value={summary.stakeholderEngagements}
          detail={`${summary.distinctOrganisationsEngaged} organisations · ${summary.adoptionCommitments} pilot / adoption commitments`}
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Distribution title="Product stage" rows={summary.byStage} labels={STAGE_LABELS} />
        <Distribution title="Ground implementation" rows={summary.byDeploymentStatus} labels={DEPLOYMENT_LABELS} />
        <StatCard
          label="Outcome metrics reported"
          value={summary.measuredOutcomes + summary.estimatedOutcomes}
          detail={`${summary.measuredOutcomes} measured · ${summary.estimatedOutcomes} estimated`}
        />
      </div>
    </div>
  );
}

function ReviewDrawer({ solutionId, onClose, onChanged, onUnauthorized }: {
  solutionId: string;
  onClose: () => void;
  onChanged: () => void;
  onUnauthorized: () => void | Promise<void>;
}) {
  const client = useApolloClient();
  const [detail, setDetail] = useState<AdminFinalSubmission | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [reviewStatus, setReviewStatus] = useState<FinalReviewStatus>("reviewed");
  const [evidenceStatus, setEvidenceStatus] = useState<FinalEvidenceStatus>("unreviewed");
  const [adminNote, setAdminNote] = useState("");
  const [clarification, setClarification] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  async function handleError(error: unknown, fallback: string) {
    const message = errorText(error, fallback);
    if (/unauthorized|admin access required/i.test(message)) await onUnauthorized();
    else toast.error(message);
  }

  async function load() {
    setIsLoading(true);
    try {
      const { data } = await client.query({ query: ADMIN_FINAL_SUBMISSION_QUERY, variables: { solutionId }, fetchPolicy: "network-only" });
      const next = data?.adminFinalSubmission ?? null;
      setDetail(next);
      setReviewStatus(next?.reviewStatus && next.reviewStatus !== "unreviewed" ? next.reviewStatus : "reviewed");
      setEvidenceStatus(next?.evidenceStatus ?? "unreviewed");
      setAdminNote(next?.adminNote ?? "");
      setClarification(next?.clarificationMessage ?? "");
    } catch (error) {
      await handleError(error, "Failed to load the final submission");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [solutionId]);

  async function saveReview(event: FormEvent) {
    event.preventDefault();
    if (reviewStatus === "needs_clarification" && !clarification.trim()) {
      toast.error("Write the message the team should see when asking for clarification.");
      return;
    }
    setIsSaving(true);
    try {
      await client.mutate({
        mutation: REVIEW_FINAL_SUBMISSION_MUTATION,
        variables: {
          solutionId,
          input: { reviewStatus, evidenceStatus, adminNote: adminNote || null, clarificationMessage: clarification || null },
        },
      });
      toast.success("Review saved");
      onChanged();
      await load();
    } catch (error) {
      await handleError(error, "Failed to save the review");
    } finally {
      setIsSaving(false);
    }
  }

  const report = detail?.report ?? null;
  const problem = detail ? getProblemById(detail.problemCode) : undefined;

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm" />
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="fixed bottom-0 right-0 top-0 z-50 w-full max-w-4xl overflow-auto border-l border-border bg-background shadow-2xl"
      >
        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-mono text-xs text-muted-foreground">{solutionId}</p>
              <h2 className="mt-1 font-display text-2xl font-bold text-foreground">{detail?.solutionTitle ?? "Final submission"}</h2>
              {detail && <p className="mt-1 text-sm text-muted-foreground">{detail.problemCode} · {problem?.title ?? ""}</p>}
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-2 transition-colors hover:bg-secondary" aria-label="Close"><XCircle className="h-6 w-6 text-muted-foreground" /></button>
          </div>

          {isLoading || !detail ? (
            <div className="flex h-64 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
          ) : (
            <>
              <div className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Status</p>
                  <p className={`mt-1 font-semibold ${submissionStatusClass[detail.submissionStatus]}`}>{SUBMISSION_STATUS_LABELS[detail.submissionStatus]}</p>
                  {detail.submittedAt && <p className="text-xs text-muted-foreground">Submitted {new Date(detail.submittedAt).toLocaleString()}</p>}
                  {detail.submissionStatus === "draft" && detail.draftUpdatedAt && <p className="text-xs text-muted-foreground">Draft last saved {new Date(detail.draftUpdatedAt).toLocaleString()}</p>}
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Team</p>
                  <ul className="mt-1 space-y-1 text-sm text-foreground">
                    {detail.team.map((member) => (
                      <li key={member.id}>
                        {member.fullName}{member.isLead && <span className="ml-1 text-[10px] font-bold uppercase text-primary">Lead</span>}
                        <span className="block text-xs text-muted-foreground">{member.email} · {member.phone}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {!report ? (
                <div className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
                  This team has not submitted its final report yet. Drafts are private to the team until submitted.
                </div>
              ) : (
                <>
                  <form onSubmit={saveReview} className="space-y-4 rounded-2xl border border-primary/30 bg-primary/5 p-5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Admin review</h3>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="text-sm font-medium text-foreground">Review status
                        <select className={`${selectClass} mt-1.5 block w-full`} value={reviewStatus} onChange={(event) => setReviewStatus(event.target.value as FinalReviewStatus)}>
                          {(Object.keys(REVIEW_STATUS_LABELS) as FinalReviewStatus[]).map((key) => <option key={key} value={key}>{REVIEW_STATUS_LABELS[key]}</option>)}
                        </select>
                      </label>
                      <label className="text-sm font-medium text-foreground">Evidence check
                        <select className={`${selectClass} mt-1.5 block w-full`} value={evidenceStatus} onChange={(event) => setEvidenceStatus(event.target.value as FinalEvidenceStatus)}>
                          {(Object.keys(EVIDENCE_STATUS_LABELS) as FinalEvidenceStatus[]).map((key) => <option key={key} value={key}>{EVIDENCE_STATUS_LABELS[key]}</option>)}
                        </select>
                      </label>
                    </div>
                    <p className="text-xs text-muted-foreground">“Supported by evidence” means the linked evidence was checked, not that the claims were independently audited.</p>
                    <label className="block text-sm font-medium text-foreground">Private admin note
                      <textarea rows={3} className={`${textareaClass} mt-1.5`} placeholder="Only visible to admins" value={adminNote} onChange={(event) => setAdminNote(event.target.value)} />
                    </label>
                    <label className="block text-sm font-medium text-foreground">Message to the team {reviewStatus === "needs_clarification" ? <span className="text-destructive">*</span> : <span className="font-normal text-muted-foreground">(shown when clarification is needed)</span>}
                      <textarea rows={2} className={`${textareaClass} mt-1.5`} placeholder="Visible to the team leader" value={clarification} onChange={(event) => setClarification(event.target.value)} />
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <button type="submit" disabled={isSaving} className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-50">
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save review
                      </button>
                      {detail.reviewedAt && <span className="text-xs text-muted-foreground">Last reviewed {new Date(detail.reviewedAt).toLocaleString()}</span>}
                    </div>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="font-display text-xl font-bold text-foreground">Submitted report</h3>
                  </div>
                  <FinalReportView report={report} />
                </>
              )}
            </>
          )}
        </div>
      </motion.div>
    </>
  );
}

/** Admin review of teams' final 90-day reports, shown as a tab of the hackathon admin dashboard. */
export function FinalSubmissionsPanel({ onUnauthorized }: { onUnauthorized: () => void | Promise<void> }) {
  const client = useApolloClient();
  const [summary, setSummary] = useState<FinalSubmissionSummary | null>(null);
  const [data, setData] = useState<FinalSubmissionListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, limit: 20, totalPages: 1 });
  const [searchQuery, setSearchQuery] = useState("");
  const [submissionStatus, setSubmissionStatus] = useState("");
  const [reviewStatus, setReviewStatus] = useState("");
  const [deploymentStatus, setDeploymentStatus] = useState("");
  const [revenueStatus, setRevenueStatus] = useState("");
  const requestIdRef = useRef(0);

  async function fetchData(pageOverride?: number) {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    try {
      const [list, totals] = await Promise.all([
        client.query({
          query: ADMIN_FINAL_SUBMISSIONS_QUERY,
          variables: {
            submissionStatus: submissionStatus || undefined,
            reviewStatus: (reviewStatus || undefined) as FinalReviewStatus | undefined,
            deploymentStatus: deploymentStatus || undefined,
            revenueStatus: revenueStatus || undefined,
            search: searchQuery || undefined,
            page: pageOverride ?? page,
            limit: 20,
          },
          fetchPolicy: "network-only",
        }),
        client.query({ query: ADMIN_FINAL_SUBMISSION_SUMMARY_QUERY, fetchPolicy: "network-only" }),
      ]);
      if (requestId !== requestIdRef.current) return;
      if (!list.data || !totals.data) throw new Error("Failed to fetch final submissions");
      setData(list.data.adminFinalSubmissions.data);
      setPagination(list.data.adminFinalSubmissions.pagination);
      setSummary(totals.data.adminFinalSubmissionSummary);
    } catch (error) {
      if (requestId !== requestIdRef.current) return;
      const message = errorText(error, "Failed to fetch data");
      if (/unauthorized|admin access required/i.test(message)) await onUnauthorized();
      else toast.error(message);
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
  }

  useEffect(() => {
    void fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submissionStatus, reviewStatus, deploymentStatus, revenueStatus, page]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    if (page !== 1) setPage(1);
    else void fetchData(1);
  }

  return (
    <>
      <header className="sticky top-0 z-10 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-border bg-card/50 px-6 py-3 backdrop-blur-sm">
        <h2 className="font-display text-lg font-bold text-foreground">Final Submissions</h2>
        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleSearch} className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input type="text" placeholder="Team, email, title..." value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} className="w-40 rounded-lg border border-border bg-card py-1.5 pl-9 pr-4 text-sm outline-none focus:border-primary/50 sm:w-56" />
          </form>
          <select aria-label="Submission status" className={selectClass} value={submissionStatus} onChange={(event) => { setPage(1); setSubmissionStatus(event.target.value); }}>
            <option value="">All submissions</option>
            {(Object.keys(SUBMISSION_STATUS_LABELS) as FinalListStatus[]).map((key) => <option key={key} value={key}>{SUBMISSION_STATUS_LABELS[key]}</option>)}
          </select>
          <select aria-label="Review status" className={selectClass} value={reviewStatus} onChange={(event) => { setPage(1); setReviewStatus(event.target.value); }}>
            <option value="">All reviews</option>
            {(Object.keys(REVIEW_STATUS_LABELS) as FinalReviewStatus[]).map((key) => <option key={key} value={key}>{REVIEW_STATUS_LABELS[key]}</option>)}
          </select>
          <select aria-label="Ground implementation" className={selectClass} value={deploymentStatus} onChange={(event) => { setPage(1); setDeploymentStatus(event.target.value); }}>
            <option value="">All implementation</option>
            {Object.entries(DEPLOYMENT_LABELS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
          </select>
          <select aria-label="Revenue" className={selectClass} value={revenueStatus} onChange={(event) => { setPage(1); setRevenueStatus(event.target.value); }}>
            <option value="">All revenue</option>
            {Object.entries(REVENUE_LABELS).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
          </select>
        </div>
      </header>

      <div className="flex-1 space-y-6 overflow-auto p-6">
        {summary && <SummaryPanel summary={summary} />}

        {isLoading ? (
          <div className="flex h-48 items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : data.length === 0 ? (
          <p className="py-16 text-center text-muted-foreground">No teams match these filters.</p>
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-border bg-card">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-bold">Team / solution</th>
                    <th className="px-4 py-3 font-bold">Problem</th>
                    <th className="px-4 py-3 font-bold">Submission</th>
                    <th className="px-4 py-3 font-bold">Stage</th>
                    <th className="px-4 py-3 font-bold">Implementation</th>
                    <th className="px-4 py-3 font-bold">Revenue</th>
                    <th className="px-4 py-3 font-bold">Review</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.map((item) => (
                    <tr key={item.solutionId} onClick={() => setSelectedId(item.solutionId)} className="cursor-pointer transition-colors hover:bg-secondary/50">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-foreground">{item.solutionTitle}</p>
                        <p className="text-xs text-muted-foreground">{item.teamLeadName} · {item.teamSize} {item.teamSize === 1 ? "person" : "people"}</p>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">{item.problemCode}</td>
                      <td className="px-4 py-3">
                        <p className={`font-semibold ${submissionStatusClass[item.submissionStatus]}`}>{SUBMISSION_STATUS_LABELS[item.submissionStatus]}</p>
                        {item.submittedAt && <p className="text-xs text-muted-foreground">{formatDate(item.submittedAt)}</p>}
                      </td>
                      <td className="px-4 py-3 text-xs">{item.stage ? STAGE_LABELS[item.stage] : "—"}</td>
                      <td className="px-4 py-3 text-xs">{item.deploymentStatus ? DEPLOYMENT_LABELS[item.deploymentStatus] : "—"}</td>
                      <td className="px-4 py-3 text-xs">{item.revenueStatus ? REVENUE_LABELS[item.revenueStatus] : "—"}</td>
                      <td className="px-4 py-3 text-xs">
                        {item.reviewStatus && item.submissionStatus !== "draft" ? (
                          <>
                            <p className="font-semibold text-foreground">{REVIEW_STATUS_LABELS[item.reviewStatus]}</p>
                            {item.evidenceStatus && item.evidenceStatus !== "unreviewed" && <p className="text-muted-foreground">{EVIDENCE_STATUS_LABELS[item.evidenceStatus]}</p>}
                          </>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground"><ChevronRight className="h-4 w-4" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col items-center justify-between gap-3 border-t border-border pt-4 sm:flex-row">
              <p className="text-sm text-muted-foreground">Page {pagination.page} of {pagination.totalPages} · {pagination.total} teams</p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || isLoading} className="rounded-lg border border-border px-4 py-2 text-sm transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
                <button type="button" onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))} disabled={page >= pagination.totalPages || isLoading} className="rounded-lg border border-border px-4 py-2 text-sm transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-40">Next</button>
              </div>
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {selectedId && (
          <ReviewDrawer
            key={selectedId}
            solutionId={selectedId}
            onClose={() => setSelectedId(null)}
            onChanged={() => void fetchData()}
            onUnauthorized={onUnauthorized}
          />
        )}
      </AnimatePresence>
    </>
  );
}
