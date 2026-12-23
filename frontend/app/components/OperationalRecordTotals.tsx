"use client";

import { useState } from "react";

type RecordCategory = {
  id: string;
  title: string;
  keys: readonly string[];
};

const CATEGORIES: readonly RecordCategory[] = [
  {
    id: "master",
    title: "Master Data & Inventory",
    keys: [
      "products",
      "warehouses",
      "inventory",
      "suppliers",
      "customers",
      "reservations",
      "stock_movements",
      "transport-providers",
      "manual_reservations",
    ],
  },
  {
    id: "operations",
    title: "Orders, Procurement & Logistics",
    keys: [
      "offers",
      "orders",
      "disruptions",
      "plans",
      "purchases",
      "shipments",
      "operations",
      "shipment_events",
      "purchase_receipts",
      "quote_requests",
      "route_matrices",
      "supplier_performance",
    ],
  },
  {
    id: "governance",
    title: "Planning, Analytics & Governance",
    keys: [
      "simulation_records",
      "agent_runs",
      "knowledge_documents",
      "business_rules",
      "shipment_schedules",
      "workflow_jobs",
      "domain_events",
      "twin_snapshots",
    ],
  },
];

function formatRecordName(key: string): string {
  return key
    .replaceAll("_", " ")
    .replaceAll("-", " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function OperationalRecordTotals({
  counts,
}: {
  counts: Record<string, unknown>;
}) {
  const [expandedId, setExpandedId] = useState<string | null>("master");

  const numericCounts = Object.fromEntries(
    Object.entries(counts).filter(
      (entry): entry is [string, number] => typeof entry[1] === "number",
    ),
  );
  const allKeys = Object.keys(numericCounts);
  if (allKeys.length === 0) return null;

  const knownKeys = new Set(CATEGORIES.flatMap((c) => c.keys));
  const extraKeys = allKeys.filter((k) => !knownKeys.has(k));

  const sections = CATEGORIES.map((cat) => {
    const orderedKeys =
      cat.id === "governance" ? [...cat.keys, ...extraKeys] : cat.keys;
    const items = orderedKeys
      .filter((k) => k in numericCounts)
      .map((k) => ({
        key: k,
        label: formatRecordName(k),
        count: numericCounts[k],
      }));
    return { id: cat.id, title: cat.title, items };
  }).filter((s) => s.items.length > 0);

  if (sections.length === 0) return null;

  return (
    <article className="panel ie-totals-panel">
      <div className="ie-totals-head">
        <h3>Operational record totals</h3>
        <p className="muted">
          Current database counts for this organization across all modules.
        </p>
      </div>

      <div className="ie-accordion-stack">
        {sections.map((section) => {
          const isOpen = expandedId === section.id;
          const triggerId = `ie-totals-trigger-${section.id}`;
          const panelId = `ie-totals-panel-${section.id}`;

          return (
            <section
              key={section.id}
              className={`ie-accordion-item${isOpen ? " is-open" : ""}`}
            >
              <button
                type="button"
                id={triggerId}
                className="ie-accordion-trigger"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() =>
                  setExpandedId((curr) =>
                    curr === section.id ? null : section.id,
                  )
                }
              >
                <span className="ie-accordion-title">{section.title}</span>
                <span className="ie-accordion-right">
                  <span className="ie-accordion-meta">
                    {section.items.length}{" "}
                    {section.items.length === 1 ? "record type" : "record types"}
                  </span>
                  <svg
                    className="ie-accordion-chevron"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </span>
              </button>

              {isOpen && (
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  className="ie-accordion-content"
                >
                  <div className="ie-record-grid">
                    {section.items.map((item) => (
                      <div className="ie-record-box" key={item.key}>
                        <span className="ie-record-name">{item.label}</span>
                        <strong className="ie-record-count">
                          {item.count.toLocaleString("en-IN")}
                        </strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </article>
  );
}
