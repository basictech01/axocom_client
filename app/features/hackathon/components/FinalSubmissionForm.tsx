import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useApolloClient } from "@apollo/client/react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock3,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "~/features/hackathon/components/ui/button";
import { FinalReportView } from "~/features/hackathon/components/FinalReportView";
import {
  CLAIM_BASIS_LABELS,
  DEPLOYMENT_LABELS,
  ENGAGEMENT_FORMAT_LABELS,
  ENGAGEMENT_OUTCOME_LABELS,
  REVENUE_LABELS,
  REVIEW_STATUS_LABELS,
  STAGE_LABELS,
  emptyDeployment,
  emptyEngagement,
  emptyFinalReport,
  emptyMetric,
  emptyRevenueEntry,
  formatDate,
} from "~/features/hackathon/lib/final-report";
import {
  SAVE_FINAL_SUBMISSION_DRAFT_MUTATION,
  SUBMIT_FINAL_SUBMISSION_MUTATION,
  TEAM_FINAL_SUBMISSION_QUERY,
} from "~/features/hackathon/services";
import type { FinalReport, TeamFinalSubmission } from "~/features/hackathon/types";

const AUTOSAVE_DELAY_MS = 4000;
const inputClass = "h-11 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/20";
const textareaClass = "w-full resize-y rounded-md border border-input bg-background p-3 text-sm leading-relaxed text-foreground outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/20";

const STEPS = [
  { title: "Solution", heading: "Problem and delivered solution" },
  { title: "90-day journey", heading: "The complete 90-day journey" },
  { title: "Ground implementation", heading: "Ground-level implementation" },
  { title: "Impact", heading: "Real impact on the problem" },
  { title: "People reached", heading: "People reached and actual usage" },
  { title: "Revenue", heading: "Revenue and financial value" },
  { title: "Stakeholders", heading: "Presentations and stakeholder engagement" },
  { title: "Security", heading: "Security and data protection" },
  { title: "Usability", heading: "Usability and fit for Uttarakhand" },
  { title: "Team", heading: "Your team" },
  { title: "Future plans", heading: "Future plans and what you need" },
  { title: "Review & submit", heading: "Review and submit" },
] as const;

type Roster = Array<{ memberId: string; name: string }>;

