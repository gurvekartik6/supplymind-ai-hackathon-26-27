import {
  formatDays,
  formatInrFromPaise,
  formatLabel,
  formatNumber,
  formatPaiseInText,
  formatPercent,
  formatQuantity,
  isRecord,
  safeNumber,
  safeText,
  type UnknownRecord,
} from "./formatters";
import {
  AGENT_DISPLAY_NAMES,
  AGENT_KEYS,
  type AgentCardData,
  type AgentEvent,
  type AgentKey,
  type AgentOutput,
  type ExecutionOverviewData,
  type ExecutionStatus,
  type ExecutiveSummaryData,
  type FinalReport,
  type KeyMetric,
  type KnowledgeDoc,
  type OptimizationComparisonData,
  type OptimizationRow,
  type RecommendationItem,
  type RiskItem,
  type ValidationItem,
} from "./types";

const GENERIC_FALLBACK_SUMMARIES = [
  "specialist analysis completed.",
  "completed its available evidence checks.",
  "review each agent's evidence before deciding.",
  "review the evidence before deciding.",
];

export function isGenericFallbackText(value: unknown): boolean {
  if (typeof value !== "string" || !value.trim()) return true;
  const lower = value.trim().toLowerCase();
  return GENERIC_FALLBACK_SUMMARIES.some((snippet) => lower.includes(snippet));
}

function normalizeStatus(raw: unknown): ExecutionStatus {
  const upper = safeText(raw, "").toUpperCase();
  if (upper === "COMPLETED") return "COMPLETED";
  if (upper === "PARTIAL") return "PARTIAL";
  if (upper === "FAILED") return "FAILED";
  if (upper === "NOT_EXECUTED") return "NOT_EXECUTED";
  return "UNKNOWN";
}

function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((x): x is string => typeof x === "string" && x.trim().length > 0);
}

export function getRunResult(run: UnknownRecord): UnknownRecord {
  return isRecord(run.result) ? run.result : {};
}

export function getEvents(run: UnknownRecord): AgentEvent[] {
  const result = getRunResult(run);
  if (!Array.isArray(result.events)) return [];
  return result.events.filter(isRecord).map((e) => ({
    trace_id: safeText(e.trace_id, ""),
    agent: safeText(e.agent, "unknown"),
    tool: safeText(e.tool, "unknown"),
    duration_ms: safeNumber(e.duration_ms) ?? undefined,
    status: typeof e.status === "string" ? e.status.toUpperCase() : "COMPLETED",
    error_type: typeof e.error_type === "string" ? e.error_type : undefined,
    arguments: isRecord(e.arguments) ? e.arguments : undefined,
    result: isRecord(e.result) ? e.result : undefined,
  }));
}

export function getCompletedEvent(events: AgentEvent[], toolName: string): AgentEvent | null {
  const matches = events.filter((e) => e.tool === toolName && e.status === "COMPLETED" && isRecord(e.result));
  return matches.length ? matches[matches.length - 1] : null;
}

export function getAnyEvent(events: AgentEvent[], toolName: string): AgentEvent | null {
  const completed = getCompletedEvent(events, toolName);
  if (completed) return completed;
  const anyMatch = events.filter((e) => e.tool === toolName);
  return anyMatch.length ? anyMatch[anyMatch.length - 1] : null;
}

export function getFinalReport(run: UnknownRecord): FinalReport {
  const result = getRunResult(run);
  return isRecord(result.final_report) ? (result.final_report as FinalReport) : {};
}

export function getKnowledgeDocs(run: UnknownRecord): KnowledgeDoc[] {
  const result = getRunResult(run);
  if (!Array.isArray(result.knowledge_evidence)) return [];
  return result.knowledge_evidence.filter(isRecord) as KnowledgeDoc[];
}

export function getExecutionOverview(run: UnknownRecord): ExecutionOverviewData {
  const result = getRunResult(run);
  const events = getEvents(run);
  const summary = isRecord(result.summary) ? result.summary : {};
  const finalReport = getFinalReport(run);
  const agentOutputs = isRecord(result.agent_outputs) ? result.agent_outputs : null;

  const status = normalizeStatus(result.execution_status ?? run.status ?? summary.status);

  let agentsCompleted: number | null = safeNumber(summary.agents_completed);
  let agentsPartial: number | null = safeNumber(summary.agents_partial);
  let agentsFailed: number | null = safeNumber(summary.agents_failed);

  if (agentOutputs && (agentsCompleted === null || agentsPartial === null || agentsFailed === null)) {
    const outputs = Object.values(agentOutputs).filter(isRecord);
    if (agentsCompleted === null) {
      agentsCompleted = outputs.filter((o) => normalizeStatus(o.status) === "COMPLETED").length;
    }
    if (agentsPartial === null) {
      agentsPartial = outputs.filter((o) => normalizeStatus(o.status) === "PARTIAL").length;
    }
    if (agentsFailed === null) {
      agentsFailed = outputs.filter((o) => normalizeStatus(o.status) === "FAILED").length;
    }
  }

  let toolsCompleted: number | null = safeNumber(summary.tools_completed);
  let toolsFailed: number | null = safeNumber(summary.tools_failed);
  if (events.length > 0 || result.events !== undefined) {
    if (toolsCompleted === null) toolsCompleted = events.filter((e) => e.status === "COMPLETED").length;
    if (toolsFailed === null) toolsFailed = events.filter((e) => e.status !== "COMPLETED").length;
  }

  const durations = events
    .map((e) => safeNumber(e.duration_ms))
    .filter((n): n is number => n !== null && n >= 0);
  const durationMs = durations.length > 0 ? durations.reduce((acc, v) => acc + v, 0) : null;

  const traceIds = Array.isArray(result.trace_ids)
    ? result.trace_ids.filter((x) => typeof x === "string" && x)
    : events.map((e) => e.trace_id).filter(Boolean);

  return {
    status,
    workflow: safeText(result.workflow ?? summary.workflow, "—"),
    mode: safeText(result.mode, "—"),
    selectionMode:
      typeof result.selection_mode === "string"
        ? result.selection_mode
        : typeof result.request_interpretation === "string"
          ? result.request_interpretation
          : null,
    agentsCompleted,
    agentsPartial,
    agentsFailed,
    toolsCompleted,
    toolsFailed,
    durationMs,
    externalCommitments:
      typeof result.external_commitments === "boolean" ? result.external_commitments : null,
    externalCommitmentStatus:
      typeof result.external_commitment_status === "string"
        ? result.external_commitment_status
        : null,
    approvalRequired: finalReport.approval_required !== false,
    traceCount: traceIds.length,
    createdAt: safeNumber(run.created_at),
    runId: typeof run.id === "string" ? run.id : null,
    orderId: typeof run.order_id === "string" ? run.order_id : null,
    retrievalMode: typeof result.retrieval_mode === "string" ? result.retrieval_mode : null,
    evidenceCount:
      safeNumber(summary.evidence_count) ??
      (Array.isArray(result.knowledge_evidence) ? result.knowledge_evidence.length : null),
    planId: typeof result.plan_id === "string" ? result.plan_id : null,
    approvalStatus: typeof result.approval_status === "string" ? result.approval_status : null,
    executionPhase: typeof result.execution_phase === "string" ? result.execution_phase : null,
  };
}

