import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import {
  CLAIM_BASIS_LABELS,
  DEPLOYMENT_LABELS,
  ENGAGEMENT_FORMAT_LABELS,
  ENGAGEMENT_OUTCOME_LABELS,
  REVENUE_LABELS,
  STAGE_LABELS,
  formatCount,
  formatDate,
  formatMoney,
} from "~/features/hackathon/lib/final-report";
import type { FinalReport } from "~/features/hackathon/types";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border border-border bg-card">
      <h3 className="border-b border-border px-5 py-3 font-display text-base font-bold text-foreground">{title}</h3>
      <div className="space-y-4 p-5">{children}</div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  if (value === "" || value === null || value === undefined) return null;
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-muted-foreground">{label}</p>
      <div className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{value}</div>
    </div>
  );
}

function Link({ href, label = "Open link" }: { href: string; label?: string }) {
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 break-all text-sm font-medium text-primary hover:underline">
      {label} <ExternalLink size={12} />
    </a>
  );
}

function Card({ children }: { children: ReactNode }) {
  return <div className="space-y-3 border-l-2 border-primary/40 bg-muted/30 p-4">{children}</div>;
}

function period(start: string, end: string, ongoing = false) {
  if (!start && !end) return "";
  return `${formatDate(start) || "?"} – ${ongoing ? "ongoing" : formatDate(end) || "?"}`;
}