function errorMessage(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function today() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Adds teammates registered after the draft was last saved. */
function withRoster(report: FinalReport, roster: Roster): FinalReport {
  const known = new Set(report.team.contributions.map((member) => member.memberId));
  const missing = roster.filter((member) => !known.has(member.memberId));
  if (missing.length === 0) return report;
  return {
    ...report,
    team: {
      ...report.team,
      contributions: [
        ...report.team.contributions,
        ...missing.map((member) => ({ ...member, role: "", active: false, contribution: "", resumeUrl: "" })),
      ],
    },
  };
}

function Label({ children, required, htmlFor }: { children: ReactNode; required?: boolean; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
      {children}
      {required ? <span className="text-destructive"> *</span> : <span className="font-normal text-muted-foreground"> (optional)</span>}
    </label>
  );
}

function TextArea({ label, hint, value, onChange, required, rows = 4, id }: {
  label: string; hint?: string; value: string; onChange: (value: string) => void; required?: boolean; rows?: number; id: string;
}) {
  return (
    <div>
      <Label htmlFor={id} required={required}>{label}</Label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <textarea id={id} rows={rows} maxLength={5000} className={`${textareaClass} mt-2`} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}

function TextInput({ label, hint, value, onChange, required, type = "text", placeholder, id, maxLength = 300 }: {
  label: string; hint?: string; value: string; onChange: (value: string) => void; required?: boolean;
  type?: "text" | "url" | "date"; placeholder?: string; id: string; maxLength?: number;
}) {
  return (
    <div>
      <Label htmlFor={id} required={required}>{label}</Label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <input
        id={id}
        type={type}
        maxLength={type === "url" ? 2000 : maxLength}
        max={type === "date" ? today() : undefined}
        placeholder={placeholder ?? (type === "url" ? "https://" : undefined)}
        className={`${inputClass} mt-2`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function NumberInput({ label, hint, value, onChange, required, integer = true, id }: {
  label: string; hint?: string; value: number | null; onChange: (value: number | null) => void; required?: boolean; integer?: boolean; id: string;
}) {
  return (
    <div>
      <Label htmlFor={id} required={required}>{label}</Label>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <input
        id={id}
        type="number"
        min={integer ? 0 : undefined}
        step={integer ? 1 : "any"}
        placeholder="Leave blank if unknown"
        className={`${inputClass} mt-2`}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value === "" ? null : Number(event.target.value))}
      />
    </div>
  );
}

function SelectInput<T extends string>({ label, value, options, onChange, required, id }: {
  label: string; value: T | null; options: Record<T, string>; onChange: (value: T | null) => void; required?: boolean; id: string;
}) {
  return (
    <div>
      <Label htmlFor={id} required={required}>{label}</Label>
      <select id={id} className={`${inputClass} mt-2`} value={value ?? ""} onChange={(event) => onChange((event.target.value || null) as T | null)}>
        <option value="">Select…</option>
        {(Object.entries(options) as Array<[T, string]>).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
    </div>
  );
}

function ChoiceGroup<T extends string>({ label, hint, value, options, onChange, name }: {
  label: string; hint?: string; value: T | null; options: Record<T, string>; onChange: (value: T) => void; name: string;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold text-foreground">{label}<span className="text-destructive"> *</span></legend>
      {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {(Object.entries(options) as Array<[T, string]>).map(([key, text]) => (
          <label key={key} className={`flex cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 text-sm transition ${value === key ? "border-primary bg-primary/10 font-semibold text-foreground" : "border-input text-muted-foreground hover:border-primary/40"}`}>
            <input type="radio" name={name} className="accent-primary" checked={value === key} onChange={() => onChange(key)} />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ListEditor<T>({ items, onChange, create, render, addLabel, itemLabel, max }: {
  items: T[]; onChange: (items: T[]) => void; create: () => T; addLabel: string; itemLabel: string; max: number;
  render: (item: T, update: (patch: Partial<T>) => void, index: number) => ReactNode;
}) {
  return (
    <div className="space-y-4">
      {items.map((item, index) => (
        <div key={index} className="border border-border bg-muted/20 p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-xs font-bold uppercase text-primary">{itemLabel} #{index + 1}</p>
            <button type="button" className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive" onClick={() => onChange(items.filter((_, i) => i !== index))}>
              <Trash2 size={14} /> Remove
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {render(item, (patch) => onChange(items.map((current, i) => (i === index ? { ...current, ...patch } : current))), index)}
          </div>
        </div>
      ))}
      {items.length < max && (
        <Button type="button" variant="outline" className="rounded-md" onClick={() => onChange([...items, create()])}>
          <Plus /> {addLabel}
        </Button>
      )}
    </div>
  );
}

function Wide({ children }: { children: ReactNode }) {
  return <div className="sm:col-span-2">{children}</div>;
}

function ProblemList({ message }: { message: string }) {
  const [heading, ...lines] = message.split("\n");
  return (
    <div role="alert" className="border-l-2 border-destructive bg-destructive/10 p-4 text-sm text-destructive">
      <p className="flex items-center gap-2 font-semibold"><AlertTriangle size={16} /> {heading}</p>
      {lines.length > 0 && (
        <ul className="mt-2 max-h-64 list-disc space-y-1 overflow-auto pl-6">
          {lines.map((line) => <li key={line}>{line.replace(/^- /, "")}</li>)}
        </ul>
      )}
    </div>
  );
}

export function FinalSubmissionForm({ accessToken, roster, problemTitle, onSessionExpired }: {
  accessToken: string;
  roster: Roster;
  problemTitle?: string;
  onSessionExpired: () => void;
}) {
  const client = useApolloClient();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<TeamFinalSubmission | null>(null);
  const [report, setReport] = useState<FinalReport>(() => emptyFinalReport(roster));
  const [version, setVersion] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [hasConflict, setHasConflict] = useState(false);
  const [problems, setProblems] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);
  const changeCounter = useRef(0);
  const savingRef = useRef(false);
  const submittingRef = useRef(false);
  const latest = useRef({ report, version });
  latest.current = { report, version };

  const rosterKey = roster.map((member) => member.memberId).join(",");
  const isEditable = !submission || submission.status !== "submitted";

  async function load() {
    setIsLoading(true);
    setLoadError(null);
    try {
      const { data } = await client.query({
        query: TEAM_FINAL_SUBMISSION_QUERY,
        variables: { accessToken },
        fetchPolicy: "network-only",
      });
      const existing = data?.teamFinalSubmission ?? null;
      setSubmission(existing);
      setReport(withRoster(existing?.report ?? emptyFinalReport(roster), roster));
      setVersion(existing?.version ?? null);
      setIsDirty(false);
      setHasConflict(false);
      setProblems(null);
    } catch (error) {
      if (/unauthorized|expired/i.test(errorMessage(error, ""))) return onSessionExpired();
      setLoadError(errorMessage(error, "Could not load your final submission."));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  useEffect(() => {
    setReport((current) => withRoster(current, roster));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rosterKey]);

  function handleRequestError(error: unknown, fallback: string) {
    const message = errorMessage(error, fallback);
    if (/unauthorized|expired/i.test(message)) {
      onSessionExpired();
    } else if (/changed elsewhere/i.test(message)) {
      setHasConflict(true);
    } else if (/already been submitted/i.test(message)) {
      toast.error(message);
      void load();
    } else {
      setProblems(message);
    }
  }

  async function save(): Promise<boolean> {
    if (savingRef.current || submittingRef.current || hasConflict || !isEditable) return false;
    savingRef.current = true;
    setIsSaving(true);
    const changeAtStart = changeCounter.current;
    try {
      const { data } = await client.mutate({
        mutation: SAVE_FINAL_SUBMISSION_DRAFT_MUTATION,
        variables: { accessToken, report: latest.current.report, expectedVersion: latest.current.version },
      });
      const saved = data?.saveTeamFinalSubmissionDraft;
      if (!saved) throw new Error("Could not save your draft.");
      setSubmission(saved);
      setVersion(saved.version);
      setLastSavedAt(new Date());
      setProblems(null);
      // Keep edits typed while the save was in flight marked as unsaved.
      if (changeCounter.current === changeAtStart) setIsDirty(false);
      return true;
    } catch (error) {
      handleRequestError(error, "Could not save your draft.");
      return false;
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }

  useEffect(() => {
    if (!isDirty || !isEditable || hasConflict || isSubmitting) return;
    const timer = window.setTimeout(() => void save(), AUTOSAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report, isDirty, isEditable, hasConflict, isSubmitting]);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  function update<K extends keyof FinalReport>(section: K, patch: Partial<FinalReport[K]>) {
    changeCounter.current += 1;
    setIsDirty(true);
    setReport((current) => ({ ...current, [section]: { ...current[section], ...patch } }));
  }

  async function goTo(nextStep: number) {
    // Stay on the current step if its answers could not be saved, so the problem stays in view.
    if (isDirty && !(await save()) && !savingRef.current) return;
    setStep(nextStep);
    document.getElementById("final-submission")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function handleSubmit() {
    if (savingRef.current || submittingRef.current) return;
    if (!confirm("Submit your final report? You will not be able to edit it.")) return;
    submittingRef.current = true;
    setIsSubmitting(true);
    setProblems(null);
    try {
      const { data } = await client.mutate({
        mutation: SUBMIT_FINAL_SUBMISSION_MUTATION,
        variables: { accessToken, report: latest.current.report, expectedVersion: latest.current.version },
      });
      const submitted = data?.submitTeamFinalSubmission;
      if (!submitted) throw new Error("Could not submit your final report.");
      setSubmission(submitted);
      setReport(submitted.report);
      setVersion(submitted.version);
      setIsDirty(false);
      toast.success("Final report submitted. Thank you!");
    } catch (error) {
      handleRequestError(error, "Could not submit your final report.");
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  const saveStatus = useMemo(() => {
    if (isSaving) return "Saving…";
    if (isDirty) return "Unsaved changes";
    if (lastSavedAt) return `Saved at ${lastSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;
    if (submission) return `Draft saved ${formatDate(submission.updatedAt)}`;
    return "Not saved yet";
  }, [isSaving, isDirty, lastSavedAt, submission]);

  if (isLoading) {
    return <div className="flex h-40 items-center justify-center border border-border bg-card"><Loader2 className="animate-spin text-primary" /></div>;
  }
  if (loadError) {
    return (
      <div className="border border-border bg-card p-6">
        <ProblemList message={loadError} />
        <Button type="button" variant="outline" className="mt-4 rounded-md" onClick={() => void load()}><RefreshCw /> Try again</Button>
      </div>
    );
  }

  if (submission && !isEditable) {
    return (
      <div className="space-y-5">
        <div className="flex flex-col gap-3 border border-success/30 bg-success/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3 text-success">
            <CheckCircle2 className="mt-0.5 shrink-0" size={22} />
            <div>
              <p className="font-semibold">Final report submitted on {formatDate(submission.submittedAt)}</p>
              <p className="text-sm">
                Status: {REVIEW_STATUS_LABELS[submission.reviewStatus]}
              </p>
            </div>
          </div>
        </div>
        {submission.clarificationMessage && (
          <div className="border-l-2 border-amber-500 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200">
            <p className="font-semibold">Message from the organisers</p>
            <p className="mt-1 whitespace-pre-wrap">{submission.clarificationMessage}</p>
          </div>
        )}
        <FinalReportView report={submission.report} />
      </div>
    );
  }

  const { solution, journey, implementation, impact, reach, revenue, engagements, security, usability, team, plans, declaration } = report;
  const isDeployed = implementation.status === "field_pilot" || implementation.status === "live";

  return (
    <div className="border border-border bg-card">
      <div className="flex flex-col gap-3 border-b border-border px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          {isSaving ? <Loader2 size={15} className="animate-spin" /> : <Clock3 size={15} />} {saveStatus}
        </p>
        <Button type="button" variant="outline" size="sm" className="rounded-md" onClick={() => void save()} disabled={isSaving || !isDirty || hasConflict}>
          <Save /> Save draft
        </Button>
      </div>

      {hasConflict && (
        <div className="mx-6 mt-5 flex flex-col gap-3 border-l-2 border-destructive bg-destructive/10 p-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between">
          <p>This report was changed in another tab or by a teammate. Reload to continue from the latest saved version; unsaved changes here will be lost.</p>
          <Button type="button" variant="outline" size="sm" className="shrink-0 rounded-md" onClick={() => void load()}><RefreshCw /> Reload</Button>
        </div>
      )}

      <nav aria-label="Report sections" className="flex gap-1 overflow-x-auto border-b border-border px-4 py-3">
        {STEPS.map((item, index) => (
          <button
            key={item.title}
            type="button"
            onClick={() => void goTo(index)}
            className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition ${step === index ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
          >
            {index + 1}. {item.title}
          </button>
        ))}
      </nav>

      <div className="space-y-6 p-6">
        <h3 className="font-display text-xl font-bold text-foreground">{STEPS[step].heading}</h3>

        {step === 0 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Wide><TextInput id="fs-one-liner" required maxLength={50} label="Describe what you do in one sentence" hint="50 characters or fewer." value={solution.oneLiner} onChange={(value) => update("solution", { oneLiner: value })} /></Wide>
            {problemTitle && (
              <Wide>
                <div className="border-l-2 border-primary/40 bg-muted/30 p-3 text-sm">
                  <p className="text-xs font-bold uppercase text-muted-foreground">Registered problem</p>
                  <p className="mt-1 font-semibold text-foreground">{problemTitle}</p>
                </div>
              </Wide>
            )}
            <Wide><TextArea id="fs-problem" required label="How did you solve this problem?" hint="Your approach: the core idea, how it works, and why it addresses the problem." value={solution.problemSummary} onChange={(value) => update("solution", { problemSummary: value })} /></Wide>
            <Wide><TextArea id="fs-insight" required rows={3} label="What do you understand about this problem that others don't?" hint="A non-obvious insight from your fieldwork, data or experience." value={solution.uniqueInsight} onChange={(value) => update("solution", { uniqueInsight: value })} /></Wide>
            <Wide><TextArea id="fs-affected" required rows={3} label="Who experiences this problem?" value={solution.affectedUsers} onChange={(value) => update("solution", { affectedUsers: value })} /></Wide>
            <Wide><TextArea id="fs-prior" required rows={3} label="What already existed before the programme?" hint="Earlier code, products or research. Write “None” if you started from scratch." value={solution.priorWork} onChange={(value) => update("solution", { priorWork: value })} /></Wide>
            <TextArea id="fs-working" required label="What works today?" value={solution.workingFeatures} onChange={(value) => update("solution", { workingFeatures: value })} />
            <TextArea id="fs-incomplete" required label="What is still incomplete?" hint="Write “None” if everything planned works." value={solution.incompleteFeatures} onChange={(value) => update("solution", { incompleteFeatures: value })} />
            <Wide><ChoiceGroup name="fs-stage" label="Current stage" value={solution.stage} options={STAGE_LABELS} onChange={(value) => update("solution", { stage: value })} /></Wide>
            <TextInput id="fs-demo" type="url" label="Demo link" value={solution.demoUrl} onChange={(value) => update("solution", { demoUrl: value })} />
            <TextInput id="fs-repo" type="url" label="Repository link" hint="Skip if the code is proprietary." value={solution.repositoryUrl} onChange={(value) => update("solution", { repositoryUrl: value })} />
            <TextInput id="fs-deck" type="url" label="Presentation / deck link" value={solution.presentationUrl} onChange={(value) => update("solution", { presentationUrl: value })} />
          </div>
        )}

        {step === 1 && (
          <div className="space-y-8">
            <p className="text-sm text-muted-foreground">Tell the full story: where you started, what you learned about the problem, what you changed and why. Failed experiments and pivots are just as valuable as successes.</p>
            <div className="grid gap-5 sm:grid-cols-2">
              <p className="text-xs font-bold uppercase text-primary sm:col-span-2">Starting point</p>
              <TextArea id="fs-j-understanding" required label="How did you initially understand the problem?" value={journey.initialUnderstanding} onChange={(value) => update("journey", { initialUnderstanding: value })} />
              <TextArea id="fs-j-initial-build" required label="What did you initially build?" hint="Your first prototype: what it did and its limitations." value={journey.initialBuild} onChange={(value) => update("journey", { initialBuild: value })} />
              <Wide><TextArea id="fs-j-assumptions" rows={3} label="What were your initial assumptions?" value={journey.initialAssumptions} onChange={(value) => update("journey", { initialAssumptions: value })} /></Wide>

              <p className="pt-2 text-xs font-bold uppercase text-primary sm:col-span-2">Discovering the problem space</p>
              <TextArea id="fs-j-methods" required label="How did you research the problem?" hint="Field visits, interviews, data analysis, stakeholder meetings… Do not include personal contact details." value={journey.researchMethods} onChange={(value) => update("journey", { researchMethods: value })} />
              <TextArea id="fs-j-findings" required label="What did you find out about the problem?" hint="Real constraints, user needs and surprises." value={journey.keyFindings} onChange={(value) => update("journey", { keyFindings: value })} />
              <Wide><TextArea id="fs-j-changed" required rows={3} label="Which assumptions were confirmed or proven wrong?" value={journey.assumptionsChanged} onChange={(value) => update("journey", { assumptionsChanged: value })} /></Wide>

              <p className="pt-2 text-xs font-bold uppercase text-primary sm:col-span-2">Month by month</p>
              <p className="-mt-3 text-xs text-muted-foreground sm:col-span-2">For each period: work done, discoveries, experiments, feedback, product changes, results and blockers. If little happened, say so and why.</p>
              <Wide><TextArea id="fs-j-30" required label="Days 1–30" value={journey.days1To30} onChange={(value) => update("journey", { days1To30: value })} /></Wide>
              <Wide><TextArea id="fs-j-60" required label="Days 31–60" value={journey.days31To60} onChange={(value) => update("journey", { days31To60: value })} /></Wide>
              <Wide><TextArea id="fs-j-90" required label="Days 61–90" value={journey.days61To90} onChange={(value) => update("journey", { days61To90: value })} /></Wide>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <p className="text-xs font-bold uppercase text-primary sm:col-span-2">Where you ended up</p>
              <Wide><TextArea id="fs-j-compare" required label="Initial versus final product" hint="Compare problem understanding, target users, capabilities, usability, reliability and deployment readiness." value={journey.initialVsFinal} onChange={(value) => update("journey", { initialVsFinal: value })} /></Wide>
              <TextArea id="fs-j-gaps" required rows={3} label="Remaining gaps" value={journey.remainingGaps} onChange={(value) => update("journey", { remainingGaps: value })} />
              <TextInput id="fs-j-report" type="url" label="Link to a full report document" value={journey.fullReportUrl} onChange={(value) => update("journey", { fullReportUrl: value })} />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <ChoiceGroup name="fs-deploy" label="Has the solution been used outside your team?" value={implementation.status} options={DEPLOYMENT_LABELS} onChange={(value) => update("implementation", { status: value, deployments: value === "field_pilot" || value === "live" ? implementation.deployments : [] })} />
            <TextArea id="fs-impl-summary" required label={isDeployed ? "Summary of the ground-level implementation" : "What ground-level work has happened, and what is stopping deployment?"} value={implementation.summary} onChange={(value) => update("implementation", { summary: value })} />
            {isDeployed && (
              <div>
                <p className="text-xs font-bold uppercase text-primary">Pilots and deployments<span className="text-destructive"> *</span></p>
                <p className="mb-4 mt-1 text-xs text-muted-foreground">Add each site or organisation where real users used the solution.</p>
                <ListEditor
                  items={implementation.deployments}
                  onChange={(deployments) => update("implementation", { deployments })}
                  create={emptyDeployment}
                  addLabel="Add deployment"
                  itemLabel="Deployment"
                  max={20}
                  render={(item, set, index) => (
                    <>
                      <TextInput id={`fs-d-loc-${index}`} required label="Location" value={item.location} onChange={(value) => set({ location: value })} />
                      <TextInput id={`fs-d-org-${index}`} required label="Host organisation" value={item.organisation} onChange={(value) => set({ organisation: value })} />
                      <TextInput id={`fs-d-start-${index}`} type="date" required label="Start date" value={item.startDate} onChange={(value) => set({ startDate: value })} />
                      <div className="space-y-2">
                        <TextInput id={`fs-d-end-${index}`} type="date" label="End date" value={item.ongoing ? "" : item.endDate} onChange={(value) => set({ endDate: value })} />
                        <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" className="accent-primary" checked={item.ongoing} onChange={(event) => set({ ongoing: event.target.checked, endDate: event.target.checked ? "" : item.endDate })} /> Still running</label>
                      </div>
                      <TextInput id={`fs-d-users-${index}`} label="Target users" value={item.targetUsers} onChange={(value) => set({ targetUsers: value })} />
                      <TextInput id={`fs-d-op-${index}`} label="Operated / supported by" value={item.operatedBy} onChange={(value) => set({ operatedBy: value })} />
                      <TextArea id={`fs-d-use-${index}`} required rows={2} label="Operational use case" value={item.useCase} onChange={(value) => set({ useCase: value })} />
                      <TextArea id={`fs-d-field-${index}`} required rows={2} label="What was done on site" value={item.fieldActivities} onChange={(value) => set({ fieldActivities: value })} />
                    </>
                  )}
                />
              </div>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <TextArea id="fs-impl-worked" required={isDeployed} rows={3} label="What worked?" value={implementation.whatWorked} onChange={(value) => update("implementation", { whatWorked: value })} />
              <TextArea id="fs-impl-failed" required={isDeployed} rows={3} label="What failed or did not work?" value={implementation.whatFailed} onChange={(value) => update("implementation", { whatFailed: value })} />
              <Wide><TextArea id="fs-impl-barriers" rows={3} label="What prevents wider adoption?" hint="Permissions, funding, infrastructure, training…" value={implementation.adoptionBarriers} onChange={(value) => update("implementation", { adoptionBarriers: value })} /></Wide>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <TextArea id="fs-impact-summary" required label="What changed for users or the problem owner because of your solution?" hint="Be specific. If nothing has changed yet, say so honestly — that is a valid answer." value={impact.outcomeSummary} onChange={(value) => update("impact", { outcomeSummary: value })} />
            <TextArea id="fs-impact-groups" rows={3} label="Who benefited?" value={impact.beneficiaryGroups} onChange={(value) => update("impact", { beneficiaryGroups: value })} />
            <div>
              <p className="text-xs font-bold uppercase text-primary">Outcome metrics (optional)</p>
              <p className="mb-4 mt-1 text-xs text-muted-foreground">Achieved results only — not future targets. Measured results need an evidence link.</p>
              <ListEditor
                items={impact.metrics}
                onChange={(metrics) => update("impact", { metrics })}
                create={emptyMetric}
                addLabel="Add outcome metric"
                itemLabel="Metric"
                max={20}
                render={(item, set, index) => (
                  <>
                    <TextInput id={`fs-o-name-${index}`} required label="What was measured" placeholder="e.g. Time to issue an alert" value={item.name} onChange={(value) => set({ name: value })} />
                    <TextInput id={`fs-o-unit-${index}`} required label="Unit" placeholder="e.g. minutes, %, cases" maxLength={100} value={item.unit} onChange={(value) => set({ unit: value })} />
                    <NumberInput id={`fs-o-base-${index}`} integer={false} label="Before (baseline)" value={item.baseline} onChange={(value) => set({ baseline: value })} />
                    <NumberInput id={`fs-o-result-${index}`} integer={false} required label="After (achieved)" value={item.result} onChange={(value) => set({ result: value })} />
                    <TextInput id={`fs-o-start-${index}`} type="date" required label="Measured from" value={item.periodStart} onChange={(value) => set({ periodStart: value })} />
                    <TextInput id={`fs-o-end-${index}`} type="date" required label="Measured to" value={item.periodEnd} onChange={(value) => set({ periodEnd: value })} />
                    <SelectInput id={`fs-o-basis-${index}`} required label="Measured or estimated" value={item.basis} options={CLAIM_BASIS_LABELS} onChange={(value) => set({ basis: value })} />
                    <NumberInput id={`fs-o-sample-${index}`} label="Sample size" value={item.sampleSize} onChange={(value) => set({ sampleSize: value })} />
                    <Wide><TextArea id={`fs-o-method-${index}`} required rows={2} label="How it was measured or estimated" value={item.method} onChange={(value) => set({ method: value })} /></Wide>
                    <Wide><TextInput id={`fs-o-evidence-${index}`} type="url" required={item.basis === "measured"} label="Evidence link" value={item.evidenceUrl} onChange={(value) => set({ evidenceUrl: value })} /></Wide>
                  </>
                )}
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <p className="text-sm text-muted-foreground">Count people outside your team only. Leave a figure blank if you do not know it — blank means unknown, 0 means none.</p>
            <div className="grid gap-5 sm:grid-cols-3">
              <NumberInput id="fs-r-direct" label="Direct beneficiaries" hint="People who directly benefited" value={reach.directBeneficiaries} onChange={(value) => update("reach", { directBeneficiaries: value })} />
              <NumberInput id="fs-r-indirect" label="Indirect reach" hint="Estimated, e.g. families of users" value={reach.indirectReach} onChange={(value) => update("reach", { indirectReach: value })} />
              <NumberInput id="fs-r-unique" label="Unique product users" value={reach.uniqueUsers} onChange={(value) => update("reach", { uniqueUsers: value })} />
              <NumberInput id="fs-r-active" label="Active users" value={reach.activeUsers} onChange={(value) => update("reach", { activeUsers: value })} />
              <NumberInput id="fs-r-orgs" label="Organisations served" value={reach.organisationsServed} onChange={(value) => update("reach", { organisationsServed: value })} />
              <NumberInput id="fs-r-events" label="Usage events" hint="e.g. requests completed" value={reach.usageEvents} onChange={(value) => update("reach", { usageEvents: value })} />
            </div>
            <div className="grid gap-5 sm:grid-cols-3">
              <SelectInput id="fs-r-basis" label="Are these measured or estimated?" value={reach.basis} options={CLAIM_BASIS_LABELS} onChange={(value) => update("reach", { basis: value })} />
              <TextInput id="fs-r-start" type="date" label="Counted from" value={reach.periodStart} onChange={(value) => update("reach", { periodStart: value })} />
              <TextInput id="fs-r-end" type="date" label="Counted to" value={reach.periodEnd} onChange={(value) => update("reach", { periodEnd: value })} />
            </div>
            <TextArea id="fs-r-method" rows={3} label="How did you count, and who is included?" hint="Required if you report any figure above." value={reach.countingMethod} onChange={(value) => update("reach", { countingMethod: value })} />
            <TextInput id="fs-r-active-def" label="What counts as an active user?" hint="Required if you report active users, e.g. “completed at least one request in the period”." value={reach.activeUserDefinition} onChange={(value) => update("reach", { activeUserDefinition: value })} />
          </div>
        )}

        {step === 5 && (
          <div className="space-y-6">
            <ChoiceGroup name="fs-revenue" label="Has the solution generated revenue?" hint="Only money actually received. Grants, investment and projections are recorded separately below." value={revenue.status} options={REVENUE_LABELS} onChange={(value) => update("revenue", { status: value, entries: value === "generated" ? revenue.entries : [] })} />
            {revenue.status === "generated" && (
              <ListEditor
                items={revenue.entries}
                onChange={(entries) => update("revenue", { entries })}
                create={emptyRevenueEntry}
                addLabel="Add revenue received"
                itemLabel="Revenue"
                max={20}
                render={(item, set, index) => (
                  <>
                    <TextInput id={`fs-rev-amount-${index}`} required label="Amount received" placeholder="e.g. 25000.00" maxLength={20} value={item.amount} onChange={(value) => set({ amount: value })} />
                    <TextInput id={`fs-rev-currency-${index}`} required label="Currency" placeholder="INR" maxLength={3} value={item.currency} onChange={(value) => set({ currency: value.toUpperCase() })} />
                    <TextInput id={`fs-rev-start-${index}`} type="date" required label="Period from" value={item.periodStart} onChange={(value) => set({ periodStart: value })} />
                    <TextInput id={`fs-rev-end-${index}`} type="date" required label="Period to" value={item.periodEnd} onChange={(value) => set({ periodEnd: value })} />
                    <TextInput id={`fs-rev-source-${index}`} required label="Source" placeholder="Sales, subscriptions, service contract…" value={item.source} onChange={(value) => set({ source: value })} />
                    <NumberInput id={`fs-rev-customers-${index}`} label="Paying customers" value={item.payingCustomers} onChange={(value) => set({ payingCustomers: value })} />
                    <Wide><TextInput id={`fs-rev-evidence-${index}`} type="url" required label="Evidence link" hint="A redacted invoice, receipt or statement. Remove bank and personal details." value={item.evidenceUrl} onChange={(value) => set({ evidenceUrl: value })} /></Wide>
                  </>
                )}
              />
            )}
            <div className="grid gap-5 sm:grid-cols-2">
              <TextArea id="fs-rev-unpaid" rows={2} label="Invoiced but not yet paid" value={revenue.invoicedUnpaid} onChange={(value) => update("revenue", { invoicedUnpaid: value })} />
              <TextArea id="fs-rev-grants" rows={2} label="Grants or investment received" value={revenue.grantsAndInvestment} onChange={(value) => update("revenue", { grantsAndInvestment: value })} />
              <TextArea id="fs-rev-projections" rows={2} label="Revenue projections" value={revenue.projections} onChange={(value) => update("revenue", { projections: value })} />
              <TextArea id="fs-rev-savings" rows={2} label="Cost savings for the problem owner" hint="Say whether measured or estimated." value={revenue.costSavings} onChange={(value) => update("revenue", { costSavings: value })} />
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-6">
            <ChoiceGroup name="fs-engaged" label="Did you present the solution to anyone outside your team?" value={engagements.status} options={{ presented: "Yes", none: "Not yet" }} onChange={(value) => update("engagements", { status: value, entries: value === "presented" ? engagements.entries : [] })} />
            {engagements.status === "presented" && (
              <ListEditor
                items={engagements.entries}
                onChange={(entries) => update("engagements", { entries })}
                create={emptyEngagement}
                addLabel="Add presentation / meeting"
                itemLabel="Engagement"
                max={40}
                render={(item, set, index) => (
                  <>
                    <TextInput id={`fs-e-org-${index}`} required label="Organisation" value={item.organisation} onChange={(value) => set({ organisation: value })} />
                    <TextInput id={`fs-e-dept-${index}`} label="Department" value={item.department} onChange={(value) => set({ department: value })} />
                    <TextInput id={`fs-e-role-${index}`} label="Stakeholder role" placeholder="e.g. District Magistrate" value={item.stakeholderRole} onChange={(value) => set({ stakeholderRole: value })} />
                    <TextInput id={`fs-e-name-${index}`} label="Stakeholder name" value={item.stakeholderName} onChange={(value) => set({ stakeholderName: value })} />
                    <TextInput id={`fs-e-date-${index}`} type="date" required label="Date" value={item.date} onChange={(value) => set({ date: value })} />
                    <SelectInput id={`fs-e-format-${index}`} required label="Format" value={item.format} options={ENGAGEMENT_FORMAT_LABELS} onChange={(value) => set({ format: value })} />
                    <TextArea id={`fs-e-presented-${index}`} required rows={2} label="What did you present?" value={item.presented} onChange={(value) => set({ presented: value })} />
                    <TextArea id={`fs-e-feedback-${index}`} required rows={2} label="What feedback did you receive?" value={item.feedback} onChange={(value) => set({ feedback: value })} />
                    <TextArea id={`fs-e-changes-${index}`} rows={2} label="What did you change as a result?" value={item.changesMade} onChange={(value) => set({ changesMade: value })} />
                    <SelectInput id={`fs-e-outcome-${index}`} required label="Outcome" value={item.outcome} options={ENGAGEMENT_OUTCOME_LABELS} onChange={(value) => set({ outcome: value })} />
                    <TextInput id={`fs-e-next-${index}`} label="Next action" value={item.nextAction} onChange={(value) => set({ nextAction: value })} />
                    <TextInput id={`fs-e-evidence-${index}`} type="url" required={item.outcome === "pilot_agreed" || item.outcome === "deployed"} label="Evidence link" hint="Required for an agreed pilot or adoption, e.g. a letter or MoU." value={item.evidenceUrl} onChange={(value) => set({ evidenceUrl: value })} />
                  </>
                )}
              />
            )}
          </div>
        )}

        {step === 7 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Wide><TextArea id="fs-s-data" required rows={3} label="What data does your solution collect?" hint="Personal data such as names, phone numbers, Aadhaar, location or photos, and any other data. Write “None” if it collects no data." value={security.dataCollected} onChange={(value) => update("security", { dataCollected: value })} /></Wide>
            <TextArea id="fs-s-storage" required rows={3} label="Where is the data stored, and who can access it?" hint="Hosting provider and region (is it in India?), who has access, and how long data is kept." value={security.dataStorage} onChange={(value) => update("security", { dataStorage: value })} />
            <TextArea id="fs-s-measures" required rows={3} label="What security measures have you taken?" hint="Encryption in transit and at rest, login and access control, backups, security testing." value={security.securityMeasures} onChange={(value) => update("security", { securityMeasures: value })} />
            <Wide><TextArea id="fs-s-third-party" required rows={3} label="Which third-party APIs or services do you use, and what data does each receive?" hint="For example AI models, maps, SMS, cloud or analytics services. Write “None” if you use none." value={security.thirdPartyServices} onChange={(value) => update("security", { thirdPartyServices: value })} /></Wide>
            <Wide><TextArea id="fs-s-ai" required rows={3} label="Which AI models do you use, how accurate are they, and what happens when they're wrong?" hint="Name each model or AI service, what it does in your product, how you measured its accuracy, and how users or staff catch and correct mistakes. Write “None” if you use no AI." value={security.aiUsage} onChange={(value) => update("security", { aiUsage: value })} /></Wide>
            <TextArea id="fs-s-failure" rows={3} label="What happens if one of these services stops working or becomes too expensive?" value={security.thirdPartyFailure} onChange={(value) => update("security", { thirdPartyFailure: value })} />
            <TextArea id="fs-s-consent" rows={3} label="How do users consent to their data being used?" hint="Including how you follow India's data protection law (DPDP Act, 2023)." value={security.consentAndCompliance} onChange={(value) => update("security", { consentAndCompliance: value })} />
          </div>
        )}

        {step === 8 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Wide><TextArea id="fs-u-literacy" required rows={3} label="How can someone who cannot read or write use it?" hint="Voice, icons, audio in local languages, or assisted use through a CSC operator, ASHA worker or volunteer." value={usability.lowLiteracyUse} onChange={(value) => update("usability", { lowLiteracyUse: value })} /></Wide>
            <TextInput id="fs-u-languages" required label="Which languages does it support?" hint="For example Hindi, English, Garhwali, Kumaoni." value={usability.languages} onChange={(value) => update("usability", { languages: value })} />
            <TextArea id="fs-u-devices" rows={2} label="Which devices does it run on?" hint="Feature phones, low-end Android, kiosks or desktops, and the minimum requirement." value={usability.devices} onChange={(value) => update("usability", { devices: value })} />
            <Wide><TextArea id="fs-u-connectivity" required rows={3} label="Does it work with poor or no internet?" hint="Offline mode, SMS or IVR, syncing when back online, and how much data it uses." value={usability.lowConnectivity} onChange={(value) => update("usability", { lowConnectivity: value })} /></Wide>
            <Wide><TextArea id="fs-u-local" required rows={3} label="Can it be run locally, for example on a government or on-premise server, without depending on your team?" hint="What it needs to self-host (hardware, software, internet), how long setup takes, and whether documentation exists." value={usability.localDeployment} onChange={(value) => update("usability", { localDeployment: value })} /></Wide>
            <Wide><TextArea id="fs-u-access" rows={3} label="How have you made it usable for elderly people or people with disabilities?" value={usability.accessibility} onChange={(value) => update("usability", { accessibility: value })} /></Wide>
          </div>
        )}

        {step === 9 && (
          <div className="space-y-6">
            <div className="border-l-2 border-primary bg-primary/10 p-4 text-sm text-foreground">
              <p className="font-semibold">This section is shared with our hiring partners</p>
              <p className="mt-1 text-muted-foreground">Each member's name, role, contribution and resume link, along with your answers below, will be sent to UKIS hiring partners, who will use them to evaluate team members for job opportunities.</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-primary">Who worked on the solution<span className="text-destructive"> *</span></p>
              <p className="mb-4 mt-1 text-xs text-muted-foreground">Mark each registered teammate as active or not, and describe what active members actually did.</p>
              <div className="space-y-4">
                {team.contributions.map((member, index) => {
                  const set = (patch: Partial<typeof member>) => update("team", {
                    contributions: team.contributions.map((current, i) => (i === index ? { ...current, ...patch } : current)),
                  });
                  return (
                    <div key={member.memberId} className="border border-border bg-muted/20 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="font-semibold text-foreground">{member.name}{member.memberId === "lead" && <span className="ml-2 bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">Lead</span>}</p>
                        <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" className="accent-primary" checked={member.active} onChange={(event) => set({ active: event.target.checked })} /> Actively contributed</label>
                      </div>
                      <div className="mt-4 grid gap-4 sm:grid-cols-2">
                        {member.active && <TextInput id={`fs-t-role-${index}`} required label="Role" value={member.role} onChange={(value) => set({ role: value })} />}
                        <TextInput id={`fs-t-resume-${index}`} type="url" label="Resume link" hint="A shareable https:// link, e.g. Google Drive or LinkedIn." value={member.resumeUrl ?? ""} onChange={(value) => set({ resumeUrl: value })} />
                        {member.active && (
                          <Wide><TextArea id={`fs-t-did-${index}`} required rows={3} label="What they did" hint="What this person personally built, researched or led during the programme. Hiring partners read this alongside their resume." value={member.contribution} onChange={(value) => set({ contribution: value })} /></Wide>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Wide><TextArea id="fs-t-fit" required rows={3} label="Why is your team the right one for this problem?" hint="Domain experience, local presence, skills or lived experience that give you an edge." value={team.teamFit} onChange={(value) => update("team", { teamFit: value })} /></Wide>
              <Wide><TextArea id="fs-t-lessons" required rows={3} label="Lessons learned" value={team.lessonsLearned} onChange={(value) => update("team", { lessonsLearned: value })} /></Wide>
            </div>
          </div>
        )}

        {step === 10 && (
          <div className="grid gap-5 sm:grid-cols-2">
            <Wide><TextArea id="fs-p-funding" required rows={3} label="If you got funding or a pilot, what exactly would you do with it, and what milestone would it get you to?" hint="State the amount (₹) or pilot scope you need, how you would spend it, and the result it would get you to." value={plans.fundingPlan} onChange={(value) => update("plans", { fundingPlan: value })} /></Wide>
            <TextArea id="fs-p-30" required rows={3} label="Plan for the next 30 days" value={plans.next30Days} onChange={(value) => update("plans", { next30Days: value })} />
            <TextArea id="fs-p-90" rows={3} label="Plan for the next 90 days" value={plans.next90Days} onChange={(value) => update("plans", { next90Days: value })} />
            <TextArea id="fs-p-risks" rows={3} label="Risks and limitations" value={plans.risks} onChange={(value) => update("plans", { risks: value })} />
            <TextArea id="fs-p-support" rows={3} label="Support you need" value={plans.supportNeeded} onChange={(value) => update("plans", { supportNeeded: value })} />
            <Wide><TextInput id="fs-p-owner" label="Who will maintain the solution?" value={plans.maintenanceOwner} onChange={(value) => update("plans", { maintenanceOwner: value })} /></Wide>
          </div>
        )}

        {step === 11 && (
          <div className="space-y-6">
            <p className="text-sm text-muted-foreground">Check your full report below. You can only submit once. After that, the report is read-only.</p>
            <FinalReportView report={report} />
            <fieldset className="space-y-3 border border-border p-5">
              <legend className="px-1 text-sm font-semibold text-foreground">Declaration<span className="text-destructive"> *</span></legend>
              <label className="flex items-start gap-3 text-sm text-foreground">
                <input type="checkbox" className="mt-1 accent-primary" checked={declaration.accurate} onChange={(event) => update("declaration", { accurate: event.target.checked })} />
                I confirm this report is accurate. Measured and estimated figures are labelled as such, and future plans are not presented as achieved results.
              </label>
              <label className="flex items-start gap-3 text-sm text-foreground">
                <input type="checkbox" className="mt-1 accent-primary" checked={declaration.evidencePermission} onChange={(event) => update("declaration", { evidencePermission: event.target.checked })} />
                I have permission to share the linked evidence with the organisers, and have removed personal details of beneficiaries, private financial details and credentials.
              </label>
            </fieldset>
          </div>
        )}

        {problems && <ProblemList message={problems} />}

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-between">
          <Button type="button" variant="outline" className="rounded-md" disabled={step === 0} onClick={() => void goTo(step - 1)}><ArrowLeft /> Previous</Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" className="rounded-md" onClick={() => void goTo(step + 1)}>Save and continue <ArrowRight /></Button>
          ) : (
            <Button type="button" size="lg" className="h-12 rounded-md" disabled={isSubmitting || isSaving || hasConflict} onClick={() => void handleSubmit()}>
              {isSubmitting ? <Loader2 className="animate-spin" /> : <Send />}
              {isSubmitting ? "Submitting…" : "Submit final report"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function FinalSubmissionIntro() {
  return (
    <div className="flex items-start gap-3">
      <ClipboardCheck className="mt-1 shrink-0 text-primary" size={24} />
      <div>
        <h2 className="font-display text-2xl font-bold text-foreground">Final submission & 90-day report</h2>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
          This programme was about building real solutions. Tell us what you built, how it evolved over 90 days, where it is used on the ground, and the real impact it created — including revenue, people reached and who you presented to. Your progress saves automatically.
        </p>
      </div>
    </div>
  );
}
