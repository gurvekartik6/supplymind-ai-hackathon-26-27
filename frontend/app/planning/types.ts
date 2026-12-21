import type { UnknownRecord } from "./formatters";

export type ExecutionStatus = "COMPLETED" | "PARTIAL" | "FAILED" | "NOT_EXECUTED" | "UNKNOWN";

export type WorkflowKey =
  | "auto"
  | "recovery"
  | "inventory"
  | "procurement"
  | "logistics"
  | "resilience"
  | "governance"
  | "simulation";

export type AgentKey =
  | "inventory"
  | "procurement"
  | "logistics"
  | "optimization"
  | "risk"
  | "validation";

export const AGENT_KEYS: AgentKey[] = [
  "inventory",
  "procurement",
  "logistics",
  "optimization",
  "risk",
  "validation",
];

export const AGENT_DISPLAY_NAMES: Record<AgentKey, string> = {
  inventory: "Inventory Agent",
  procurement: "Procurement Agent",
  logistics: "Logistics Agent",
  optimization: "Optimization Agent",
  risk: "Risk Agent",
  validation: "Validation Agent",
};

export const WORKFLOW_OPTIONS: Array<{
  value: WorkflowKey;
  label: string;
  description: string;
}> = [
  {
    value: "auto",
    label: "Auto (Recommended)",
    description: "Selects relevant specialist agents automatically based on your request.",
  },
  {
    value: "recovery",
    label: "Recovery",
    description: "Full six-agent recovery analysis. Required before requesting plan approval.",
  },
  {
    value: "inventory",
    label: "Inventory",
    description: "Analyzes stock levels, availability, shortages, and validation policies.",
  },
  {
    value: "procurement",
    label: "Procurement",
    description: "Evaluates supplier offers, capacities, risks, optimization, and budget.",
  },
  {
    value: "logistics",
    label: "Logistics",
    description: "Reviews shipments, capacity-qualified carriers, lead times, and transport costs.",
  },
  {
    value: "resilience",
    label: "Resilience",
    description: "Full six-agent disruption assessment and recovery readiness review.",
  },
  {
    value: "governance",
    label: "Governance",
    description: "Checks budget limits, business policies, and feasibility constraints.",
  },
  {
    value: "simulation",
    label: "Simulation",
    description: "Runs supplier outage and demand surge scenarios alongside optimization.",
  },
];

export interface AgentEvent {
  trace_id: string;
  agent: string;
  tool: string;
  duration_ms?: number;
  status?: string;
  error_type?: string;
  arguments?: UnknownRecord;
  result?: UnknownRecord;
}

export interface AgentAnalysis {
  summary?: string;
  findings?: string[];
  risks?: string[];
  recommendations?: string[];
  evidence_refs?: string[];
  reasoning_mode?: string;
}

export interface AgentOutput {
  agent?: string;
  status?: string;
  tools_executed?: string[];
  tools_completed?: string[];
  tools_failed?: string[];
  trace_ids?: string[];
  analysis?: AgentAnalysis;
}

export interface FinalReport {
  executive_summary?: string;
  recommended_actions?: string[];
  major_risks?: string[];
  approval_required?: boolean;
  mode?: string;
}

export interface KnowledgeDoc {
  id?: string;
  document_id?: string;
  sequence?: number;
  title?: string;
  content?: string;
  score?: number;
  fusion_score?: number;
}

export interface ExecutionOverviewData {
  status: ExecutionStatus;
  workflow: string;
  mode: string;
  selectionMode: string | null;
  agentsCompleted: number | null;
  agentsPartial: number | null;
  agentsFailed: number | null;
  toolsCompleted: number | null;
  toolsFailed: number | null;
  durationMs: number | null;
  externalCommitments: boolean | null;
  externalCommitmentStatus: string | null;
  approvalRequired: boolean;
  traceCount: number;
  createdAt: number | null;
  runId: string | null;
  orderId: string | null;
  retrievalMode: string | null;
  evidenceCount: number | null;
  planId: string | null;
  approvalStatus: string | null;
  executionPhase: string | null;
}

export interface KeyMetric {
  label: string;
  value: string;
  tone?: "default" | "good" | "warn" | "bad";
}

export interface AgentCardData {
  key: AgentKey;
  displayName: string;
  status: ExecutionStatus;
  summary: string | null;
  isFallbackReasoning: boolean;
  reasoningMode: string | null;
  findings: string[];
  recommendations: string[];
  risks: string[];
  metrics: KeyMetric[];
  events: AgentEvent[];
  toolsCompleted: string[];
  toolsFailed: string[];
  durationMs: number | null;
  errors: string[];
}

export interface RecommendationItem {
  id: string;
  title: string;
  explanation: string;
  evidenceTool: string | null;
  evidenceTraceId: string | null;
  priority: "High" | "Medium" | "Low" | null;
  approvalRequired: boolean;
  category: "recommended" | "approval" | "executed";
}

export interface RiskItem {
  domain: "Inventory" | "Supplier" | "Logistics" | "Optimization" | "Disruption" | "General";
  title: string;
  detail: string;
  severity: "warning" | "critical" | "info";
  sourceTool: string | null;
}

export interface ValidationItem {
  label: string;
  status: "PASS" | "WARN" | "FAIL" | "INFO";
  detail: string;
  sourceTool: string | null;
}

export interface OptimizationRow {
  id: string;
  scope: "Procurement-only" | "Integrated supply-chain";
  supplierSummary: string;
  carrier: string | null;
  quantity: string;
  procurementCost: string;
  transportCost: string;
  totalCost: string;
  leadTime: string;
  solverStatus: string;
  verifiedFeasible: boolean | null;
  notes: string | null;
}

export interface OptimizationComparisonData {
  rows: OptimizationRow[];
  hasProcurementOnly: boolean;
  hasIntegrated: boolean;
  integratedStatus: string | null;
  integratedReason: string | null;
  procurementReason: string | null;
  assumptions: string[];
  integratedScopeNote: string | null;
}

export interface ExecutiveSummaryData {
  businessProblem: string;
  inventorySituation: string | null;
  demandAndShortage: string | null;
  mainOutcome: string | null;
  constraints: string[];
  approvalRequirement: string;
  approvalRequired: boolean;
  externalCommitments: boolean;
  narrative: string | null;
  isFallbackNarrative: boolean;
}