function summarizePurchases(purchases: unknown): string {
  if (!Array.isArray(purchases) || purchases.length === 0) return "No external purchase required";
  const parts = purchases.filter(isRecord).map((p) => {
    const supplier = safeText(p.supplier, "Supplier");
    const qty = safeNumber(p.quantity);
    return qty !== null ? `${supplier} (${formatQuantity(qty)})` : supplier;
  });
  return parts.join(", ");
}

function sumPurchaseQuantity(purchases: unknown): number | null {
  if (!Array.isArray(purchases)) return null;
  if (purchases.length === 0) return 0;
  let total = 0;
  let found = false;
  for (const p of purchases) {
    if (!isRecord(p)) continue;
    const q = safeNumber(p.quantity);
    if (q !== null) {
      total += q;
      found = true;
    }
  }
  return found ? total : null;
}

export function getExecutiveSummaryData(
  run: UnknownRecord,
  selectedOrder?: UnknownRecord | null,
): ExecutiveSummaryData {
  const result = getRunResult(run);
  const events = getEvents(run);
  const finalReport = getFinalReport(run);

  const requestText = safeText(run.request, "").trim();
  const orderCustomer = selectedOrder ? safeText(selectedOrder.customer, "") : "";
  const orderQty = selectedOrder ? safeNumber(selectedOrder.quantity) : null;
  const orderDeadline = selectedOrder ? safeNumber(selectedOrder.deadline_days) : null;

  const businessProblem = requestText
    ? orderCustomer
      ? `${requestText} (Order: ${orderCustomer}${orderQty !== null ? `, ${formatQuantity(orderQty)}` : ""}${orderDeadline !== null ? `, deadline ${formatDays(orderDeadline)}` : ""})`
      : requestText
    : orderCustomer
      ? `Planning analysis for ${orderCustomer}`
      : "Supply-chain planning review for selected order.";

  const availRes = getCompletedEvent(events, "check_stock_availability")?.result;
  const shortageRes = getCompletedEvent(events, "detect_stock_shortage")?.result;
  const invRes = getCompletedEvent(events, "get_inventory")?.result;
  const optRes = getCompletedEvent(events, "optimize_procurement")?.result;
  const intRes = getCompletedEvent(events, "optimize_supply_chain_plan")?.result;
  const budgetRes = getCompletedEvent(events, "validate_budget")?.result;
  const policyRes = getCompletedEvent(events, "validate_business_policy")?.result;
  const constraintRes = getCompletedEvent(events, "validate_constraints")?.result;
  const capRes = getCompletedEvent(events, "check_supplier_capacity")?.result;
  const disRes = getCompletedEvent(events, "detect_disruption")?.result;

  let inventorySituation: string | null = null;
  if (availRes) {
    const avail = safeNumber(availRes.available);
    const req = safeNumber(availRes.requested);
    const whCount = Array.isArray(invRes?.inventory) ? invRes.inventory.length : null;
    if (avail !== null) {
      inventorySituation = `${formatQuantity(avail)} available in unreserved stock${
        whCount !== null ? ` across ${whCount} warehouse ${whCount === 1 ? "record" : "records"}` : ""
      }${req !== null ? ` against ${formatQuantity(req)} requested` : ""}.`;
    }
  } else if (invRes && Array.isArray(invRes.inventory)) {
    const totalAvail = invRes.inventory.filter(isRecord).reduce((sum, row) => {
      const q = safeNumber(row.quantity) ?? 0;
      const r = safeNumber(row.reserved) ?? 0;
      return sum + (q - r);
    }, 0);
    inventorySituation = `${formatQuantity(totalAvail)} available across ${invRes.inventory.length} warehouse ${
      invRes.inventory.length === 1 ? "record" : "records"
    }.`;
  }

  let demandAndShortage: string | null = null;
  const requested = safeNumber(availRes?.requested) ?? safeNumber(optRes?.demand) ?? orderQty;
  const shortage = safeNumber(shortageRes?.shortage) ?? safeNumber(optRes?.shortage) ?? safeNumber(disRes?.shortage);
  if (requested !== null || shortage !== null) {
    if (shortage !== null && shortage > 0) {
      demandAndShortage = `${requested !== null ? `Demand of ${formatQuantity(requested)} — ` : ""}shortage of ${formatQuantity(shortage)} requires procurement or reallocation.`;
    } else if (shortage === 0) {
      demandAndShortage = `${requested !== null ? `Demand of ${formatQuantity(requested)} — ` : ""}fully covered by current available stock (no shortage).`;
    } else if (requested !== null) {
      demandAndShortage = `Requested order quantity: ${formatQuantity(requested)}.`;
    }
  }

  let mainOutcome: string | null = null;
  if (optRes) {
    const solverStatus = safeText(optRes.solver_status, "");
    if (solverStatus === "OPTIMAL" || solverStatus === "FEASIBLE") {
      const cost = formatInrFromPaise(optRes.procurement_cost_paise);
      const ready = formatDays(optRes.estimated_ready_days);
      const supplierText = summarizePurchases(optRes.purchases);
      mainOutcome = `Feasible procurement-only plan found (${cost}, ready in ${ready}): ${supplierText}.`;
    } else if (solverStatus) {
      mainOutcome = `Procurement-only optimization is ${formatLabel(solverStatus)}${
        typeof optRes.reason === "string" && optRes.reason ? `: ${optRes.reason}.` : "."
      }`;
    }
  }
  if (intRes && Array.isArray(intRes.candidates) && intRes.candidates.length > 0 && isRecord(intRes.candidates[0])) {
    const best = intRes.candidates[0];
    const integratedText = `Integrated supply-chain candidate (${safeText(best.carrier, "carrier")}): ${formatInrFromPaise(best.total_cost_paise)} total (${formatInrFromPaise(best.procurement_cost_paise)} procurement + ${formatInrFromPaise(best.transport_cost_paise)} transport), arrival in ${formatDays(best.arrival_days)}.`;
    mainOutcome = mainOutcome ? `${mainOutcome} ${integratedText}` : integratedText;
  } else if (!mainOutcome && typeof intRes?.status === "string") {
    mainOutcome = `Integrated planning status: ${formatLabel(intRes.status)}${
      typeof intRes.reason === "string" && intRes.reason ? ` (${intRes.reason})` : ""
    }.`;
  }

  const constraints: string[] = [];
  if (budgetRes) {
    const within = budgetRes.within_budget === true;
    constraints.push(
      within
        ? `Budget: Within limit (${formatInrFromPaise(budgetRes.procurement_cost_paise)} vs ${formatInrFromPaise(budgetRes.budget_available_paise)} available).`
        : `Budget: Exceeds available limit (${formatInrFromPaise(budgetRes.procurement_cost_paise)} vs ${formatInrFromPaise(budgetRes.budget_available_paise)} available).`,
    );
  }
  if (constraintRes && isRecord(constraintRes.checks)) {
    const checks = constraintRes.checks;
    const failedChecks = Object.entries(checks)
      .filter(([, v]) => v === false)
      .map(([k]) => formatLabel(k));
    if (failedChecks.length > 0) {
      constraints.push(`Failed constraints: ${failedChecks.join(", ")}.`);
    } else if (Object.values(checks).some((v) => v === true)) {
      constraints.push("Procurement constraints satisfied (demand, budget, and deadline).");
    }
  }
  if (capRes) {
    const eligibleCap = safeNumber(capRes.eligible_capacity);
    const excluded = Array.isArray(capRes.excluded_offers) ? capRes.excluded_offers.length : 0;
    if (eligibleCap !== null) {
      constraints.push(
        `Eligible supplier capacity: ${formatQuantity(eligibleCap)}${excluded > 0 ? ` (${excluded} offer${excluded === 1 ? "" : "s"} excluded by status, deadline, or MOQ)` : ""}.`,
      );
    }
  }
  if (disRes && Array.isArray(disRes.disruptions) && disRes.disruptions.length > 0) {
    constraints.push(
      `${disRes.disruptions.length} recorded disruption${disRes.disruptions.length === 1 ? "" : "s"} linked to this order.`,
    );
  }

  const externalCommitments = result.external_commitments === true;
  const approvalRequired =
    finalReport.approval_required !== false || policyRes?.separate_approval_required !== false;

  const approvalRequirement = externalCommitments
    ? "External commitment status reported as active — verify immediately."
    : approvalRequired
      ? "Human approval by a separate authorized approver is required before any internal commitment or execution. No external purchase, payment, or booking has been executed."
      : "No external action has been executed.";

  const rawNarrative =
    typeof finalReport.executive_summary === "string" ? finalReport.executive_summary.trim() : "";
  const isFallbackNarrative =
    finalReport.mode === "deterministic_fallback" || isGenericFallbackText(rawNarrative);

  let narrative: string | null = null;
  if (rawNarrative && !isFallbackNarrative) {
    narrative = rawNarrative;
  } else if (typeof result.error === "string" && result.error.trim()) {
    narrative = result.error.trim();
  } else if (rawNarrative && isFallbackNarrative && !mainOutcome && !inventorySituation && !demandAndShortage) {
    narrative = rawNarrative;
  }

  return {
    businessProblem,
    inventorySituation,
    demandAndShortage,
    mainOutcome,
    constraints,
    approvalRequirement,
    approvalRequired,
    externalCommitments,
    narrative,
    isFallbackNarrative,
  };
}