export function FinalReportView({ report }: { report: FinalReport }) {
  const { solution, journey, implementation, impact, reach, revenue, engagements, team } = report;
  // Reports submitted before the plans step existed stored these answers under `team`.
  const plans = report.plans ?? (team as unknown as FinalReport["plans"]);
  const security: Partial<FinalReport["security"]> = report.security ?? {};
  const usability: Partial<FinalReport["usability"]> = report.usability ?? {};
  const reachRows: Array<[string, number | null]> = [
    ["Direct beneficiaries", reach.directBeneficiaries],
    ["Indirect reach (estimate)", reach.indirectReach],
    ["Unique users", reach.uniqueUsers],
    ["Active users", reach.activeUsers],
    ["Organisations served", reach.organisationsServed],
    ["Usage events", reach.usageEvents],
  ];

  return (
    <div className="space-y-5">
      <Section title="1. Problem and delivered solution">
        <Field label="Stage" value={solution.stage ? STAGE_LABELS[solution.stage] : ""} />
        <Field label="One-line description" value={solution.oneLiner} />
        <Field label="How the problem was solved" value={solution.problemSummary} />
        <Field label="What they understand that others don't" value={solution.uniqueInsight} />
        <Field label="Who experiences it" value={solution.affectedUsers} />
        <Field label="Existed before the programme" value={solution.priorWork} />
        <Field label="Working today" value={solution.workingFeatures} />
        <Field label="Incomplete" value={solution.incompleteFeatures} />
        <div className="flex flex-wrap gap-4">
          <Link href={solution.demoUrl} label="Demo" />
          <Link href={solution.repositoryUrl} label="Repository" />
          <Link href={solution.presentationUrl} label="Presentation" />
        </div>
      </Section>

      <Section title="2. The 90-day journey">
        <Field label="Initial understanding of the problem" value={journey.initialUnderstanding} />
        <Field label="What was initially built" value={journey.initialBuild} />
        <Field label="Initial assumptions" value={journey.initialAssumptions} />
        <Field label="How the problem was researched" value={journey.researchMethods} />
        <Field label="Key findings about the problem space" value={journey.keyFindings} />
        <Field label="Assumptions confirmed or disproved" value={journey.assumptionsChanged} />
        <Field label="Days 1–30" value={journey.days1To30} />
        <Field label="Days 31–60" value={journey.days31To60} />
        <Field label="Days 61–90" value={journey.days61To90} />
        <Field label="Initial versus final product" value={journey.initialVsFinal} />
        <Field label="Remaining gaps" value={journey.remainingGaps} />
        <Link href={journey.fullReportUrl} label="Full report document" />
      </Section>

      <Section title="3. Ground-level implementation">
        <Field label="Status" value={implementation.status ? DEPLOYMENT_LABELS[implementation.status] : ""} />
        <Field label="Summary" value={implementation.summary} />
        {(implementation.status === "field_pilot" || implementation.status === "live") && implementation.deployments.map((deployment, index) => (
          <Card key={index}>
            <p className="text-sm font-semibold text-foreground">{deployment.location} · {deployment.organisation}</p>
            <Field label="Period" value={period(deployment.startDate, deployment.endDate, deployment.ongoing)} />
            <Field label="Target users" value={deployment.targetUsers} />
            <Field label="Use case" value={deployment.useCase} />
            <Field label="Done on site" value={deployment.fieldActivities} />
            <Field label="Operated by" value={deployment.operatedBy} />
          </Card>
        ))}
        <Field label="What worked" value={implementation.whatWorked} />
        <Field label="What failed" value={implementation.whatFailed} />
        <Field label="Barriers to adoption" value={implementation.adoptionBarriers} />
      </Section>

      <Section title="4. Real impact on the problem">
        <Field label="What changed" value={impact.outcomeSummary} />
        <Field label="Who benefited" value={impact.beneficiaryGroups} />
        {impact.metrics.map((metric, index) => (
          <Card key={index}>
            <p className="text-sm font-semibold text-foreground">
              {metric.name}{" "}
              {metric.basis && (
                <span className={`ml-1 px-1.5 py-0.5 text-[10px] font-bold uppercase ${metric.basis === "measured" ? "bg-success/15 text-success" : "bg-amber-500/15 text-amber-700 dark:text-amber-300"}`}>
                  {CLAIM_BASIS_LABELS[metric.basis]}
                </span>
              )}
            </p>
            <p className="text-sm text-foreground">
              {metric.baseline !== null ? `${metric.baseline} → ` : ""}<strong>{metric.result ?? "?"}</strong> {metric.unit}
            </p>
            <Field label="Period" value={period(metric.periodStart, metric.periodEnd)} />
            <Field label="Sample size" value={metric.sampleSize ?? ""} />
            <Field label="Method" value={metric.method} />
            <Link href={metric.evidenceUrl} label="Evidence" />
          </Card>
        ))}
      </Section>

      <Section title="5. People reached and usage">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {reachRows.map(([label, value]) => (
            <div key={label} className="border border-border p-3">
              <p className="text-[11px] font-semibold uppercase text-muted-foreground">{label}</p>
              <p className={`mt-1 font-display text-lg font-bold ${value === null ? "text-muted-foreground" : "text-foreground"}`}>{formatCount(value)}</p>
            </div>
          ))}
        </div>
        <Field label="Basis" value={reach.basis ? CLAIM_BASIS_LABELS[reach.basis] : ""} />
        <Field label="Reporting period" value={period(reach.periodStart, reach.periodEnd)} />
        <Field label="How counted" value={reach.countingMethod} />
        <Field label="Active user definition" value={reach.activeUserDefinition} />
      </Section>

      <Section title="6. Revenue and financial value">
        <Field label="Status" value={revenue.status ? REVENUE_LABELS[revenue.status] : ""} />
        {revenue.status === "generated" && revenue.entries.map((entry, index) => (
          <Card key={index}>
            <p className="text-sm font-semibold text-foreground">{formatMoney(entry.amount, entry.currency)} received · {entry.source}</p>
            <Field label="Period" value={period(entry.periodStart, entry.periodEnd)} />
            <Field label="Paying customers" value={entry.payingCustomers ?? ""} />
            <Link href={entry.evidenceUrl} label="Evidence" />
          </Card>
        ))}
        <Field label="Invoiced but unpaid" value={revenue.invoicedUnpaid} />
        <Field label="Grants and investment (not revenue)" value={revenue.grantsAndInvestment} />
        <Field label="Projections (not achieved)" value={revenue.projections} />
        <Field label="Cost savings" value={revenue.costSavings} />
      </Section>

      <Section title="7. Presentations and stakeholders">
        <Field label="Presented the solution" value={engagements.status === "presented" ? "Yes" : engagements.status === "none" ? "No" : ""} />
        {engagements.status === "presented" && engagements.entries.map((entry, index) => (
          <Card key={index}>
            <p className="text-sm font-semibold text-foreground">
              {entry.organisation}{entry.department ? ` · ${entry.department}` : ""} — {formatDate(entry.date)}
            </p>
            <Field label="Stakeholder" value={[entry.stakeholderName, entry.stakeholderRole].filter(Boolean).join(", ")} />
            <Field label="Format" value={entry.format ? ENGAGEMENT_FORMAT_LABELS[entry.format] : ""} />
            <Field label="Presented" value={entry.presented} />
            <Field label="Feedback" value={entry.feedback} />
            <Field label="Changes made as a result" value={entry.changesMade} />
            <Field label="Outcome" value={entry.outcome ? ENGAGEMENT_OUTCOME_LABELS[entry.outcome] : ""} />
            <Field label="Next action" value={entry.nextAction} />
            <Link href={entry.evidenceUrl} label="Evidence" />
          </Card>
        ))}
      </Section>

      <Section title="8. Security and data protection">
        <Field label="Data collected" value={security.dataCollected} />
        <Field label="Storage and access" value={security.dataStorage} />
        <Field label="Security measures" value={security.securityMeasures} />
        <Field label="Third-party APIs and services" value={security.thirdPartyServices} />
        <Field label="AI models, accuracy and failure handling" value={security.aiUsage} />
        <Field label="If a third-party service fails" value={security.thirdPartyFailure} />
        <Field label="Consent and compliance" value={security.consentAndCompliance} />
      </Section>

      <Section title="9. Usability and fit for Uttarakhand">
        <Field label="Use by people who cannot read" value={usability.lowLiteracyUse} />
        <Field label="Languages" value={usability.languages} />
        <Field label="Devices" value={usability.devices} />
        <Field label="Poor or no internet" value={usability.lowConnectivity} />
        <Field label="Running locally" value={usability.localDeployment} />
        <Field label="Accessibility" value={usability.accessibility} />
      </Section>

      <Section title="10. Team">
        <div className="divide-y divide-border border border-border">
          {team.contributions.map((member) => (
            <div key={member.memberId} className="p-3">
              <p className="text-sm font-semibold text-foreground">
                {member.name}
                {member.role ? <span className="font-normal text-muted-foreground"> · {member.role}</span> : null}
                {!member.active && <span className="ml-2 bg-muted px-1.5 py-0.5 text-[10px] font-bold uppercase text-muted-foreground">Inactive</span>}
              </p>
              {member.resumeUrl && <div className="mt-1"><Link href={member.resumeUrl} label="Resume" /></div>}
              {member.contribution && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{member.contribution}</p>}
            </div>
          ))}
        </div>
        <Field label="Why this team" value={team.teamFit} />
        <Field label="Lessons learned" value={team.lessonsLearned} />
      </Section>

      <Section title="11. Future plans">
        <Field label="What they would do with funding or a pilot" value={plans.fundingPlan} />
        <Field label="Next 30 days" value={plans.next30Days} />
        <Field label="Next 90 days" value={plans.next90Days} />
        <Field label="Risks" value={plans.risks} />
        <Field label="Support needed" value={plans.supportNeeded} />
        <Field label="Maintenance owner" value={plans.maintenanceOwner} />
      </Section>
    </div>
  );
}
