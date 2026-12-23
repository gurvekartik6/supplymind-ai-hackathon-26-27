"use client";

import { useState, type FormEvent } from "react";
import "./planning.css";
import { ui } from "../locales";
import {
  formatDays,
  formatQuantity,
  safeText,
  type UnknownRecord,
} from "./formatters";
import { WORKFLOW_OPTIONS, type WorkflowKey } from "./types";

export function PlanningForm({
  orders,
  busy,
  locale,
  onSubmit,
}: {
  orders: UnknownRecord[];
  busy: boolean;
  locale: string;
  onSubmit: (payload: {
    order_id: string;
    workflow: WorkflowKey;
    message: string;
    locale: string;
  }) => Promise<void>;
}) {
  const [workflow, setWorkflow] = useState<WorkflowKey>("auto");
  const selectedWorkflow =
    WORKFLOW_OPTIONS.find((w) => w.value === workflow) ?? WORKFLOW_OPTIONS[0];
  const hasOrders = orders.length > 0;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const order_id = String(formData.get("order_id") ?? "");
    const message = String(formData.get("message") ?? "").trim();
    const selectedWf = String(
      formData.get("workflow") ?? "auto",
    ) as WorkflowKey;
    if (!order_id || !message) return;
    await onSubmit({
      order_id,
      workflow: selectedWf,
      message,
      locale,
    });
  }

  return (
    <section className="pm-form-card" aria-labelledby="pm-form-heading">
      <div className="pm-form-header">
        <h2 id="pm-form-heading">Run AI supply-chain planning</h2>
        <p>
          Select an order, choose a specialist workflow, and describe the
          business situation. Agents analyze read-only evidence and never
          execute purchases or bookings automatically.
        </p>
      </div>

      <form className="pm-form-grid" onSubmit={handleSubmit}>
        <div className="pm-field">
          <label htmlFor="pm-order-select">{ui(locale, "Order")}</label>
          <select
            id="pm-order-select"
            name="order_id"
            required
            disabled={busy || !hasOrders}
            defaultValue={hasOrders ? String(orders[0].id) : ""}
          >
            <option value="" disabled>
              {hasOrders
                ? ui(locale, "Select…")
                : ui(locale, "No records available")}
            </option>
            {orders.map((order) => {
              const customer = safeText(order.customer, safeText(order.id));
              const qty = formatQuantity(order.quantity);
              const deadline = formatDays(order.deadline_days);
              const status = safeText(order.status, "");
              return (
                <option key={String(order.id)} value={String(order.id)}>
                  {customer} · {qty} · Due in {deadline}
                  {status ? ` (${status})` : ""}
                </option>
              );
            })}
          </select>
          <p className="pm-field-hint">
            Analysis runs strictly within your organization&apos;s scoped order
            records.
          </p>
        </div>

        <div className="pm-field">
          <label htmlFor="pm-workflow-select">{ui(locale, "Workflow")}</label>
          <select
            id="pm-workflow-select"
            name="workflow"
            required
            disabled={busy}
            value={workflow}
            onChange={(e) => setWorkflow(e.target.value as WorkflowKey)}
          >
            {WORKFLOW_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <p className="pm-field-hint">{selectedWorkflow.description}</p>
        </div>

        <div className="pm-field pm-field-full">
          <label htmlFor="pm-message-input">
            {ui(locale, "Business context")}
          </label>
          <textarea
            id="pm-message-input"
            name="message"
            required
            disabled={busy}
            maxLength={1200}
            placeholder="Describe the shortage, delay, supplier concern, or planning question (e.g. Check stock shortage, compare suppliers, and validate budget before requesting recovery approval)."
          />
          <p className="pm-field-hint">
            Provide specific context to guide agent routing (up to 1,200
            characters).
          </p>
        </div>

        {!hasOrders && (
          <p className="pm-field-hint pm-field-full">
            Create a customer order in the Orders section before running AI
            planning.
          </p>
        )}

        <div className="pm-form-actions">
          <button
            type="submit"
            className="pm-submit-btn"
            disabled={busy || !hasOrders}
            aria-busy={busy}
          >
            {busy ? (
              <>
                <span
                  className="spinner"
                  aria-hidden="true"
                  style={{ width: 15, height: 15, borderColor: "rgba(255,255,255,0.35)", borderTopColor: "#fff" }}
                />
                Running AI planning…
              </>
            ) : (
              "Run AI planning"
            )}
          </button>
          <span className="pm-field-hint">
            Output language: <strong>{locale.toUpperCase()}</strong>
          </span>
        </div>
      </form>

      {busy && (
        <div className="pm-loading-banner" role="status" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
          <span>
            Specialist agents are analyzing inventory, supplier offers,
            logistics, optimization candidates, risks, and policies…
          </span>
        </div>
      )}
    </section>
  );
}