function buildAgentMetrics(agentKey: AgentKey, events: AgentEvent[]): KeyMetric[] {
  const metrics: KeyMetric[] = [];

  if (agentKey === "inventory") {
    const avail = getCompletedEvent(events, "check_stock_availability")?.result;
    const shortage = getCompletedEvent(events, "detect_stock_shortage")?.result;
    const inv = getCompletedEvent(events, "get_inventory")?.result;
    if (avail && safeNumber(avail.available) !== null) {
      metrics.push({ label: "Available stock", value: formatQuantity(avail.available) });
    }
    if (avail && safeNumber(avail.requested) !== null) {
      metrics.push({ label: "Order demand", value: formatQuantity(avail.requested) });
    }
    if (shortage && safeNumber(shortage.shortage) !== null) {
      const s = safeNumber(shortage.shortage)!;
      metrics.push({
        label: "Shortage",
        value: formatQuantity(s),
        tone: s > 0 ? "warn" : "good",
      });
    }
    if (inv && Array.isArray(inv.inventory)) {
      metrics.push({ label: "Warehouse records", value: formatNumber(inv.inventory.length) });
    }
  } else if (agentKey === "procurement") {
    const quotes = getCompletedEvent(events, "compare_supplier_quotes")?.result;
    const cap = getCompletedEvent(events, "check_supplier_capacity")?.result;
    const search = getCompletedEvent(events, "search_suppliers")?.result;
    const offers = Array.isArray(quotes?.offers)
      ? quotes.offers.filter(isRecord)
      : Array.isArray(search?.offers)
        ? search.offers.filter(isRecord)
        : [];
    if (offers.length > 0) {
      metrics.push({ label: "Supplier offers", value: formatNumber(offers.length) });
      const activePrices = offers
        .filter((o) => o.active !== false)
        .map((o) => safeNumber(o.price_paise))
        .filter((n): n is number => n !== null);
      if (activePrices.length > 0) {
        metrics.push({
          label: "Lowest active unit price",
          value: formatInrFromPaise(Math.min(...activePrices)),
        });
      }
    }
    if (cap && safeNumber(cap.eligible_capacity) !== null) {
      metrics.push({ label: "Eligible capacity", value: formatQuantity(cap.eligible_capacity) });
    }
    if (cap && Array.isArray(cap.excluded_offers)) {
      metrics.push({
        label: "Excluded offers",
        value: formatNumber(cap.excluded_offers.length),
        tone: cap.excluded_offers.length > 0 ? "warn" : "default",
      });
    }
  } else if (agentKey === "logistics") {
    const ship = getCompletedEvent(events, "get_shipment_status")?.result;
    const carriers = getCompletedEvent(events, "compare_transport_options")?.result;
    const eta = getCompletedEvent(events, "calculate_delivery_eta")?.result;
    if (ship && Array.isArray(ship.shipments)) {
      metrics.push({ label: "Recorded shipments", value: formatNumber(ship.shipments.length) });
    }
    if (carriers && Array.isArray(carriers.options)) {
      const opts = carriers.options.filter(isRecord);
      metrics.push({
        label: "Qualified carriers",
        value: formatNumber(opts.length),
        tone: opts.length > 0 ? "good" : "warn",
      });
      if (opts.length > 0) {
        metrics.push({ label: "Lowest carrier quote", value: formatInrFromPaise(opts[0].cost_paise) });
      }
    }
    if (eta && Array.isArray(eta.configured_lead_times)) {
      const leads = eta.configured_lead_times
        .filter(isRecord)
        .map((x) => safeNumber(x.lead_days))
        .filter((n): n is number => n !== null);
      if (leads.length > 0) {
        metrics.push({ label: "Fastest transit", value: formatDays(Math.min(...leads)) });
      }
    }
  } else if (agentKey === "optimization") {
    const opt = getCompletedEvent(events, "optimize_procurement")?.result;
    const intPlan = getCompletedEvent(events, "optimize_supply_chain_plan")?.result;
    const rank = getCompletedEvent(events, "rank_recovery_plans")?.result;
    if (opt) {
      const status = safeText(opt.solver_status, "");
      if (status) {
        metrics.push({
          label: "Procurement solver",
          value: formatLabel(status),
          tone: status === "OPTIMAL" || status === "FEASIBLE" ? "good" : "bad",
        });
      }
      if (safeNumber(opt.procurement_cost_paise) !== null) {
        metrics.push({
          label: "Procurement cost",
          value: formatInrFromPaise(opt.procurement_cost_paise),
        });
      }
      if (safeNumber(opt.estimated_ready_days) !== null) {
        metrics.push({ label: "Ready in", value: formatDays(opt.estimated_ready_days) });
      }
    }
    if (intPlan && Array.isArray(intPlan.candidates) && intPlan.candidates.length > 0 && isRecord(intPlan.candidates[0])) {
      metrics.push({
        label: "Best integrated total",
        value: formatInrFromPaise(intPlan.candidates[0].total_cost_paise),
      });
    } else if (intPlan && typeof intPlan.status === "string") {
      metrics.push({
        label: "Integrated status",
        value: formatLabel(intPlan.status),
        tone: intPlan.status === "FEASIBLE_CANDIDATE" ? "good" : "warn",
      });
    }
    if (rank && Array.isArray(rank.ranked_candidates)) {
      metrics.push({ label: "Ranked alternatives", value: formatNumber(rank.ranked_candidates.length) });
    }
  } else if (agentKey === "risk") {
    const dis = getCompletedEvent(events, "detect_disruption")?.result;
    const root = getCompletedEvent(events, "analyze_root_cause")?.result;
    const fail = getCompletedEvent(events, "simulate_supplier_failure")?.result;
    const surge = getCompletedEvent(events, "simulate_demand_surge")?.result;
    if (dis && Array.isArray(dis.disruptions)) {
      metrics.push({
        label: "Open disruptions",
        value: formatNumber(dis.disruptions.length),
        tone: dis.disruptions.length > 0 ? "warn" : "good",
      });
    }
    if (root && Array.isArray(root.excluded_offers)) {
      metrics.push({
        label: "Blocked offers",
        value: formatNumber(root.excluded_offers.length),
        tone: root.excluded_offers.length > 0 ? "warn" : "good",
      });
    }
    if (fail && Array.isArray(fail.cases)) {
      const infeasibleCases = fail.cases.filter(
        (c) => isRecord(c) && safeText(c.solver_status, "") !== "OPTIMAL",
      ).length;
      metrics.push({
        label: "Critical outage cases",
        value: `${infeasibleCases}/${fail.cases.length}`,
        tone: infeasibleCases > 0 ? "bad" : "good",
      });
    }
    if (surge && isRecord(surge.scenario)) {
      const st = safeText(surge.scenario.solver_status, "");
      if (st) {
        metrics.push({
          label: "+25% demand surge",
          value: formatLabel(st),
          tone: st === "OPTIMAL" ? "good" : "warn",
        });
      }
    }
  } else if (agentKey === "validation") {
    const budget = getCompletedEvent(events, "validate_budget")?.result;
    const constraints = getCompletedEvent(events, "validate_constraints")?.result;
    const policy = getCompletedEvent(events, "validate_business_policy")?.result;
    if (budget && typeof budget.within_budget === "boolean") {
      metrics.push({
        label: "Budget check",
        value: budget.within_budget ? "Within budget" : "Over budget",
        tone: budget.within_budget ? "good" : "bad",
      });
    }
    if (constraints && typeof constraints.solver_status === "string") {
      const ok = constraints.solver_status === "OPTIMAL";
      metrics.push({
        label: "Feasibility",
        value: formatLabel(constraints.solver_status),
        tone: ok ? "good" : "bad",
      });
    }
    if (policy && typeof policy.separate_approval_required === "boolean") {
      metrics.push({
        label: "Approval policy",
        value: policy.separate_approval_required ? "Required" : "Not required",
        tone: policy.separate_approval_required ? "warn" : "good",
      });
    }
  }

  return metrics;
}

