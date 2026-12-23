"use client";

import type { ReactNode } from "react";

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export function statusTone(raw: unknown): StatusTone {
  const s = String(raw ?? "").toUpperCase();
  if (
    [
      "COMPLETED",
      "APPROVED",
      "EXECUTED",
      "VERIFIED",
      "OPTIMAL",
      "DELIVERED",
      "RESOLVED",
      "SUFFICIENT",
      "RECEIVED",
      "ACTIVE",
      "FEASIBLE_CANDIDATE",
      "PASS",
      "READY",
      "TRUE",
    ].includes(s)
  ) {
    return "success";
  }
  if (
    [
      "AWAITING_APPROVAL",
      "PARTIAL",
      "RECOVERY_PLANNED",
      "DELAYED",
      "PARTIALLY_RECEIVED",
      "PARTIALLY_RECEIVED_CLOSED",
      "REORDER_REQUIRED",
      "QUEUED",
      "PENDING",
      "OPEN",
      "WARN",
    ].includes(s)
  ) {
    return "warning";
  }
  if (
    [
      "FAILED",
      "FAIL",
      "REJECTED",
      "INFEASIBLE",
      "CANCELLED",
      "CRITICAL",
      "ESCALATED",
      "UNRESOLVED",
      "CONFIGURATION_REQUIRED",
    ].includes(s)
  ) {
    return "danger";
  }
  if (
    [
      "IN_TRANSIT",
      "PLANNED",
      "RUNNING",
      "FEASIBLE",
      "INTERNAL_REQUESTED",
      "RESPONSE_RECORDED",
      "SELECTED",
      "INFO",
      "COMMITTED",
    ].includes(s)
  ) {
    return "info";
  }
  return "neutral";
}

export function StatusIndicator({
  label,
  tone,
}: {
  label: string;
  tone?: StatusTone;
}) {
  const resolved = tone ?? statusTone(label);
  return (
    <span className="ie-status" data-tone={resolved}>
      <span className="ie-status-square" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function MetricTile({
  label,
  value,
  description,
  alert = false,
  action,
}: {
  label: string;
  value: ReactNode;
  description?: string;
  alert?: boolean;
  action?: ReactNode;
}) {
  return (
    <article className={`ie-metric${alert ? " ie-metric-alert" : ""}`}>
      <span className="ie-metric-label">{label}</span>
      <strong className="ie-metric-value">{value}</strong>
      {description && <small className="ie-metric-desc">{description}</small>}
      {action && <div className="ie-metric-action">{action}</div>}
    </article>
  );
}

export function PageHeading({
  index,
  eyebrow,
  title,
  description,
  actions,
}: {
  index?: string;
  eyebrow: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="ie-page-head">
      <div className="ie-page-head-main">
        <div className="ie-page-eyebrow">
          {index && <span className="ie-page-index">{index}</span>}
          <span>{eyebrow}</span>
        </div>
        <h1>{title}</h1>
        {description && <p className="ie-page-desc">{description}</p>}
      </div>
      {actions && <div className="ie-page-actions">{actions}</div>}
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return <p className="empty-state ie-empty">{message}</p>;
}

export function LoadingState({ message = "Loading workspace…" }: { message?: string }) {
  return (
    <div className="loading-panel ie-loading" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function EvidenceViewer({
  data,
  label = "View details",
}: {
  data: unknown;
  label?: string;
}) {
  return (
    <details className="evidence ie-evidence">
      <summary>{label}</summary>
      <pre>{JSON.stringify(data, null, 2)}</pre>
    </details>
  );
}
