"use client";

import { useState, type ReactNode } from "react";
import "./planning.css";
import {
  formatDurationMs,
  formatLabel,
  formatTimestamp,
  isRecord,
  safeText,
  shortTraceId,
  type UnknownRecord,
} from "./formatters";
import {
  getAgentCards,
  getEvents,
  getExecutionOverview,
  getExecutiveSummaryData,
  getKnowledgeDocs,
  getOptimizationComparison,
  getRecommendations,
  getRiskAndValidationData,
  getRunResult,
} from "./selectors";
import {
  AGENT_KEYS,
  type AgentCardData,
  type AgentEvent,
  type ExecutionStatus,
  type RecommendationItem,
  type RiskItem,
  type ValidationItem,
} from "./types";

function StatusBadge({ status, label }: { status: ExecutionStatus | "PASS" | "WARN" | "FAIL" | "INFO"; label?: string }) {
  const toneClass =
    status === "COMPLETED" || status === "PASS"
      ? "pm-badge-completed"
      : status === "PARTIAL" || status === "WARN"
        ? "pm-badge-partial"
        : status === "FAILED" || status === "FAIL"
          ? "pm-badge-failed"
          : status === "INFO"
            ? "pm-badge-info"
            : "pm-badge-neutral";

  const text =
    label ??
    (status === "NOT_EXECUTED"
      ? "Not executed"
      : status === "PASS"
        ? "Passed"
        : status === "WARN"
          ? "Attention"
          : status === "FAIL"
            ? "Failed"
            : formatLabel(status));

  return (
    <span className={`pm-badge ${toneClass}`}>
      <span className="pm-badge-dot" aria-hidden="true" />
      {text}
    </span>
  );
}

function PlanningOverview({ run }: { run: UnknownRecord }) {
  const overview = getExecutionOverview(run);
  const hasAgentCounts =
    overview.agentsCompleted !== null ||
    overview.agentsPartial !== null ||
    overview.agentsFailed !== null;
  const hasToolCounts = overview.toolsCompleted !== null || overview.toolsFailed !== null;

  return (
    <section className="pm-card" aria-labelledby="pm-overview-heading">
      <div className="pm-card-head">
        <div>
          <h2 id="pm-overview-heading">Planning execution overview</h2>
          <p className="pm-card-subtitle">
            {overview.createdAt ? `Recorded ${formatTimestamp(overview.createdAt)}` : "Run summary"}
            {overview.runId ? ` · Run ${shortTraceId(overview.runId)}` : ""}
          </p>
        </div>
        <StatusBadge status={overview.status} />
      </div>

      <div className="pm-meta-pills">
        <span className="pm-meta-pill">
          <span>Workflow</span> <strong>{formatLabel(overview.workflow)}</strong>
        </span>
        <span className="pm-meta-pill">
          <span>Mode</span> <strong>{formatLabel(overview.mode)}</strong>
        </span>
        {overview.selectionMode && (
          <span className="pm-meta-pill">
            <span>Routing</span> <strong>{formatLabel(overview.selectionMode)}</strong>
          </span>
        )}
        {overview.retrievalMode && (
          <span className="pm-meta-pill">
            <span>Knowledge</span>{" "}
            <strong>
              {formatLabel(overview.retrievalMode)}
              {overview.evidenceCount !== null ? ` (${overview.evidenceCount})` : ""}
            </strong>
          </span>
        )}
        <span className="pm-meta-pill">
          <span>External actions</span>{" "}
          <strong>
            {overview.externalCommitments === true
              ? "Active"
              : overview.externalCommitments === false
                ? "None executed"
                : "—"}
          </strong>
        </span>
      </div>

      <div className="pm-kpi-grid">
        {hasAgentCounts && (
          <>
            <div className="pm-kpi pm-kpi-good">
              <div className="pm-kpi-label">Agents completed</div>
              <div className="pm-kpi-value">{overview.agentsCompleted ?? "—"}</div>
            </div>
            <div className={`pm-kpi ${(overview.agentsPartial ?? 0) > 0 ? "pm-kpi-warn" : ""}`}>
              <div className="pm-kpi-label">Agents partial</div>
              <div className="pm-kpi-value">{overview.agentsPartial ?? "—"}</div>
            </div>
            <div className={`pm-kpi ${(overview.agentsFailed ?? 0) > 0 ? "pm-kpi-bad" : ""}`}>
              <div className="pm-kpi-label">Agents failed</div>
              <div className="pm-kpi-value">{overview.agentsFailed ?? "—"}</div>
            </div>
          </>
        )}
        {hasToolCounts && (
          <>
            <div className="pm-kpi">
              <div className="pm-kpi-label">Tools completed</div>
              <div className="pm-kpi-value">{overview.toolsCompleted ?? "—"}</div>
            </div>
            <div className={`pm-kpi ${(overview.toolsFailed ?? 0) > 0 ? "pm-kpi-bad" : ""}`}>
              <div className="pm-kpi-label">Tools failed</div>
              <div className="pm-kpi-value">{overview.toolsFailed ?? "—"}</div>
            </div>
          </>
        )}
        {overview.durationMs !== null && (
          <div className="pm-kpi">
            <div className="pm-kpi-label">Tool duration</div>
            <div className="pm-kpi-value">{formatDurationMs(overview.durationMs)}</div>
          </div>
        )}
        {overview.traceCount > 0 && (
          <div className="pm-kpi">
            <div className="pm-kpi-label">Trace records</div>
            <div className="pm-kpi-value">{overview.traceCount}</div>
          </div>
        )}
      </div>
    </section>
  );
}