function buildFactualAgentSummary(agentKey: AgentKey, events: AgentEvent[], status: ExecutionStatus): string | null {
  if (status === "NOT_EXECUTED") return "This specialist agent was not selected for the current workflow.";
  if (status === "FAILED") {
    const failedTools = events.filter((e) => e.status !== "COMPLETED").map((e) => formatLabel(e.tool));
    return failedTools.length
      ? `All checks failed for this agent (${failedTools.join(", ")}).`
      : "No completed tool results recorded for this agent.";
  }

  if (agentKey === "inventory") {
    const avail = getCompletedEvent(events, "check_stock_availability")?.result;
    const shortage = getCompletedEvent(events, "detect_stock_shortage")?.result;
    if (avail || shortage) {
      const parts: string[] = [];
      if (avail && safeNumber(avail.available) !== null) {
        parts.push(`${formatQuantity(avail.available)} unreserved`);
      }
      if (avail && safeNumber(avail.requested) !== null) {
        parts.push(`${formatQuantity(avail.requested)} requested`);
      }
      if (shortage && safeNumber(shortage.shortage) !== null) {
        const s = safeNumber(shortage.shortage)!;
        parts.push(s > 0 ? `shortage of ${formatQuantity(s)}` : "no shortage");
      }
      return `Stock check: ${parts.join(", ")}.`;
    }
  }

  if (agentKey === "procurement") {
    const cap = getCompletedEvent(events, "check_supplier_capacity")?.result;
    const quotes = getCompletedEvent(events, "compare_supplier_quotes")?.result;
    const parts: string[] = [];
    if (quotes && Array.isArray(quotes.offers)) {
      parts.push(`Compared ${quotes.offers.length} supplier offer${quotes.offers.length === 1 ? "" : "s"}`);
    }
    if (cap && safeNumber(cap.eligible_capacity) !== null) {
      const excl = Array.isArray(cap.excluded_offers) ? cap.excluded_offers.length : 0;
      parts.push(`eligible capacity is ${formatQuantity(cap.eligible_capacity)}${excl ? ` (${excl} excluded)` : ""}`);
    }
    if (parts.length) return `${parts.join("; ")}.`;
  }

  if (agentKey === "logistics") {
    const carriers = getCompletedEvent(events, "compare_transport_options")?.result;
    const ship = getCompletedEvent(events, "get_shipment_status")?.result;
    const parts: string[] = [];
    if (carriers && Array.isArray(carriers.options)) {
      parts.push(
        carriers.options.length > 0
          ? `${carriers.options.length} capacity-qualified carrier${carriers.options.length === 1 ? "" : "s"} available`
          : "no capacity-qualified carriers configured",
      );
    }
    if (ship && Array.isArray(ship.shipments)) {
      parts.push(`${ship.shipments.length} recorded shipment${ship.shipments.length === 1 ? "" : "s"}`);
    }
    if (parts.length) return `${parts.join("; ")}.`;
  }

  if (agentKey === "optimization") {
    const opt = getCompletedEvent(events, "optimize_procurement")?.result;
    const intPlan = getCompletedEvent(events, "optimize_supply_chain_plan")?.result;
    const parts: string[] = [];
    if (opt) {
      parts.push(
        `Procurement-only: ${formatLabel(opt.solver_status)}${
          safeNumber(opt.procurement_cost_paise) !== null ? ` at ${formatInrFromPaise(opt.procurement_cost_paise)}` : ""
        }`,
      );
    }
    if (intPlan && Array.isArray(intPlan.candidates) && intPlan.candidates.length > 0 && isRecord(intPlan.candidates[0])) {
      parts.push(`Integrated: ${formatInrFromPaise(intPlan.candidates[0].total_cost_paise)} total incl. transport`);
    } else if (intPlan && typeof intPlan.status === "string") {
      parts.push(`Integrated: ${formatLabel(intPlan.status)}`);
    }
    if (parts.length) return `${parts.join(". ")}.`;
  }

  if (agentKey === "risk") {
    const dis = getCompletedEvent(events, "detect_disruption")?.result;
    const surge = getCompletedEvent(events, "simulate_demand_surge")?.result;
    const fail = getCompletedEvent(events, "simulate_supplier_failure")?.result;
    const parts: string[] = [];
    if (dis && Array.isArray(dis.disruptions)) {
      parts.push(`${dis.disruptions.length} disruption record${dis.disruptions.length === 1 ? "" : "s"}`);
    }
    if (fail && Array.isArray(fail.cases)) {
      const bad = fail.cases.filter((c) => isRecord(c) && safeText(c.solver_status, "") !== "OPTIMAL").length;
      parts.push(`${bad} of ${fail.cases.length} single-supplier outage scenario${fail.cases.length === 1 ? "" : "s"} infeasible`);
    }
    if (surge && isRecord(surge.scenario)) {
      parts.push(`25% demand surge is ${formatLabel(surge.scenario.solver_status)}`);
    }
    if (parts.length) return `${parts.join("; ")}.`;
  }

  if (agentKey === "validation") {
    const budget = getCompletedEvent(events, "validate_budget")?.result;
    const policy = getCompletedEvent(events, "validate_business_policy")?.result;
    const parts: string[] = [];
    if (budget && typeof budget.within_budget === "boolean") {
      parts.push(budget.within_budget ? "budget limit satisfied" : "budget limit exceeded");
    }
    if (policy && typeof policy.separate_approval_required === "boolean") {
      parts.push(policy.separate_approval_required ? "separate approval required" : "no separate approval required");
    }
    if (parts.length) return `Validation: ${parts.join("; ")}.`;
  }

  return null;
}

export function getAgentCards(run: UnknownRecord): AgentCardData[] {
  const result = getRunResult(run);
  const events = getEvents(run);
  const agentOutputs = isRecord(result.agent_outputs) ? result.agent_outputs : {};
  const selectedAgents = Array.isArray(result.selected_agents)
    ? result.selected_agents.filter((x): x is string => typeof x === "string")
    : [];

  // Determine which of the 6 specialist agents are present in this response.
  const presentKeys = AGENT_KEYS.filter((key) => {
    return (
      key in agentOutputs ||
      selectedAgents.includes(key) ||
      events.some((e) => e.agent.toLowerCase() === key)
    );
  });

  // Fallback for legacy single-workflow runs where event.agent is a group name (e.g. "Inventory", "Finance").
  if (presentKeys.length === 0) return [];

  return presentKeys.map((key) => {
    const rawOutput = isRecord(agentOutputs[key]) ? (agentOutputs[key] as AgentOutput) : null;
    const agentEvents = events.filter((e) => e.agent.toLowerCase() === key);
    const analysis = isRecord(rawOutput?.analysis) ? rawOutput.analysis : null;

    const toolsCompleted = Array.isArray(rawOutput?.tools_completed)
      ? stringList(rawOutput.tools_completed)
      : agentEvents.filter((e) => e.status === "COMPLETED").map((e) => e.tool);
    const toolsFailed = Array.isArray(rawOutput?.tools_failed)
      ? stringList(rawOutput.tools_failed)
      : agentEvents.filter((e) => e.status !== "COMPLETED").map((e) => e.tool);

    let status: ExecutionStatus = rawOutput?.status
      ? normalizeStatus(rawOutput.status)
      : agentEvents.length === 0
        ? "NOT_EXECUTED"
        : toolsCompleted.length > 0 && toolsFailed.length > 0
          ? "PARTIAL"
          : toolsFailed.length > 0
            ? "FAILED"
            : "COMPLETED";

    if (status === "UNKNOWN") {
      status = agentEvents.length > 0 ? "COMPLETED" : "NOT_EXECUTED";
    }

    const reasoningMode = typeof analysis?.reasoning_mode === "string" ? analysis.reasoning_mode : null;
    const rawSummary = typeof analysis?.summary === "string" ? analysis.summary.trim() : "";
    const isFallbackReasoning =
      reasoningMode === "deterministic_fallback" || (!reasoningMode && isGenericFallbackText(rawSummary));

    const factualSummary = buildFactualAgentSummary(key, agentEvents, status);
    const summary =
      !isFallbackReasoning && rawSummary
        ? rawSummary
        : factualSummary ?? (rawSummary && !isGenericFallbackText(rawSummary) ? rawSummary : null);

    // Filter out pure boilerplate count findings when fallback reasoning ran.
    const rawFindings = stringList(analysis?.findings);
    const findings = isFallbackReasoning
      ? rawFindings.filter((f) => !/^Completed \d+ business-tool checks\./i.test(f))
      : rawFindings;

    const recommendations = stringList(analysis?.recommendations);
    const rawRisks = stringList(analysis?.risks);
    const risks = isFallbackReasoning
      ? rawRisks.filter((r) => !/^Review the recorded evidence before approval\.$/i.test(r))
      : rawRisks;

    const durations = agentEvents
      .map((e) => safeNumber(e.duration_ms))
      .filter((n): n is number => n !== null && n >= 0);
    const durationMs = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) : null;

    const errors = agentEvents
      .filter((e) => e.status !== "COMPLETED")
      .map((e) => `${formatLabel(e.tool)}: ${e.error_type ?? "Failed"}`);

    return {
      key,
      displayName: AGENT_DISPLAY_NAMES[key],
      status,
      summary,
      isFallbackReasoning,
      reasoningMode,
      findings,
      recommendations,
      risks,
      metrics: buildAgentMetrics(key, agentEvents),
      events: agentEvents,
      toolsCompleted,
      toolsFailed,
      durationMs,
      errors,
    };
  });
}