function ExecutiveSummaryCard({
  run,
  selectedOrder,
  approvalAction,
}: {
  run: UnknownRecord;
  selectedOrder?: UnknownRecord | null;
  approvalAction?: ReactNode;
}) {
  const exec = getExecutiveSummaryData(run, selectedOrder);
  const result = getRunResult(run);
  const localized = isRecord(result.localized_summary) ? result.localized_summary : null;
  const showLocalized =
    localized &&
    typeof localized.text === "string" &&
    localized.text.trim().length > 0 &&
    typeof localized.language === "string" &&
    localized.language !== "en";

  return (
    <section className="pm-card pm-executive" aria-labelledby="pm-exec-heading">
      <div className="pm-card-head">
        <div>
          <h2 id="pm-exec-heading">Executive summary</h2>
          <p className="pm-card-subtitle">Business overview compiled from recorded tool evidence</p>
        </div>
        {exec.approvalRequired && (
          <StatusBadge status="WARN" label="Approval required" />
        )}
      </div>

      <div className="pm-exec-split">
        <div>
          {exec.narrative && <p className="pm-narrative">{exec.narrative}</p>}

          <div className="pm-summary-grid">
            <div className="pm-summary-block">
              <h4>Business problem</h4>
              <p>{exec.businessProblem}</p>
            </div>

            <div className="pm-summary-block">
              <h4>Current inventory situation</h4>
              <p>{exec.inventorySituation ?? "Inventory tools were not executed in this workflow."}</p>
            </div>

            <div className="pm-summary-block">
              <h4>Demand &amp; stock shortage</h4>
              <p>{exec.demandAndShortage ?? "Demand and shortage metrics were not produced in this workflow."}</p>
            </div>

            <div className="pm-summary-block">
              <h4>Main planning outcome</h4>
              <p>{exec.mainOutcome ?? "No optimization candidate was calculated in this workflow."}</p>
            </div>

            {exec.constraints.length > 0 && (
              <div className="pm-summary-block pm-field-full">
                <h4>Important constraints</h4>
                <ul>
                  {exec.constraints.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div>
          <div className="pm-approval-banner" role="note">
            <div>
              <strong>Approval requirement</strong>
              <span>{exec.approvalRequirement}</span>
            </div>
            {approvalAction && <div>{approvalAction}</div>}
          </div>

          {showLocalized && localized && (
            <div className="pm-localized-box" lang={String(localized.language)}>
              <strong>Localized summary ({String(localized.language).toUpperCase()})</strong>
              <p style={{ margin: "4px 0 0" }}>{safeText(localized.text)}</p>
              {Boolean(localized.fallback) && (
                <p className="pm-card-subtitle">
                  Requested language is not yet translated; English summary shown.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function AgentCard({
  agent,
  expanded,
  onToggle,
}: {
  agent: AgentCardData;
  expanded: boolean;
  onToggle: () => void;
}) {
  const toolCount = agent.events.length;
  const reasoningBadge =
    agent.reasoningMode === "llm_evidence_grounded"
      ? "AI-grounded"
      : agent.isFallbackReasoning
        ? "Deterministic summary"
        : null;

  const agentIdx = AGENT_KEYS.indexOf(agent.key);
  const agentCode = `AG-${String(agentIdx >= 0 ? agentIdx + 1 : 0).padStart(2, "0")}`;

  return (
    <article className="pm-agent-card">
      <button
        type="button"
        className="pm-agent-trigger"
        aria-expanded={expanded}
        onClick={onToggle}
      >
        <div className="pm-agent-title-group">
          <div className="pm-agent-title-row">
            <span className="pm-agent-code">{agentCode}</span>
            <span className="pm-agent-name">{agent.displayName}</span>
            <StatusBadge status={agent.status} />
            {reasoningBadge && (
              <span className="pm-badge pm-badge-neutral">{reasoningBadge}</span>
            )}
          </div>
          <span className="pm-agent-summary-line">
            {agent.summary ?? "Evidence checks recorded; expand to inspect tools and details."}
          </span>
        </div>
        <div className="pm-agent-meta-right">
          <span>
            {agent.toolsCompleted.length}/{toolCount} tools
          </span>
          {agent.durationMs !== null && <span>{formatDurationMs(agent.durationMs)}</span>}
          <span className="pm-chevron" aria-hidden="true">
            {expanded ? "▲" : "▼"}
          </span>
        </div>
      </button>

      {expanded && (
        <div className="pm-agent-body">
          {agent.errors.length > 0 && (
            <div className="pm-error-box" role="alert">
              <strong>Execution errors / warnings:</strong>{" "}
              {agent.errors.join(" · ")}
            </div>
          )}

          {agent.metrics.length > 0 && (
            <div className="pm-agent-metrics">
              {agent.metrics.map((m) => (
                <div
                  key={m.label}
                  className={`pm-agent-metric ${
                    m.tone === "warn"
                      ? "pm-tone-warn"
                      : m.tone === "bad"
                        ? "pm-tone-bad"
                        : m.tone === "good"
                          ? "pm-tone-good"
                          : ""
                  }`}
                >
                  <small>{m.label}</small>
                  <strong>{m.value}</strong>
                </div>
              ))}
            </div>
          )}

          <div className="pm-agent-cols">
            <div className="pm-agent-section">
              <h4>Findings</h4>
              {agent.findings.length > 0 ? (
                <ul>
                  {agent.findings.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              ) : (
                <p className="pm-empty-note">
                  {agent.isFallbackReasoning
                    ? "No LLM narrative findings generated. Key numerical findings are shown above."
                    : "No findings reported."}
                </p>
              )}
            </div>

            <div className="pm-agent-section">
              <h4>Recommendations</h4>
              {agent.recommendations.length > 0 ? (
                <ul>
                  {agent.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              ) : (
                <p className="pm-empty-note">No agent-specific recommendations returned.</p>
              )}
            </div>
          </div>

          {agent.risks.length > 0 && (
            <div className="pm-agent-section">
              <h4>Agent-noted risks</h4>
              <ul>
                {agent.risks.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="pm-agent-section">
            <h4>Tools executed</h4>
            {agent.events.length > 0 ? (
              <div className="pm-tool-pills">
                {agent.events.map((e) => {
                  const failed = e.status !== "COMPLETED";
                  return (
                    <span
                      key={e.trace_id || e.tool}
                      className={`pm-tool-pill ${failed ? "pm-tool-failed" : ""}`}
                    >
                      <span>{formatLabel(e.tool)}</span>
                      <small>
                        {failed
                          ? e.error_type ?? "Failed"
                          : e.duration_ms !== undefined
                            ? formatDurationMs(e.duration_ms)
                            : "Completed"}
                      </small>
                    </span>
                  );
                })}
              </div>
            ) : (
              <p className="pm-empty-note">No tools executed for this agent.</p>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

function AgentExecutionDashboard({ run }: { run: UnknownRecord }) {
  const agents = getAgentCards(run);
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    agents.forEach((a) => {
      if (a.status === "FAILED" || a.status === "PARTIAL") initial[a.key] = true;
    });
    return initial;
  });

  if (agents.length === 0) return null;

  const toggle = (key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };
  const expandAll = () => {
    const next: Record<string, boolean> = {};
    agents.forEach((a) => {
      next[a.key] = true;
    });
    setExpandedKeys(next);
  };
  const collapseAll = () => setExpandedKeys({});

  return (
    <section className="pm-card" aria-labelledby="pm-agents-heading">
      <div className="pm-card-head">
        <div>
          <h2 id="pm-agents-heading">Agent-wise execution dashboard</h2>
          <p className="pm-card-subtitle">
            {agents.length} specialist agent{agents.length === 1 ? "" : "s"} included in this workflow
          </p>
        </div>
        <div className="actions">
          <button type="button" className="pm-btn-ghost" onClick={expandAll}>
            Expand all
          </button>
          <button type="button" className="pm-btn-ghost" onClick={collapseAll}>
            Collapse all
          </button>
        </div>
      </div>

      <div className="pm-agent-list">
        {agents.map((agent) => (
          <AgentCard
            key={agent.key}
            agent={agent}
            expanded={Boolean(expandedKeys[agent.key])}
            onToggle={() => toggle(agent.key)}
          />
        ))}
      </div>
    </section>
  );
}

function RecommendationCard({
  item,
  approvalAction,
}: {
  item: RecommendationItem;
  approvalAction?: ReactNode;
}) {
  return (
    <div
      className={`pm-rec-item ${
        item.category === "approval"
          ? "pm-rec-approval"
          : item.category === "executed"
            ? "pm-rec-executed"
            : ""
      }`}
    >
      <div className="pm-rec-top">
        <strong>{item.title}</strong>
        <div className="actions">
          {item.priority && (
            <StatusBadge
              status={
                item.priority === "High"
                  ? "WARN"
                  : item.priority === "Medium"
                    ? "INFO"
                    : "COMPLETED"
              }
              label={`${item.priority} priority`}
            />
          )}
          {item.approvalRequired && (
            <StatusBadge status="WARN" label="Approval required" />
          )}
        </div>
      </div>
      <p>{item.explanation}</p>
      {(item.evidenceTool || item.evidenceTraceId) && (
        <div className="pm-rec-meta">
          Supporting evidence:{" "}
          {item.evidenceTool ? formatLabel(item.evidenceTool) : "Workflow output"}
          {item.evidenceTraceId ? ` · Trace ${shortTraceId(item.evidenceTraceId)}` : ""}
        </div>
      )}
      {item.id === "recovery-approval-gate" && approvalAction && (
        <div style={{ marginTop: 6 }}>{approvalAction}</div>
      )}
    </div>
  );
}

function RecommendationsSection({
  run,
  approvalAction,
}: {
  run: UnknownRecord;
  approvalAction?: ReactNode;
}) {
  const items = getRecommendations(run);
  const recommended = items.filter((i) => i.category === "recommended");
  const approval = items.filter((i) => i.category === "approval");
  const executed = items.filter((i) => i.category === "executed");

  return (
    <section className="pm-card" aria-labelledby="pm-recs-heading">
      <div className="pm-card-head">
        <div>
          <h2 id="pm-recs-heading">Business recommendations</h2>
          <p className="pm-card-subtitle">
            Actionable guidance grounded in recorded evidence — no external action executes automatically
          </p>
        </div>
      </div>

      <div className="pm-rec-groups">
        <div className="pm-rec-group">
          <h3>Recommended actions</h3>
          {recommended.length > 0 ? (
            <div className="pm-rec-list">
              {recommended.map((item) => (
                <RecommendationCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <p className="pm-empty-note">No additional advisory actions were returned for this run.</p>
          )}
        </div>

        <div className="pm-rec-group">
          <h3>Actions requiring approval</h3>
          {approval.length > 0 ? (
            <div className="pm-rec-list">
              {approval.map((item) => (
                <RecommendationCard
                  key={item.id}
                  item={item}
                  approvalAction={approvalAction}
                />
              ))}
            </div>
          ) : (
            <p className="pm-empty-note">
              No approval-pending action generated by this workflow.
            </p>
          )}
        </div>

        <div className="pm-rec-group">
          <h3>Actions already executed</h3>
          {executed.length > 0 ? (
            <div className="pm-rec-list">
              {executed.map((item) => (
                <RecommendationCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <p className="pm-empty-note">
              None — no purchases, payments, or carrier bookings were executed by this analysis.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

function RiskValidationSection({ run }: { run: UnknownRecord }) {
  const { risks, validations } = getRiskAndValidationData(run);

  const renderRisk = (risk: RiskItem, idx: number) => (
    <div className="pm-risk-item" key={`${risk.domain}-${idx}`}>
      <div className="pm-risk-head">
        <strong>{risk.title}</strong>
        <StatusBadge
          status={
            risk.severity === "critical"
              ? "FAIL"
              : risk.severity === "warning"
                ? "WARN"
                : "INFO"
          }
          label={risk.domain}
        />
      </div>
      <p>{risk.detail}</p>
      {risk.sourceTool && (
        <span className="pm-rec-meta">Source: {formatLabel(risk.sourceTool)}</span>
      )}
    </div>
  );

  const renderValidation = (val: ValidationItem, idx: number) => (
    <div className="pm-val-item" key={`${val.label}-${idx}`}>
      <div className="pm-risk-head">
        <strong>{val.label}</strong>
        <StatusBadge status={val.status} />
      </div>
      <p>{val.detail}</p>
      {val.sourceTool && (
        <span className="pm-rec-meta">Source: {formatLabel(val.sourceTool)}</span>
      )}
    </div>
  );

  return (
    <section className="pm-card" aria-labelledby="pm-risk-heading">
      <div className="pm-card-head">
        <div>
          <h2 id="pm-risk-heading">Risks &amp; validation checks</h2>
          <p className="pm-card-subtitle">
            Inventory, supplier, and logistics risks alongside budget, policy, and constraint validation
          </p>
        </div>
      </div>

      <div className="pm-two-col">
        <div>
          <h3 className="pm-subhead">
            Identified risks
          </h3>
          {risks.length > 0 ? (
            <div className="pm-item-stack">{risks.map(renderRisk)}</div>
          ) : (
            <p className="pm-empty-note">No operational risks flagged by the executed tools.</p>
          )}
        </div>

        <div>
          <h3 className="pm-subhead">
            Validation &amp; governance
          </h3>
          {validations.length > 0 ? (
            <div className="pm-item-stack">{validations.map(renderValidation)}</div>
          ) : (
            <p className="pm-empty-note">No validation tools executed in this workflow.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function OptimizationComparisonTable({ run }: { run: UnknownRecord }) {
  const data = getOptimizationComparison(run);

  if (data.rows.length === 0 && !data.integratedStatus) return null;

  return (
    <section className="pm-card" aria-labelledby="pm-opt-heading">
      <div className="pm-card-head">
        <div>
          <h2 id="pm-opt-heading">Optimization comparison</h2>
          <p className="pm-card-subtitle">
            Side-by-side comparison of optimization scopes returned by this analysis
          </p>
        </div>
      </div>

      {data.hasProcurementOnly && data.hasIntegrated && (
        <div className="pm-scope-callout" role="note">
          <strong>Different optimization scopes — not contradictory:</strong>{" "}
          <em>Procurement-only optimization</em> selects the lowest-cost supplier offers assuming zero incremental
          stock cost and excludes onward carrier charges. <em>Integrated supply-chain optimization</em> solves
          procurement and onward transport together against total budget, carrier capacity, minimum order lots,
          and end-to-end arrival deadline.
        </div>
      )}

      {data.rows.length > 0 ? (
        <div className="pm-table-wrap">
          <table className="pm-table">
            <thead>
              <tr>
                <th>Scope</th>
                <th>Supplier(s)</th>
                <th>Carrier</th>
                <th className="pm-num">Quantity</th>
                <th className="pm-num">Procurement cost</th>
                <th className="pm-num">Transport cost</th>
                <th className="pm-num">Total cost</th>
                <th className="pm-num">Lead time / arrival</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((row) => (
                <tr key={row.id}>
                  <td>
                    <strong>{row.scope}</strong>
                    {row.notes && (
                      <div className="pm-card-subtitle">
                        {row.notes}
                      </div>
                    )}
                  </td>
                  <td>{row.supplierSummary}</td>
                  <td>{row.carrier ?? "—"}</td>
                  <td className="pm-num">{row.quantity}</td>
                  <td className="pm-num">{row.procurementCost}</td>
                  <td className="pm-num">{row.transportCost}</td>
                  <td className="pm-num">
                    <strong>{row.totalCost}</strong>
                  </td>
                  <td className="pm-num">{row.leadTime}</td>
                  <td>
                    <StatusBadge
                      status={
                        row.verifiedFeasible === true
                          ? "COMPLETED"
                          : row.verifiedFeasible === false
                            ? "FAIL"
                            : "INFO"
                      }
                      label={row.solverStatus}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="pm-empty-note">
          Integrated optimization status: {formatLabel(data.integratedStatus)}
          {data.integratedReason ? ` — ${data.integratedReason}` : ""}
        </p>
      )}

      {data.integratedStatus && !data.hasIntegrated && data.rows.length > 0 && (
        <p className="pm-card-subtitle" style={{ marginTop: 10 }}>
          Integrated supply-chain optimization: <strong>{formatLabel(data.integratedStatus)}</strong>
          {data.integratedReason ? ` — ${data.integratedReason}` : ""}
        </p>
      )}

      {data.assumptions.length > 0 && (
        <div className="pm-assumptions">
          <strong>Model assumptions:</strong>
          <ul>
            {data.assumptions.map((a, i) => (
              <li key={i}>{a}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function KnowledgeEvidenceSection({ run }: { run: UnknownRecord }) {
  const docs = getKnowledgeDocs(run);
  if (docs.length === 0) return null;

  return (
    <section className="pm-card" aria-labelledby="pm-docs-heading">
      <div className="pm-card-head">
        <div>
          <h2 id="pm-docs-heading">Retrieved knowledge evidence</h2>
          <p className="pm-card-subtitle">
            {docs.length} organization document excerpt{docs.length === 1 ? "" : "s"} retrieved as untrusted reference context
          </p>
        </div>
      </div>
      <div className="pm-doc-list">
        {docs.map((doc, idx) => (
          <article className="pm-doc-item" key={String(doc.id ?? idx)}>
            <h4>
              {safeText(doc.title, "Document")} · excerpt {(Number(doc.sequence ?? 0) || 0) + 1}
            </h4>
            <p>{safeText(doc.content)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

function TechnicalEvidenceSection({ run }: { run: UnknownRecord }) {
  const events = getEvents(run);
  const result = getRunResult(run);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "COMPLETED" | "FAILED">("ALL");
  const [showRawJson, setShowRawJson] = useState(false);
  const [copied, setCopied] = useState(false);

  const filteredEvents = events.filter((e) => {
    if (statusFilter === "ALL") return true;
    if (statusFilter === "COMPLETED") return e.status === "COMPLETED";
    return e.status !== "COMPLETED";
  });

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(run, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="pm-card pm-tech-details">
      <details>
        <summary className="pm-tech-summary">
          <span>Technical execution details</span>
          <span className="pm-tech-summary-meta">
            {events.length} tool event{events.length === 1 ? "" : "s"} · Raw JSON viewer
          </span>
        </summary>
        <div className="pm-tech-content">
          <div className="pm-tech-controls">
            <div className="actions">
              {(["ALL", "COMPLETED", "FAILED"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  className="pm-btn-ghost"
                  style={
                    statusFilter === f
                      ? {
                          background: "var(--ie-cobalt-soft, #e8edfc)",
                          borderColor: "var(--ie-cobalt, #3157d5)",
                          color: "var(--ie-cobalt-hover, #2341a8)",
                        }
                      : undefined
                  }
                  onClick={() => setStatusFilter(f)}
                >
                  {f === "ALL" ? `All (${events.length})` : formatLabel(f)}
                </button>
              ))}
            </div>
            <div className="actions">
              <button
                type="button"
                className="pm-btn-ghost"
                onClick={() => setShowRawJson((v) => !v)}
              >
                {showRawJson ? "Hide full JSON" : "Show full JSON"}
              </button>
              <button type="button" className="pm-btn-ghost" onClick={handleCopyJson}>
                {copied ? "Copied!" : "Copy JSON"}
              </button>
            </div>
          </div>

          {Array.isArray(result.delegation_decisions) && result.delegation_decisions.length > 0 && (
            <div>
              <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>Delegation decisions</h4>
              <div className="pm-table-wrap">
                <table className="pm-table">
                  <thead>
                    <tr>
                      <th>Tool</th>
                      <th>Reason</th>
                      <th>Source trace</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.delegation_decisions.filter(isRecord).map((d, i) => (
                      <tr key={i}>
                        <td>{formatLabel(d.tool)}</td>
                        <td>{safeText(d.reason)}</td>
                        <td className="pm-mono">{shortTraceId(d.source_trace_id)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {filteredEvents.length > 0 ? (
            <div className="pm-table-wrap">
              <table className="pm-table">
                <thead>
                  <tr>
                    <th>Agent</th>
                    <th>Tool</th>
                    <th>Status</th>
                    <th className="pm-num">Duration</th>
                    <th>Trace ID</th>
                    <th>Error</th>
                    <th>Input / Output</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((e: AgentEvent, idx) => (
                    <tr key={e.trace_id || `${e.tool}-${idx}`}>
                      <td>{formatLabel(e.agent)}</td>
                      <td className="pm-mono">{e.tool}</td>
                      <td>
                        <StatusBadge
                          status={e.status === "COMPLETED" ? "COMPLETED" : "FAILED"}
                        />
                      </td>
                      <td className="pm-num">{formatDurationMs(e.duration_ms)}</td>
                      <td className="pm-mono" title={e.trace_id}>
                        {shortTraceId(e.trace_id)}
                      </td>
                      <td>{e.error_type ?? "—"}</td>
                      <td>
                        <details>
                          <summary className="pm-inspect-summary">
                            Inspect
                          </summary>
                          <pre className="pm-json-pre">
                            {JSON.stringify(
                              {
                                ...(e.arguments ? { arguments: e.arguments } : {}),
                                result: e.result ?? {},
                              },
                              null,
                              2,
                            )}
                          </pre>
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="pm-empty-note">No tool execution events match the selected filter.</p>
          )}

          {showRawJson && (
            <div>
              <h4 style={{ margin: "0 0 6px", fontSize: 13 }}>Complete API response JSON</h4>
              <pre className="pm-json-pre">{JSON.stringify(run, null, 2)}</pre>
            </div>
          )}
        </div>
      </details>
    </section>
  );
}

export function PlanningAssistantDashboard({
  run,
  selectedOrder,
  approvalAction,
}: {
  run: UnknownRecord;
  selectedOrder?: UnknownRecord | null;
  approvalAction?: ReactNode;
}) {
  return (
    <div className="pm-dashboard">
      <PlanningOverview run={run} />
      <ExecutiveSummaryCard
        run={run}
        selectedOrder={selectedOrder}
        approvalAction={approvalAction}
      />
      <AgentExecutionDashboard run={run} />
      <OptimizationComparisonTable run={run} />
      <RecommendationsSection run={run} />
      <RiskValidationSection run={run} />
      <KnowledgeEvidenceSection run={run} />
      <TechnicalEvidenceSection run={run} />
    </div>
  );
}