export function getRecommendations(run: UnknownRecord): RecommendationItem[] {
  const result = getRunResult(run);
  const finalReport = getFinalReport(run);
  const localized = isRecord(result.localized_summary) ? result.localized_summary : null;
  const agentOutputs = isRecord(result.agent_outputs) ? result.agent_outputs : {};
  const overview = getExecutionOverview(run);

  const items: RecommendationItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: RecommendationItem) => {
    const key = `${item.category}:${item.explanation.trim().toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    items.push(item);
  };

  // 1. Evidence-grounded localized summary recommendations.
  if (localized && Array.isArray(localized.recommendations)) {
    for (const r of localized.recommendations.filter(isRecord)) {
      const code = safeText(r.code, "RECOMMENDATION");
      const explanation = safeText(r.text, "").trim();
      if (!explanation) continue;
      const priority: "High" | "Medium" | "Low" | null =
        code === "NO_VERIFIED_ALLOCATION" || code === "BUDGET_OR_DEMAND"
          ? "High"
          : code === "STOCK_SHORTAGE" || code === "REVIEW_DISRUPTION" || code === "NO_CARRIER"
            ? "Medium"
            : code === "REVIEW_CANDIDATE"
              ? "Medium"
              : null;
      pushUnique({
        id: `${code}-${safeText(r.trace_id, String(items.length))}`,
        title: formatLabel(code),
        explanation: formatPaiseInText(explanation),
        evidenceTool: typeof r.tool === "string" ? r.tool : null,
        evidenceTraceId: typeof r.trace_id === "string" ? r.trace_id : null,
        priority,
        approvalRequired: code === "REVIEW_CANDIDATE",
        category: code === "REVIEW_CANDIDATE" ? "approval" : "recommended",
      });
    }
  }

  // 2. Final manager report recommended actions.
  if (Array.isArray(finalReport.recommended_actions)) {
    finalReport.recommended_actions.forEach((action, idx) => {
      if (typeof action !== "string" || !action.trim()) return;
      pushUnique({
        id: `report-${idx}`,
        title: "Manager recommendation",
        explanation: formatPaiseInText(action.trim()),
        evidenceTool: null,
        evidenceTraceId: null,
        priority: null,
        approvalRequired: finalReport.approval_required !== false,
        category: "recommended",
      });
    });
  }

  // 3. Specialist agent recommendations.
  for (const [agentKey, raw] of Object.entries(agentOutputs)) {
    if (!isRecord(raw) || !isRecord(raw.analysis)) continue;
    for (const rec of stringList(raw.analysis.recommendations)) {
      pushUnique({
        id: `agent-${agentKey}-${items.length}`,
        title: `${AGENT_DISPLAY_NAMES[agentKey as AgentKey] ?? formatLabel(agentKey)} recommendation`,
        explanation: formatPaiseInText(rec),
        evidenceTool: null,
        evidenceTraceId: null,
        priority: null,
        approvalRequired: false,
        category: "recommended",
      });
    }
  }

  // 4. Explicit approval governance entry when approval is pending.
  if (overview.approvalStatus) {
    const executed = overview.executionPhase === "VERIFIED" || overview.approvalStatus === "VERIFIED";
    pushUnique({
      id: "plan-status",
      title: executed ? "Internal recovery plan verified" : `Recovery plan ${formatLabel(overview.approvalStatus).toLowerCase()}`,
      explanation: overview.planId
        ? `Linked internal plan ID: ${overview.planId}. External commitments remain disabled.`
        : `Approval status: ${formatLabel(overview.approvalStatus)}.`,
      evidenceTool: null,
      evidenceTraceId: null,
      priority: executed ? "Low" : "High",
      approvalRequired: !executed,
      category: executed ? "executed" : "approval",
    });
  } else if (overview.workflow === "recovery" && overview.status === "COMPLETED") {
    pushUnique({
      id: "recovery-approval-gate",
      title: "Request independent recovery approval",
      explanation:
        "This recovery workflow completed successfully. Submitting it creates an internal recovery plan awaiting review by a separate approver (no purchase or booking executes automatically).",
      evidenceTool: "validate_business_policy",
      evidenceTraceId: null,
      priority: "High",
      approvalRequired: true,
      category: "approval",
    });
  }

  return items;
}

export function getRiskAndValidationData(run: UnknownRecord): {
  risks: RiskItem[];
  validations: ValidationItem[];
} {
  const events = getEvents(run);
  const finalReport = getFinalReport(run);
  const risks: RiskItem[] = [];
  const validations: ValidationItem[] = [];

  // Inventory risks
  const shortage = getCompletedEvent(events, "detect_stock_shortage")?.result;
  if (shortage && safeNumber(shortage.shortage) !== null) {
    const qty = safeNumber(shortage.shortage)!;
    if (qty > 0) {
      risks.push({
        domain: "Inventory",
        title: "Stock shortage detected",
        detail: `${formatQuantity(qty)} short of requested order quantity.`,
        severity: "warning",
        sourceTool: "detect_stock_shortage",
      });
    }
  }

  // Supplier risks
  const cap = getCompletedEvent(events, "check_supplier_capacity")?.result;
  if (cap && Array.isArray(cap.excluded_offers) && cap.excluded_offers.length > 0) {
    const details = cap.excluded_offers.filter(isRecord).map((o) => {
      return `${safeText(o.supplier, "Supplier")} (${formatLabel(o.reason)})`;
    });
    risks.push({
      domain: "Supplier",
      title: `${cap.excluded_offers.length} supplier offer${cap.excluded_offers.length === 1 ? "" : "s"} excluded`,
      detail: details.join(", "),
      severity: "warning",
      sourceTool: "check_supplier_capacity",
    });
  }

  const supRisk = getCompletedEvent(events, "evaluate_supplier_risk")?.result;
  if (supRisk && Array.isArray(supRisk.suppliers)) {
    const lowSlack = supRisk.suppliers.filter(
      (s) => isRecord(s) && s.eligible === true && safeNumber(s.deadline_slack_days) === 0,
    );
    if (lowSlack.length > 0) {
      risks.push({
        domain: "Supplier",
        title: "Zero deadline slack on eligible offer",
        detail: lowSlack
          .filter(isRecord)
          .map((s) => `${safeText(s.supplier, "Supplier")} (0 days slack)`)
          .join(", "),
        severity: "warning",
        sourceTool: "evaluate_supplier_risk",
      });
    }
    const missingPerf = supRisk.suppliers.filter(
      (s) => isRecord(s) && s.eligible === true && safeNumber(s.performance_records) === 0,
    );
    if (missingPerf.length > 0) {
      risks.push({
        domain: "Supplier",
        title: "Limited historical delivery performance",
        detail: `No historical on-time delivery records for: ${missingPerf
          .filter(isRecord)
          .map((s) => safeText(s.supplier, "Supplier"))
          .join(", ")}.`,
        severity: "info",
        sourceTool: "evaluate_supplier_risk",
      });
    }
    const withPerf = supRisk.suppliers.filter(
      (s) => isRecord(s) && safeNumber(s.on_time_delivery_rate) !== null,
    );
    if (withPerf.length > 0) {
      const rateNotes = withPerf
        .filter(isRecord)
        .map((s) => `${safeText(s.supplier, "Supplier")}: ${formatPercent(s.on_time_delivery_rate, true)} on-time`);
      risks.push({
        domain: "Supplier",
        title: "Recorded on-time delivery rates",
        detail: rateNotes.join(" · "),
        severity: "info",
        sourceTool: "evaluate_supplier_risk",
      });
    }
  }

  const outage = getCompletedEvent(events, "simulate_supplier_failure")?.result;
  if (outage && Array.isArray(outage.cases)) {
    const failed = outage.cases.filter((c) => isRecord(c) && safeText(c.solver_status, "") !== "OPTIMAL");
    if (failed.length > 0) {
      risks.push({
        domain: "Supplier",
        title: "Single-supplier dependency risk",
        detail: `Losing ${failed
          .filter(isRecord)
          .map((c) => safeText(c.supplier, "Supplier"))
          .join(" or ")} leaves the order infeasible.`,
        severity: "critical",
        sourceTool: "simulate_supplier_failure",
      });
    }
  }

  // Logistics risks
  const carriers = getCompletedEvent(events, "compare_transport_options")?.result;
  if (carriers && Array.isArray(carriers.options) && carriers.options.length === 0) {
    risks.push({
      domain: "Logistics",
      title: "No capacity-qualified carrier configured",
      detail: "No transport provider meets the full order quantity requirement.",
      severity: "warning",
      sourceTool: "compare_transport_options",
    });
  }
  const eta = getCompletedEvent(events, "calculate_delivery_eta")?.result;
  if (eta && eta.live_tracking === false) {
    risks.push({
      domain: "Logistics",
      title: "Configured lead times only (no live tracking)",
      detail: "Delivery estimates reflect internal carrier records, not live GPS or external carrier telemetry.",
      severity: "info",
      sourceTool: "calculate_delivery_eta",
    });
  }

  // Disruptions & surge
  const dis = getCompletedEvent(events, "detect_disruption")?.result;
  if (dis && Array.isArray(dis.disruptions) && dis.disruptions.length > 0) {
    risks.push({
      domain: "Disruption",
      title: `${dis.disruptions.length} active disruption${dis.disruptions.length === 1 ? "" : "s"}`,
      detail: dis.disruptions
        .filter(isRecord)
        .map((d) => `${formatLabel(d.kind)} (${formatLabel(d.status)})`)
        .join(", "),
      severity: "critical",
      sourceTool: "detect_disruption",
    });
  }

  const surge = getCompletedEvent(events, "simulate_demand_surge")?.result;
  if (surge && isRecord(surge.scenario) && safeText(surge.scenario.solver_status, "") !== "OPTIMAL") {
    risks.push({
      domain: "Optimization",
      title: "Demand surge (+25%) becomes infeasible",
      detail: `At ${formatQuantity(surge.scenario_demand)}, recovery cannot be fulfilled under current capacity/budget.`,
      severity: "warning",
      sourceTool: "simulate_demand_surge",
    });
  }

  // Failed tool execution risks
  const failedEvents = events.filter((e) => e.status !== "COMPLETED");
  if (failedEvents.length > 0) {
    risks.push({
      domain: "General",
      title: `${failedEvents.length} tool check${failedEvents.length === 1 ? "" : "s"} failed`,
      detail: failedEvents.map((e) => `${formatLabel(e.tool)} (${e.error_type ?? "Failed"})`).join(", "),
      severity: "critical",
      sourceTool: null,
    });
  }

  // Validations
  const budget = getCompletedEvent(events, "validate_budget")?.result;
  if (budget) {
    const within = budget.within_budget === true;
    const fulfilled = budget.demand_fulfilled === true;
    validations.push({
      label: "Budget validation",
      status: within && fulfilled ? "PASS" : !within ? "FAIL" : "WARN",
      detail: `${formatInrFromPaise(budget.procurement_cost_paise)} estimated vs ${formatInrFromPaise(budget.budget_available_paise)} available${
        fulfilled ? " · demand fulfilled" : " · demand not fully fulfilled"
      }.`,
      sourceTool: "validate_budget",
    });
  }

  const policy = getCompletedEvent(events, "validate_business_policy")?.result;
  if (policy) {
    const ext = policy.external_commitments === true;
    validations.push({
      label: "Business policy validation",
      status: ext ? "FAIL" : "PASS",
      detail: `${policy.demo_only ? "Demo workspace isolation active" : "Workspace policy checked"} · ${
        policy.separate_approval_required ? "separate human approval required" : "approval policy checked"
      } · ${ext ? "external commitments enabled" : "no external commitments executed"}.`,
      sourceTool: "validate_business_policy",
    });
  }

  const constraints = getCompletedEvent(events, "validate_constraints")?.result;
  if (constraints) {
    const checks = isRecord(constraints.checks) ? constraints.checks : {};
    const status = safeText(constraints.solver_status, "");
    const parts = Object.entries(checks).map(
      ([k, v]) => `${formatLabel(k)}: ${v === true ? "Yes" : v === false ? "No" : "N/A"}`,
    );
    validations.push({
      label: "Constraint validation",
      status: status === "OPTIMAL" ? "PASS" : "FAIL",
      detail: `${formatLabel(status)}${parts.length ? ` · ${parts.join(" · ")}` : ""}${
        typeof constraints.reason === "string" && constraints.reason ? ` — ${constraints.reason}` : ""
      }`,
      sourceTool: "validate_constraints",
    });
  }

  validations.push({
    label: "Approval requirement",
    status: finalReport.approval_required !== false ? "WARN" : "INFO",
    detail:
      finalReport.approval_required !== false
        ? "Independent approval from an authorized reviewer is required before execution."
        : "No additional approval gate reported.",
    sourceTool: null,
  });

  return { risks, validations };
}

export function getOptimizationComparison(run: UnknownRecord): OptimizationComparisonData {
  const events = getEvents(run);
  const opt = getCompletedEvent(events, "optimize_procurement")?.result;
  const intPlan = getCompletedEvent(events, "optimize_supply_chain_plan")?.result;

  const rows: OptimizationRow[] = [];
  const assumptions: string[] = [];

  if (opt) {
    if (Array.isArray(opt.assumptions)) {
      assumptions.push(...stringList(opt.assumptions));
    }
    const qty = sumPurchaseQuantity(opt.purchases);
    rows.push({
      id: "procurement-only",
      scope: "Procurement-only",
      supplierSummary: summarizePurchases(opt.purchases),
      carrier: null,
      quantity: qty !== null ? formatQuantity(qty) : "—",
      procurementCost: formatInrFromPaise(opt.procurement_cost_paise),
      transportCost: "Not modeled",
      totalCost: formatInrFromPaise(opt.procurement_cost_paise),
      leadTime: formatDays(opt.estimated_ready_days),
      solverStatus: formatLabel(opt.solver_status),
      verifiedFeasible: opt.solver_status === "OPTIMAL" || opt.solver_status === "FEASIBLE",
      notes: typeof opt.reason === "string" && opt.reason ? opt.reason : "Includes stock allocation at zero incremental cost; excludes onward carrier cost.",
    });
  }

  let integratedStatus: string | null = null;
  let integratedReason: string | null = null;
  let integratedScopeNote: string | null = null;

  if (intPlan) {
    integratedStatus = typeof intPlan.status === "string" ? intPlan.status : null;
    integratedReason = typeof intPlan.reason === "string" ? intPlan.reason : null;
    integratedScopeNote = typeof intPlan.scope === "string" ? intPlan.scope : null;

    if (Array.isArray(intPlan.candidates)) {
      intPlan.candidates.filter(isRecord).slice(0, 5).forEach((cand, idx) => {
        const qty = sumPurchaseQuantity(cand.purchases);
        rows.push({
          id: `integrated-${safeText(cand.carrier_id, String(idx))}`,
          scope: "Integrated supply-chain",
          supplierSummary: summarizePurchases(cand.purchases),
          carrier: safeText(cand.carrier, "—"),
          quantity: qty !== null ? formatQuantity(qty) : "—",
          procurementCost: formatInrFromPaise(cand.procurement_cost_paise),
          transportCost: formatInrFromPaise(cand.transport_cost_paise),
          totalCost: formatInrFromPaise(cand.total_cost_paise),
          leadTime: formatDays(cand.arrival_days),
          solverStatus: formatLabel(cand.solver_status),
          verifiedFeasible: typeof cand.verified_feasible === "boolean" ? cand.verified_feasible : null,
          notes: "Includes procurement plus onward transport cost and carrier transit lead time.",
        });
      });
    }
  }

  return {
    rows,
    hasProcurementOnly: Boolean(opt),
    hasIntegrated: Boolean(intPlan && Array.isArray(intPlan.candidates) && intPlan.candidates.length > 0),
    integratedStatus,
    integratedReason,
    procurementReason: typeof opt?.reason === "string" ? opt.reason : null,
    assumptions: Array.from(new Set(assumptions)),
    integratedScopeNote,
  };
}
