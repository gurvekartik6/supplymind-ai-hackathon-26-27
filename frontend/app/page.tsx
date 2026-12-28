"use client";
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { locales, t, translated, localeStatus, ui, applyUiTranslations } from "./locales";
import { PlanningAssistantDashboard } from "./planning/PlanningDashboard";
import { PlanningForm } from "./planning/PlanningForm";
import {
  ApplicationHeader,
  PrimaryNavigation,
  SubNavBar,
} from "./components/AppShell";
import {
  EmptyState,
  EvidenceViewer,
  LoadingState,
  MetricTile,
  PageHeading,
  StatusIndicator,
} from "./components/ui";
import { OperationalRecordTotals } from "./components/OperationalRecordTotals";
import { CommunicationsWorkspace } from "./components/CommunicationsWorkspace";
type Row = Record<string, unknown>;
type Org = { id: string; name: string; role: string };
type Me = { id: string; name: string; organizations: Org[] };
type Field = {
  key: string;
  label: string;
  type?: string;
  options?: { value: string; label: string }[];
  optional?: boolean;
  initial?: string | number;
  min?: number;
  step?: number;
  maxLength?: number;
  placeholder?: string;
};
const sections: Record<string, string> = {
  dashboard: "Overview",
  reports: "Reports",
  notifications: "Notifications",
  orders: "Customer orders",
  customers: "Customers",
  inventory: "Stock overview",
  replenishment: "Replenishment",
  products: "Product catalog",
  warehouses: "Warehouses",
  manual_reservations: "Stock reservations",
  reservations: "Plan reservations",
  stock_movements: "Movement history",
  suppliers: "Suppliers",
  offers: "Supplier quotations",
  quote_requests: "Quotation requests",
  purchases: "Purchase orders",
  purchase_receipts: "Goods receipts",
  supplier_performance: "Supplier performance",
  shipments: "Shipments",
  shipment_schedules: "Scheduling",
  "transport-providers": "Transport providers",
  shipment_events: "Shipment history",
  route_matrices: "Route planning",
  copilot: "Planning assistant",
  integrated: "Integrated planning",
  disruptions: "Disruption monitor",
  twin: "Supply network",
  simulation_records: "Scenario history",
  twin_snapshots: "Network snapshots",
  knowledge: "Knowledge library",
  conversations: "Conversations",
  plans: "Recovery plans",
  operations: "Operational approvals",
  profile: "Account & organization",
  team: "Team access",
  business_rules: "Business policies",
  audit: "Audit history",
  workflow_jobs: "Workflow administration",
  agent_runs: "Analysis history",
  domain_events: "System events",
  readonlytools: "Analysis tools",
  actiontools: "Action tools",
  mcp: "Integration access",
  system_status: "System status",
  communications: "Communications & integrations",
};

const groups = [
  {
    key: "overview",
    label: "Overview",
    icon: "◫",
    pages: ["dashboard", "notifications"],
  },
  {
    key: "setup",
    label: "Getting started",
    icon: "○",
    pages: ["profile", "team"],
  },
  {
    key: "master",
    label: "Products & partners",
    icon: "▦",
    pages: ["products", "suppliers", "customers", "transport-providers"],
  },
  {
    key: "inventory",
    label: "Inventory",
    icon: "▤",
    pages: [
      "inventory",
      "warehouses",
      "replenishment",
      "manual_reservations",
      "stock_movements",
    ],
  },
  {
    key: "orders",
    label: "Orders",
    icon: "▤",
    pages: ["orders", "disruptions"],
  },
  {
    key: "procurement",
    label: "Procurement",
    icon: "⇄",
    pages: [
      "offers",
      "quote_requests",
      "purchases",
      "purchase_receipts",
      "supplier_performance",
    ],
  },
  {
    key: "planning",
    label: "AI planning",
    icon: "◇",
    pages: [
      "copilot",
      "integrated",
      "workflow_jobs",
      "agent_runs",
      "knowledge",
      "conversations",
    ],
  },
  {
    key: "communications",
    label: "Communications",
    icon: "✉",
    pages: ["communications"],
  },
  {
    key: "approvals",
    label: "Approvals",
    icon: "✓",
    pages: ["plans", "operations"],
  },
  {
    key: "logistics",
    label: "Logistics",
    icon: "↗",
    pages: [
      "shipments",
      "shipment_schedules",
      "shipment_events",
      "route_matrices",
    ],
  },
  {
    key: "analytics",
    label: "Analytics",
    icon: "◫",
    pages: ["reports"],
  },
  {
    key: "settings",
    label: "Administration",
    icon: "⚙",
    pages: [
      "business_rules",
      "audit",
      "domain_events",
      "tools",
      "readonlytools",
      "actiontools",
      "mcp",
      "system_status",
    ],
  },
];

const workflowSteps = [
  ["profile", "Organization & budget"],
  ["team", "Invite approver"],
  ["products", "Create product"],
  ["warehouses", "Create warehouse"],
  ["inventory", "Record stock"],
  ["suppliers", "Create supplier"],
  ["offers", "Add quotation"],
  ["customers", "Create customer"],
  ["transport-providers", "Add carrier"],
  ["orders", "Create order"],
  ["disruptions", "Detect shortage"],
  ["copilot", "Run AI analysis"],
  ["integrated", "Compare recovery options"],
  ["plans", "Review & execute proposal"],
  ["notifications", "Review notifications"],
  ["workflow_jobs", "Run queued workflows"],
  ["reports", "Review reports"],
  ["audit", "Review audit history"],
];
const pagingConfig: Record<string, { sort: string[]; filter: string[] }> = {
  products: { sort: ["name", "sku"], filter: [] },
  suppliers: { sort: ["name"], filter: ["ACTIVE", "INACTIVE"] },
  customers: { sort: ["name", "code"], filter: ["ACTIVE", "INACTIVE"] },
  inventory: { sort: ["quantity"], filter: [] },
  offers: { sort: ["price_paise", "lead_days"], filter: [] },
  orders: {
    sort: ["quantity", "status"],
    filter: ["OPEN", "RECOVERY_PLANNED", "DELIVERED"],
  },
};
type RecordQuery = {
  q: string;
  sort: string;
  descending: boolean;
  status: string;
  offset: number;
};
const initialQuery: RecordQuery = {
  q: "",
  sort: "id",
  descending: false,
  status: "",
  offset: 0,
};
const technical = new Set([
  "workflow_jobs",
  "domain_events",
  "tools",
  "readonlytools",
  "actiontools",
  "mcp",
  "system_status",
]);
const metricDefs = [
  ["open_orders", "Open orders", "orders", "Orders awaiting fulfillment"],
  ["available_units", "Available stock", "inventory", "Unreserved units"],
  [
    "open_disruptions",
    "Active disruptions",
    "disruptions",
    "Issues requiring attention",
  ],
  [
    "pending_approvals",
    "Pending approvals",
    "plans",
    "Plans and operations awaiting review",
  ],
  [
    "active_shipments",
    "Active shipments",
    "shipments",
    "Planned, in transit or delayed",
  ],
  [
    "available_budget_paise",
    "Available budget",
    "reports",
    "Uncommitted internal budget",
  ],
];
const onboarding = [
  ["products", "Add products", "Create your catalog and SKUs."],
  ["warehouses", "Set up warehouses", "Register storage locations."],
  ["inventory", "Record inventory", "Enter your opening stock levels."],
  ["suppliers", "Add suppliers", "Record supplier and quotation details."],
  [
    "customers",
    "Add customers",
    "Create customer records before entering orders.",
  ],
  [
    "orders",
    "Create customer orders",
    "Enter quantities and delivery deadlines.",
  ],
];
const human = (value: string) =>
  value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
const isRecord = (x: unknown): x is Row =>
  !!x && typeof x === "object" && !Array.isArray(x);
const text = (x: unknown) =>
  x == null ? "—" : typeof x === "object" ? JSON.stringify(x) : String(x);
const rupees = (x: unknown) =>
  new Intl.NumberFormat(
    typeof document !== "undefined"
      ? document.documentElement.lang || "en-IN"
      : "en-IN",
    { style: "currency", currency: "INR" },
  ).format(Number(x) / 100);
class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly requestId: string | null = null,
  ) {
    super(requestId ? message + " (Request ID: " + requestId + ")" : message);
  }
}
let readiness: Promise<void> | null = null;
let lastResponse = 0;
const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));
async function timedFetch(path: string, options: RequestInit, ms: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const response = await fetch("/api/v1" + path, {
      ...options,
      signal: controller.signal,
    });
    const raw = await response.text();
    return { response, raw };
  } finally {
    clearTimeout(timer);
  }
}
async function ensureReady() {
  // Run only when the user opens or uses the application, not as a keep-alive.
  if (Date.now() - lastResponse < 120000) return;
  if (!readiness)
    readiness = (async () => {
      const deadline = Date.now() + 110000;
      do {
        try {
          const { response, raw } = await timedFetch(
            "/health/ready",
            { cache: "no-store", credentials: "same-origin" },
            Math.min(12000, Math.max(1, deadline - Date.now())),
          );
          if (response.ok && JSON.parse(raw).status === "ready") {
            lastResponse = Date.now();
            return;
          }
        } catch {}
        if (Date.now() < deadline)
          await wait(Math.min(1500, deadline - Date.now()));
      } while (Date.now() < deadline);
      throw new ApiError(
        "Backend is not ready. It may be starting or unable to reach its database. No operation was submitted. Retry when the service is available.",
        503,
      );
    })().finally(() => {
      readiness = null;
    });
  await readiness;
}
async function api(path: string, data?: unknown) {
  await ensureReady();
  const write = data !== undefined;
  let result: { response: Response; raw: string };
  try {
    result = await timedFetch(
      path,
      {
        method: write ? "POST" : "GET",
        headers: {
          "Content-Type": "application/json",
          "X-SupplyMind-Request": "1",
        },
        credentials: "same-origin",
        cache: "no-store",
        body: write ? JSON.stringify(data) : undefined,
      },
      /copilot|integrated-planning|digital-simulations|portfolio|knowledge|action-tools|localization/.test(
        path,
      )
        ? 90000
        : 45000,
    );
  } catch (e) {
    lastResponse = 0;
    const timed =
      e instanceof Error &&
      (e.name === "AbortError" || e.name === "TimeoutError");
    throw new ApiError(
      timed
        ? write
          ? "The request timed out. Check whether the operation completed before retrying."
          : "The backend did not respond in time. Try refreshing."
        : write
          ? "Connection interrupted. Check whether the operation completed before retrying."
          : "Cannot reach the backend. Check your connection and try again.",
      timed ? 504 : 503,
    );
  }
  const { response: res, raw } = result;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    lastResponse = 0;
    throw new ApiError(
      write
        ? "The service returned an unexpected response. Check whether the operation completed before retrying."
        : "The backend is starting or unavailable. Please retry.",
      res.status >= 400 ? res.status : 503,
    );
  }
  if (res.status >= 500) lastResponse = 0;
  else lastResponse = Date.now();
  if (!res.ok) {
    const detail = isRecord(value) ? value.detail : null;
    throw new ApiError(
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail.map((x) => (isRecord(x) ? text(x.msg) : text(x))).join("; ")
          : "Request failed",
      res.status,
      res.headers.get("X-Request-ID"),
    );
  }
  return value;
}
function Form({
  fields,
  label,
  onSubmit,
  busy,
  locale = "en",
}: {
  fields: Field[];
  label: string;
  onSubmit: (d: Row) => Promise<void>;
  busy: boolean;
  locale?: string;
}) {
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const values: Row = {};
    for (const f of fields) {
      const v = String(data.get(f.key) ?? "");
      if (f.optional && !v) continue;
      values[f.key] = f.type === "number" ? Number(v) : v;
    }
    await onSubmit(values);
  }
  return (
    <form className="form" onSubmit={submit}>
      {fields.map((f) => (
        <label key={f.key}>
          {ui(locale, f.label)}
          {f.options ? (
            <select
              aria-label={ui(locale, f.label)}
              name={f.key}
              required={!f.optional}
              defaultValue={f.initial ?? ""}
            >
              <option value="" disabled={!f.optional}>
                {ui(
                  locale,
                  f.options.length ? "Select…" : "No records available",
                )}
              </option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ) : f.type === "textarea" ? (
            <textarea
              aria-label={ui(locale, f.label)}
              name={f.key}
              required={!f.optional}
              defaultValue={f.initial}
            />
          ) : (
            <input
              aria-label={ui(locale, f.label)}
              name={f.key}
              type={f.type ?? "text"}
              required={!f.optional}
              defaultValue={f.initial}
              min={f.type === "number" ? (f.min ?? 0) : undefined}
              step={f.type === "number" ? (f.step ?? 1) : undefined}
              maxLength={f.maxLength}
              placeholder={f.placeholder}
            />
          )}
        </label>
      ))}
      {fields.some((f) => !f.optional && f.options && !f.options.length) && (
        <p className="form-hint">
          Complete the required records in the related section before
          continuing.
        </p>
      )}
      <button
        type="submit"
        disabled={
          busy ||
          fields.some((f) => !f.optional && f.options && !f.options.length)
        }
        aria-busy={busy}
      >
        {busy
          ? ui(locale, label) + " · " + t(locale, "loading")
          : ui(locale, label)}
      </button>
    </form>
  );
}
function Table({
  rows,
  serverPaged = false,
}: {
  rows: Row[];
  serverPaged?: boolean;
}) {
  const [q, setQ] = useState("");
  const [p, setP] = useState(0);
  const filtered = serverPaged
    ? rows
    : rows.filter((r) =>
        JSON.stringify(r).toLowerCase().includes(q.toLowerCase()),
      );
  const max = Math.max(0, Math.ceil(filtered.length / 25) - 1);
  const shown = serverPaged
    ? filtered
    : filtered.slice(Math.min(p, max) * 25, Math.min(p, max) * 25 + 25);
  if (!rows.length) return <EmptyState message="No records yet." />;
  const allKeys = Object.keys(rows[0]).filter(
    (k) => k !== "org_id" && k !== "token_hash",
  );
  const preferred = allKeys
    .filter(
      (k) => k !== "id" && !k.endsWith("_id") && typeof rows[0][k] !== "object",
    )
    .slice(0, 8);
  const keys =
    allKeys.includes("product") && allKeys.includes("warehouse")
      ? ["product", "warehouse", "quantity", "reserved", "available"]
      : preferred.length
        ? preferred
        : allKeys.filter((k) => k !== "id").slice(0, 5);
  const numericCol = (k: string) =>
    k.endsWith("_paise") ||
    rows.some((r) => typeof r[k] === "number");
  return (
    <>
      {!serverPaged && (
        <div className="ie-table-toolbar">
          <input
            aria-label="Search records"
            placeholder="Search loaded records"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setP(0);
            }}
          />
          <div className="ie-table-pager">
            <button
              type="button"
              className="secondary ie-btn-compact"
              disabled={p === 0}
              onClick={() => setP((v) => Math.max(0, v - 1))}
            >
              Previous
            </button>
            <span className="ie-table-count">
              {Math.min(p, max) + 1}/{max + 1} · {filtered.length} records
            </span>
            <button
              type="button"
              className="secondary ie-btn-compact"
              disabled={p >= max}
              onClick={() => setP((v) => v + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}
      <div className="table">
        <table>
          <thead>
            <tr>
              {keys.map((k) => (
                <th key={k} className={numericCol(k) ? "ie-num" : undefined}>
                  {human(k)}
                </th>
              ))}
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r, i) => (
              <tr key={String(r.id ?? i)}>
                {keys.map((k) => (
                  <td key={k} className={numericCol(k) ? "ie-num" : undefined}>
                    {k.endsWith("_paise")
                      ? rupees(r[k])
                      : typeof r[k] === "boolean"
                        ? r[k]
                          ? "Yes"
                          : "No"
                        : k === "status"
                          ? <StatusIndicator label={human(text(r[k]).toLowerCase())} />
                          : k === "kind"
                            ? human(text(r[k]).toLowerCase())
                            : typeof r[k] === "object" && r[k] !== null
                              ? "See details"
                              : text(r[k])}
                  </td>
                ))}
                <td>
                  <Evidence
                    data={Object.fromEntries(allKeys.map((k) => [k, r[k]]))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
function PortfolioPanel({
  orders,
  warehouses,
  suppliers,
  carriers,
  busy,
  planning,
  onAnalyze,
  onScenario,
  onPropose,
}: {
  orders: Row[];
  warehouses: Row[];
  suppliers: Row[];
  carriers: Row[];
  busy: boolean;
  planning: boolean;
  onAnalyze: (ids: string[]) => Promise<Row>;
  onScenario: (data: Row) => Promise<Row>;
  onPropose: (ids: string[], fingerprint: string) => Promise<void>;
}) {
  const [ids, setIds] = useState<string[]>([]),
    [result, setResult] = useState<Row | null>(null);
  return (
    <article className="panel">
      <h3>Multi-order recovery portfolio</h3>
      <p className="muted">
        Shared capacity and budget for two to twenty selected open orders.
        Scenario controls do not change business records.
      </p>
      <form
        className="form"
        onSubmit={async (e) => {
          e.preventDefault();
          const submitter = (e.nativeEvent as SubmitEvent).submitter;
          const d = Object.fromEntries(new FormData(e.currentTarget));
          if (submitter?.getAttribute("value") === "scenario") {
            const input: Row = {
              order_ids: ids,
              objective: "cost",
              supplier_delay_days: Number(d.supplier_delay_days),
              transport_delay_days: Number(d.transport_delay_days),
              demand_percent: Number(d.demand_percent),
            };
            for (const k of [
              "disabled_warehouse_id",
              "disabled_supplier_id",
              "disabled_carrier_id",
            ])
              if (d[k]) input[k] = d[k];
            setResult(await onScenario(input));
          } else setResult(await onAnalyze(ids));
        }}
      >
        {orders
          .filter((o) => o.status === "OPEN")
          .map((o) => (
            <label key={String(o.id)}>
              <input
                type="checkbox"
                checked={ids.includes(String(o.id))}
                disabled={busy}
                onChange={(e) => {
                  setResult(null);
                  setIds((old) =>
                    e.target.checked
                      ? [...old, String(o.id)]
                      : old.filter((v) => v !== String(o.id)),
                  );
                }}
              />
              {text(o.customer)} · {text(o.quantity)} units
            </label>
          ))}
        {[
          {
            name: "disabled_warehouse_id",
            label: "Unavailable warehouse",
            items: warehouses,
          },
          {
            name: "disabled_supplier_id",
            label: "Unavailable supplier",
            items: suppliers,
          },
          {
            name: "disabled_carrier_id",
            label: "Unavailable carrier",
            items: carriers,
          },
        ].map((f) => (
          <label key={f.name}>
            {f.label}
            <select name={f.name}>
              <option value="">No outage</option>
              {f.items.map((r) => (
                <option key={String(r.id)} value={String(r.id)}>
                  {text(r.name)}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Supplier delay days
          <input
            name="supplier_delay_days"
            type="number"
            min="0"
            max="365"
            defaultValue="0"
            required
          />
        </label>
        <label>
          Transport delay days
          <input
            name="transport_delay_days"
            type="number"
            min="0"
            max="365"
            defaultValue="0"
            required
          />
        </label>
        <label>
          Demand percent
          <input
            name="demand_percent"
            type="number"
            min="100"
            max="200"
            defaultValue="100"
            required
          />
        </label>
        <div className="actions">
          <button
            type="submit"
            value="optimize"
            disabled={busy || ids.length < 2 || ids.length > 20}
          >
            Optimize selected orders
          </button>
          <button
            type="submit"
            value="scenario"
            disabled={busy || ids.length < 2 || ids.length > 20}
          >
            Compare disruption scenario
          </button>
        </div>
      </form>
      {result && (
        <>
          {isRecord(result.baseline) && isRecord(result.scenario) ? (
            <>
              <h4>Isolated portfolio scenario</h4>
              <Table
                rows={["baseline", "scenario"].map((k) => {
                  const v = result[k] as Row;
                  return {
                    case: k,
                    status: v.status,
                    demand_units: v.demand_units,
                    total_cost_paise: v.total_cost_paise,
                    max_arrival_days: v.max_arrival_days,
                  };
                })}
              />
              <p>{text(result.recommendation)}</p>
            </>
          ) : (
            <>
              <h4>{human(text(result.status).toLowerCase())}</h4>
              <p>{text(result.reason ?? result.scope)}</p>
              {Array.isArray(result.plans) && (
                <>
                  <p>Total internal cost: {rupees(result.total_cost_paise)}</p>
                  <Table
                    rows={result.plans.filter(isRecord).map((p) => {
                      const c = isRecord(p.candidate) ? p.candidate : {};
                      return {
                        customer: p.customer,
                        carrier: c.carrier,
                        arrival_days: c.arrival_days,
                        total_cost_paise: c.total_cost_paise,
                      };
                    })}
                  />
                  {planning && (
                    <button type="button"
                      disabled={busy}
                      onClick={() =>
                        void onPropose(ids, String(result.source_fingerprint))
                      }
                    >
                      Request portfolio approval
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
    </article>
  );
}
function AnalysisEvidence({ run }: { run: Row }) {
  return <PlanningAssistantDashboard key={String(run.id ?? "")} run={run} />;
}
function Network({ data }: { data: Row }) {
  const [selected, setSelected] = useState("");
  const nodes = data.nodes as Row[],
    edges = data.edges as Row[];
  const visible = edges.filter(
    (e) => !selected || e.source === selected || e.target === selected,
  );
  const ids = new Set(
    visible.flatMap((e) => [String(e.source), String(e.target)]),
  );
  if (selected) ids.add(selected);
  const subset = nodes
    .filter((n) => !selected || ids.has(String(n.id)))
    .slice(0, 80);
  const types = [
    "supplier",
    "warehouse",
    "product",
    "order",
    "shipment",
    "carrier",
  ];
  const positions = new Map<string, { x: number; y: number }>();
  types.forEach((kind, index) => {
    const items = subset.filter((n) => n.kind === kind);
    items.forEach((n, i) =>
      positions.set(String(n.id), {
        x: 105 + index * 195,
        y: 45 + ((i + 1) * 470) / (items.length + 1),
      }),
    );
  });
  const labels = new Map(nodes.map((n) => [n.id, n.label]));
  return (
    <article className="panel">
      <h3>Recorded supply network</h3>
      <p>
        {nodes.length} nodes · {edges.length} relationships. Select a node to
        focus the view.
      </p>
      <label>
        Focus network
        <select
          aria-label="Filter network by node"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">All relationships</option>
          {nodes.map((n) => (
            <option key={String(n.id)} value={String(n.id)}>
              {human(text(n.kind))} · {text(n.label)}
            </option>
          ))}
        </select>
      </label>
      <div className="table">
        <svg
          className="network"
          viewBox="0 0 1200 550"
          role="img"
          aria-label="Recorded supplier, product, order and shipment relationships"
        >
          {visible.map((e, i) => {
            const a = positions.get(String(e.source)),
              b = positions.get(String(e.target));
            return a && b ? (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#9ab8b8"
                strokeWidth="2"
              />
            ) : null;
          })}
          {subset.map((n) => {
            const p = positions.get(String(n.id));
            return p ? (
              <g key={String(n.id)}>
                <rect
                  x={p.x - 90}
                  y={p.y - 15}
                  width="180"
                  height="30"
                  rx="6"
                  fill="#e4f3ef"
                  stroke="#087f75"
                />
                <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize="11">
                  {String(n.label).slice(0, 26)}
                  <title>{text(n.label)}</title>
                </text>
              </g>
            ) : null;
          })}
        </svg>
      </div>
      {subset.length < nodes.length && !selected && (
        <p className="muted">
          Diagram limited to 80 nodes; use the selector or relationship table
          for the remaining records.
        </p>
      )}
      <Table
        rows={visible.map((e) => ({
          from: labels.get(e.source),
          to: labels.get(e.target),
          relationship: e.kind,
          ...Object.fromEntries(
            Object.entries(e).filter(
              ([k]) => !["source", "target", "kind"].includes(k),
            ),
          ),
        }))}
      />
    </article>
  );
}
function ScenarioComparison({ data }: { data: Row }) {
  return (
    <article className="panel">
      <h3>Scenario comparison</h3>
      {["baseline", "scenario"].map((k) => {
        const v = data[k];
        if (!isRecord(v)) return null;
        const demand =
          Number(v.fulfilled_by_deadline) + Number(v.unfulfilled_by_deadline);
        return (
          <section key={k}>
            <h4>{k === "baseline" ? "Baseline" : "Changed conditions"}</h4>
            <progress
              aria-label={k + " on-time units"}
              value={Number(v.fulfilled_by_deadline)}
              max={Math.max(1, demand)}
            />
            <p>
              {text(v.fulfilled_by_deadline)} of {demand} units on time ·{" "}
              {rupees(v.procurement_cost_paise)} procurement ·{" "}
              {text(v.solver_status)}
            </p>
          </section>
        );
      })}
    </article>
  );
}
function RouteEditor({
  busy,
  onSave,
}: {
  busy: boolean;
  onSave: (data: Row) => Promise<void>;
}) {
  const [n, setN] = useState(2);
  const input = (
    name: string,
    label: string,
    type = "text",
    min = 0,
    max = 10000000,
  ) => (
    <label key={name}>
      {label}
      <input
        name={name}
        aria-label={label}
        type={type}
        required
        min={type === "number" ? min : undefined}
        max={type === "number" ? max : undefined}
        step={type === "number" ? 1 : undefined}
        maxLength={type === "text" ? 120 : undefined}
      />
    </label>
  );
  return (
    <article className="panel">
      <h3>Create route matrix</h3>
      <p className="muted">
        Enter measured travel minutes in each direction. The first stop is the
        depot; no live route estimates are assumed.
      </p>
      <label>
        Number of stops
        <select
          aria-label="Number of stops"
          value={n}
          disabled={busy}
          onChange={(e) => setN(Number(e.target.value))}
        >
          {Array.from({ length: 11 }, (_, i) => (
            <option key={i + 2} value={i + 2}>
              {i + 2}
            </option>
          ))}
        </select>
      </label>
      <form
        className="matrix-editor"
        key={n}
        onSubmit={async (e) => {
          e.preventDefault();
          const d = new FormData(e.currentTarget);
          await onSave({
            name: d.get("name"),
            vehicle_capacity: Number(d.get("vehicle_capacity")),
            deadline_minutes: Number(d.get("deadline_minutes")),
            stops: Array.from({ length: n }, (_, i) =>
              String(d.get("stop_" + i)).trim(),
            ),
            demands: Array.from({ length: n }, (_, i) =>
              i === 0 ? 0 : Number(d.get("demand_" + i)),
            ),
            minutes: Array.from({ length: n }, (_, i) =>
              Array.from({ length: n }, (_, j) =>
                i === j ? 0 : Number(d.get("m_" + i + "_" + j)),
              ),
            ),
          });
        }}
      >
        <div className="form">
          {input("name", "Matrix name")}
          {input("vehicle_capacity", "Vehicle capacity", "number", 1)}
          {input("deadline_minutes", "Deadline minutes", "number", 1)}
          {Array.from({ length: n }, (_, i) => (
            <div key={i}>
              {input(
                "stop_" + i,
                i === 0 ? "Depot name" : "Stop " + (i + 1) + " name",
              )}
              {i > 0 &&
                input("demand_" + i, "Stop " + (i + 1) + " demand", "number")}
            </div>
          ))}
        </div>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>From / To</th>
                {Array.from({ length: n }, (_, i) => (
                  <th key={i}>{i === 0 ? "Depot" : "Stop " + (i + 1)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: n }, (_, i) => (
                <tr key={i}>
                  <th>{i === 0 ? "Depot" : "Stop " + (i + 1)}</th>
                  {Array.from({ length: n }, (_, j) => (
                    <td key={j}>
                      {i === j ? (
                        "0"
                      ) : (
                        <input
                          required
                          type="number"
                          min="1"
                          max="1000000"
                          step="1"
                          name={"m_" + i + "_" + j}
                          aria-label={
                            "Travel minutes " + (i + 1) + " to " + (j + 1)
                          }
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button type="submit" disabled={busy}>Save route matrix</button>
      </form>
    </article>
  );
}
const toolRecordKinds: Record<string, string> = {
  run_id: "agent_runs",
  plan_id: "plans",
  operation_id: "operations",
  offer_id: "offers",
  order_id: "orders",
  stock_id: "inventory",
  reservation_id: "manual_reservations",
  supplier_id: "suppliers",
  product_id: "products",
  shipment_id: "shipments",
  provider_id: "transport-providers",
  disabled_offer_id: "offers",
  disabled_warehouse_id: "warehouses",
  recipient_id: "team",
};
const toolFieldLabels: Record<string, string> = {
  run_id: "Analysis run",
  plan_id: "Recovery plan",
  operation_id: "Approved operation",
  offer_id: "Supplier quotation",
  order_id: "Customer order",
  stock_id: "Inventory record",
  reservation_id: "Stock reservation",
  supplier_id: "Supplier",
  product_id: "Product",
  shipment_id: "Shipment",
  provider_id: "Transport provider",
  disabled_offer_id: "Unavailable supplier quotation",
  disabled_warehouse_id: "Unavailable warehouse",
  recipient_id: "Team member",
  budget_paise: "Budget (₹)",
};
function toolFields(action: Row, lookup: Record<string, Row[]>): Field[] {
  const schema = isRecord(action.input_schema) ? action.input_schema : {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  const props = isRecord(schema.properties) ? schema.properties : {};
  const operations: Record<string, string[]> = {
    transfer_inventory: ["TRANSFER"],
    receive_inventory: ["RECEIPT", "PURCHASE_RECEIPT", "STANDALONE_RECEIPT"],
    submit_purchase_order: ["PROCUREMENT_DRAFT"],
    cancel_purchase_order: ["PROCUREMENT_DRAFT"],
    update_shipment_status: ["SHIPMENT_STATUS"],
    reschedule_shipment: ["SHIPMENT_SCHEDULE"],
  };
  const name = String(action.name);
  const fields: Field[] = [];
  for (const [key, raw] of Object.entries(props)) {
    if (key === "request_key" || !isRecord(raw)) continue;
    const def =
      (Array.isArray(raw.anyOf)
        ? raw.anyOf.find((x) => isRecord(x) && x.type !== "null")
        : null) ?? raw;
    const label = toolFieldLabels[key] ?? human(key);
    const optional = !required.includes(key);
    if (toolRecordKinds[key]) {
      const choices = (lookup[toolRecordKinds[key]] ?? []).filter((r) => {
        if (key === "operation_id") {
          if (!operations[name]?.includes(String(r.kind))) return false;
          return name === "cancel_purchase_order"
            ? ["AWAITING_APPROVAL", "APPROVED", "STALE", "EXPIRED"].includes(
                String(r.status),
              )
            : r.status === "APPROVED";
        }
        if (key === "run_id") return r.status === "COMPLETED";
        if (key === "plan_id" && name === "execute_recovery_plan")
          return r.status === "APPROVED";
        if (key === "plan_id" && name === "create_shipment")
          return r.status === "VERIFIED";
        if (key === "reservation_id") return r.status === "ACTIVE";
        return true;
      });
      fields.push({
        key,
        label,
        optional,
        options: choices.map((r) => {
          let display = text(
            r.name ?? r.customer ?? r.title ?? r.kind ?? r.status ?? r.id,
          );
          if (key === "stock_id")
            display =
              text(
                lookup.products?.find((x) => x.id === r.product_id)?.name ??
                  "Product",
              ) +
              " · " +
              text(
                lookup.warehouses?.find((x) => x.id === r.warehouse_id)?.name ??
                  "Warehouse",
              ) +
              " · " +
              (Number(r.quantity) - Number(r.reserved)) +
              " available";
          if (key === "offer_id" || key === "disabled_offer_id")
            display =
              text(
                lookup.suppliers?.find((x) => x.id === r.supplier_id)?.name ??
                  "Supplier",
              ) +
              " · " +
              text(
                lookup.products?.find((x) => x.id === r.product_id)?.name ??
                  "Product",
              ) +
              " · " +
              rupees(r.price_paise);
          return {
            value: String(key === "recipient_id" ? r.user_id : r.id),
            label:
              display +
              (r.status ? " · " + text(r.status) : "") +
              " · " +
              String(r.id ?? r.user_id).slice(0, 8),
          };
        }),
      });
    } else if (Array.isArray(def.enum))
      fields.push({
        key,
        label,
        optional,
        options: def.enum.map((v: unknown) => ({
          value: String(v),
          label: human(String(v).toLowerCase()),
        })),
      });
    else if (def.type === "string")
      fields.push({
        key,
        label,
        optional,
        maxLength:
          typeof def.maxLength === "number" ? def.maxLength : undefined,
        initial: typeof raw.default === "string" ? raw.default : undefined,
      });
    else if (def.type === "integer" || def.type === "number") {
      const min = Number(
        def.minimum ??
          (typeof def.exclusiveMinimum === "number"
            ? def.exclusiveMinimum + 1
            : 0),
      );
      fields.push({
        key,
        label,
        optional,
        type: "number",
        min: key === "budget_paise" ? min / 100 : min,
        step: key === "budget_paise" ? 0.01 : 1,
        initial: typeof raw.default === "number" ? raw.default : undefined,
      });
    }
  }
  return fields;
}
function KnowledgePdfUpload({
  busy,
  onUpload,
}: {
  busy: boolean;
  onUpload: (data: Row) => Promise<void>;
}) {
  return (
    <form
      className="form"
      onSubmit={async (e) => {
        e.preventDefault();
        const file = new FormData(e.currentTarget).get("file");
        if (!(file instanceof File) || !file.size || file.size > 2097152) {
          await onUpload({ invalid: true });
          return;
        }
        const bytes = new Uint8Array(await file.arrayBuffer());
        let binary = "";
        for (let i = 0; i < bytes.length; i += 8192)
          binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
        await onUpload({
          title: file.name.slice(0, 200),
          content_base64: btoa(binary),
        });
      }}
    >
      <label>
        Text PDF (up to 2 MB)
        <input
          aria-label="PDF file"
          name="file"
          type="file"
          accept=".pdf,application/pdf"
          required
        />
      </label>
      <button type="submit" disabled={busy}>Upload PDF</button>
    </form>
  );
}
function Evidence({ data }: { data: unknown }) {
  return <EvidenceViewer data={data} label="View details" />;
}
const opts = (rows: Row[], label = "name") =>
  rows.map((r) => ({ value: String(r.id), label: text(r[label] ?? r.id) }));
export default function Home() {
  const [me, setMe] = useState<Me | null>(null),
    [org, setOrg] = useState<Org | null>(null),
    [page, setPage] = useState("dashboard"),
    [locale, setLocale] = useState("en"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [records, setRecords] = useState<Row[]>([]),
    [dashboard, setDashboard] = useState<Row | null>(null),
    [lookup, setLookup] = useState<Record<string, Row[]>>({}),
    [result, setResult] = useState<unknown>(null);
  const [query, setQuery] = useState<RecordQuery>(initialQuery),
    [total, setTotal] = useState(0);
  const [, setTranslationVersion] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const identityRequest = useRef(0);
  const loadGeneration = useRef(0);
  const root = org ? "/organizations/" + encodeURIComponent(org.id) : "";
  const role = org?.role ?? "",
    logistics = ["admin", "manager", "logistics"].includes(role),
    planning = ["admin", "manager", "procurement"].includes(role),
    warehouse = ["admin", "manager", "warehouse"].includes(role),
    finance = ["admin", "finance"].includes(role);
  const allowed = (k: string) =>
    k in sections &&
    (!technical.has(k) || role === "admin") &&
    (k !== "communications" || ["admin", "manager", "auditor"].includes(role)) &&
    (k !== "audit" || ["admin", "manager", "auditor"].includes(role)) &&
    (k !== "team" || ["admin", "manager"].includes(role));
  const activeGroup = groups.find((g) => g.pages.includes(page)) ?? groups[0];
  const navigate = (k: string) => {
    setMenuOpen(false);
    if (!allowed(k) || k === page) return;
    setRecords([]);
    setResult(null);
    setQuery(initialQuery);
    setTotal(0);
    setPage(k);
  };
  const jump = (k: string, label: string) => (
    <button
      type="button"
      className="text-button"
      disabled={busy}
      onClick={() => navigate(k)}
    >
      {ui(locale, label)}
    </button>
  );
  async function perform(fn: () => Promise<void>) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      if (e instanceof ApiError && e.status === 401 && me) {
        identityRequest.current++;
        loadGeneration.current++;
        setMe(null);
        setOrg(null);
        setRecords([]);
        setLookup({});
        setDashboard(null);
        setResult(null);
        setPage("dashboard");
        setError("Your session expired. Sign in again to continue.");
      } else setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }
  async function identity(requireSession = false) {
    const request = ++identityRequest.current;
    try {
      const user = (await api("/auth/me")) as Me;
      if (request !== identityRequest.current) return;
      setMe(user);
      setOrg(
        (old) =>
          user.organizations.find((o) => o.id === old?.id) ??
          user.organizations[0] ??
          null,
      );
    } catch (e) {
      if (request !== identityRequest.current) return;
      if (!(e instanceof ApiError) || e.status !== 401) throw e;
      setMe(null);
      setOrg(null);
      if (requireSession)
        throw Error(
          "Credentials accepted, but the session could not be restored. Check the application URL and browser cookie settings.",
        );
    }
  }
  useEffect(() => {
    const authError = new URLSearchParams(window.location.search).get("auth_error");
    if (authError === "google_not_configured") {
      setError("Google sign-in is not configured yet. Use email and password or configure the provider.");
      window.history.replaceState({}, "", window.location.pathname);
    } else if (authError === "google_signin_failed") {
      setError("Google sign-in could not be completed. Please try again.");
      window.history.replaceState({}, "", window.location.pathname);
    }
    let active = true;
    void identity()
      .catch((e) => {
        if (active)
          setError(e instanceof Error ? e.message : "Session check failed");
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    const saved = localStorage.getItem("supplymind-locale");
    if (saved && locales.some((x) => x[0] === saved)) setLocale(saved);
    return () => {
      active = false;
      identityRequest.current++;
    };
  }, []);
  useEffect(() => {
    const cached = localStorage.getItem("supplymind-ui-translations:" + locale);
    if (cached) {
      try {
        const parsed: unknown = JSON.parse(cached);
        if (isRecord(parsed) && Object.values(parsed).every((value) => typeof value === "string")) {
          applyUiTranslations(locale, parsed as Record<string, string>);
          setTranslationVersion((version) => version + 1);
        }
      } catch {
        localStorage.removeItem("supplymind-ui-translations:" + locale);
      }
    }
  }, [locale]);
  useEffect(() => {
    const direction = ["ur", "ks", "sd"].includes(locale) ? "rtl" : "ltr";
    document.documentElement.lang = locale;
    document.documentElement.dir = direction;
    localStorage.setItem("supplymind-locale", locale);
    const secureCookie = window.location.protocol === "https:" ? "; Secure" : "";
    document.cookie =
      "supplymind-locale=" + encodeURIComponent(locale) +
      "; Path=/; Max-Age=31536000; SameSite=Lax" + secureCookie;
  }, [locale]);
  async function load() {
    if (!org) return;
    const generation = ++loadGeneration.current;
    const current = () => generation === loadGeneration.current;
    const apply = <T,>(setter: (value: T) => void, value: T) => {
      if (current()) setter(value);
    };
    apply(setResult, null);
    if (page === "communications") {
      apply(setRecords, []);
      apply(setLookup, {});
      return;
    }
    if (page === "communications") {
    body = <CommunicationsWorkspace root={root} request={api} busy={busy} onNotice={setNotice} />;
  } else if (page === "dashboard") {
      apply(setDashboard, (await api(root + "/dashboard")) as Row);
      return;
    }
    const byPage: Record<string, string[]> = {
      products: [],
      suppliers: [],
      customers: [],
      inventory: ["products", "warehouses"],
      offers: ["products", "suppliers"],
      orders: ["customers", "products"],
      warehouses: ["inventory"],
      replenishment: [],
      reports: [],
      profile: [],
      team: [],
      mcp: [],
      system_status: [],
      notifications: [],
      audit: [],
      copilot: ["orders"],
      integrated: [
        "orders",
        "offers",
        "suppliers",
        "products",
        "warehouses",
        "transport-providers",
      ],
      twin: ["orders", "warehouses", "offers", "twin_snapshots"],
      knowledge: [],
      conversations: ["orders"],
      readonlytools: ["orders", "warehouses", "suppliers"],
      quote_requests: ["suppliers", "products", "offers"],
      actiontools: [
        "agent_runs",
        "plans",
        "operations",
        "offers",
        "orders",
        "inventory",
        "manual_reservations",
        "suppliers",
        "products",
        "shipments",
        "transport-providers",
        "warehouses",
      ],
    };
    const lookupKeys = ["disruptions", "business_rules"].includes(page)
      ? []
      : (byPage[page] ?? [
          "products",
          "warehouses",
          "suppliers",
          "customers",
          "orders",
          "inventory",
          "offers",
          "shipments",
          "transport-providers",
          "purchases",
          "operations",
        ]);
    const values = await Promise.all(
      lookupKeys.map((k) => api(root + "/records/" + k)),
    );
    const standalone =
      page === "operations" || page === "purchases"
        ? ((await api(root + "/standalone-purchases")) as Row[])
        : [];
    const team =
      page === "actiontools"
        ? ((await api(root + "/team-members")) as Row[])
        : [];
    apply(setLookup, {
      ...Object.fromEntries(lookupKeys.map((k, i) => [k, values[i] as Row[]])),
      standalone,
      team,
    });
    if (
      page === "copilot" ||
      page === "integrated" ||
      page === "profile" ||
      page === "twin" ||
      page === "reports"
    ) {
      apply(setRecords, []);
      return;
    }
    if (page === "team") {
      apply(
        setRecords,
        ["admin", "manager"].includes(role)
          ? ((await api(root + "/team-members")) as Row[])
          : [],
      );
      return;
    }
    if (page === "business_rules") {
      apply(setLookup, {
        products: (await api(root + "/records/products")) as Row[],
        policies: (await api(root + "/offer-policies")) as Row[],
      });
      apply(setRecords, (await api(root + "/records/business_rules")) as Row[]);
      return;
    }
    if (page === "disruptions") {
      const incidents = (await api(root + "/disruption-register")) as Row[];
      const members = ["admin", "manager"].includes(role)
        ? ((await api(root + "/team-members")) as Row[])
        : [];
      apply(setLookup, { team: members });
      apply(setRecords, incidents);
      return;
    }
    if (page === "workflow_jobs") {
      const jobs = (await api(root + "/records/workflow_jobs")) as Row[];
      apply(
        setRecords,
        await Promise.all(
          jobs.map(
            (j) =>
              api(
                root + "/workflow-jobs/" + j.id + "/progress",
              ) as Promise<Row>,
          ),
        ),
      );
      return;
    }
    if (page === "knowledge") {
      apply(setRecords, (await api(root + "/knowledge/documents")) as Row[]);
      return;
    }
    if (page === "quote_requests") {
      apply(setRecords, (await api(root + "/quotation-register")) as Row[]);
      return;
    }
    if (page === "replenishment") {
      apply(setRecords, (await api(root + "/replenishment")) as Row[]);
      return;
    }
    if (page === "system_status") {
      apply(setRecords, []);
      apply(setResult, await api(root + "/system-status"));
      return;
    }
    if (page === "mcp") {
      apply(setRecords, (await api(root + "/mcp-credentials")) as Row[]);
      return;
    }
    if (page === "conversations") {
      apply(setRecords, (await api(root + "/conversations")) as Row[]);
      return;
    }
    if (page === "readonlytools") {
      apply(setRecords, (await api(root + "/tools")) as Row[]);
      return;
    }
    const path =
      page === "notifications"
        ? "/notifications?locale=" + encodeURIComponent(locale)
        : page === "actiontools"
          ? "/action-tools"
          : page === "knowledge"
            ? "/records/knowledge_documents"
            : "/records/" + page;
    if (pagingConfig[page]) {
      const params = new URLSearchParams({
        ...query,
        limit: "25",
        offset: String(query.offset),
        descending: String(query.descending),
      });
      const data = (await api(
        root + "/records-page/" + page + "?" + params,
      )) as { items: Row[]; total: number };
      apply(setRecords, data.items);
      apply(setTotal, data.total);
      return;
    }
    apply(setRecords, (await api(root + path)) as Row[]);
  }
  useEffect(() => {
    if (org) void perform(load);
    return () => {
      loadGeneration.current++;
    };
  }, [org?.id, page, query, locale]);
  async function continueWorkflow(job: Row) {
    await perform(async () => {
      const target =
        root + "/workflow-jobs/" + encodeURIComponent(String(job.id));
      let current = job;
      const deadline = Date.now() + 90000;
      for (let batch = 0; batch < 12 && Date.now() < deadline; batch++) {
        if (current.status !== "QUEUED") break;
        if (Number(current.next_attempt_at) > Date.now() / 1000) {
          setNotice(
            "Workflow paused until its scheduled retry. Resume after that time.",
          );
          return;
        }
        const previous = Number(current.steps_completed);
        current = (await api(target + "/drain", {})) as Row;
        const updated = current;
        setRecords((old) =>
          old.map((row) => (row.id === updated.id ? updated : row)),
        );
        setNotice(
          "Workflow: " +
            text(current.steps_completed) +
            " of " +
            text(current.steps_total) +
            " tools completed.",
        );
        if (
          current.status !== "QUEUED" ||
          Number(current.next_attempt_at) > Date.now() / 1000 ||
          Number(current.steps_completed) <= previous
        )
          break;
      }
      setNotice(
        current.status === "COMPLETED"
          ? "Analysis complete. Review evidence and request approval."
          : current.status === "QUEUED"
            ? "Progress saved. Resume when ready."
            : "Workflow " +
              text(current.status).toLowerCase() +
              ". Review the recorded progress.",
      );
    });
  }
  async function mutate(path: string, data: unknown) {
    await perform(async () => {
      const r = await api(root + path, data);
      await load();
      setResult(r);
      setNotice("Saved.");
    });
  }
  async function translateUiCatalog() {
    await perform(async () => {
      const response = await api(root + "/localization/ui-catalog", {
        locale,
        allow_external_processing: true,
      });
      if (!isRecord(response) || !isRecord(response.translations)) {
        throw Error("The translation service returned an invalid UI catalogue.");
      }
      const translations = response.translations as Record<string, string>;
      applyUiTranslations(locale, translations);
      localStorage.setItem("supplymind-ui-translations:" + locale, JSON.stringify(translations));
      setTranslationVersion((version) => version + 1);
      setNotice("Interface labels translated. Machine translation draft — native-speaker review is still required.");
    });
  }
  async function runDurableAgent(data: unknown) {
    await perform(async () => {
      let current = await api(root + "/agent-team/jobs", data) as Row;
      setResult(current);
      setNotice("Agent team started. Saving specialist checkpoints…");
      for (let step = 0; step < 10 && current.status === "RUNNING"; step += 1) {
        await new Promise<void>((resolve) => setTimeout(resolve, 120));
        current = await api(root + "/agent-runs/" + encodeURIComponent(String(current.id)) + "/resume", {}) as Row;
        setResult(current);
      }
      await load();
      setResult(current);
      setNotice(
        current.status === "COMPLETED"
          ? "Agent analysis completed. Review evidence before requesting approval."
          : current.status === "PARTIAL"
            ? "Agent analysis completed with partial evidence. Review failed checks before approval."
            : current.status === "RUNNING"
              ? "Agent analysis is safely checkpointed. Resume it from Analysis history."
              : "Agent analysis paused. Review the checkpoint and retry policy before continuing.",
      );
    });
  }
  async function resumeSavedAgent(run: Row) {
    await perform(async () => {
      let current = run;
      for (let step = 0; step < 10 && ["RUNNING", "FAILED"].includes(String(current.status)); step += 1) {
        current = await api(root + "/agent-runs/" + encodeURIComponent(String(current.id)) + "/resume", {}) as Row;
        setResult(current);
        if (current.status === "FAILED") break;
      }
      await load();
      setResult(current);
      setNotice(
        current.status === "COMPLETED"
          ? "Agent analysis completed. Review evidence before requesting approval."
          : current.status === "PARTIAL"
            ? "Agent analysis completed with partial evidence."
            : "Agent analysis remains checkpointed. Review its status and retry allowance.",
      );
    });
  }
  const field = (key: string, label: string, type?: string): Field => ({
    key,
    label,
    type,
  });
  const select = (
    key: string,
    label: string,
    k: string,
    display = "name",
  ): Field => ({
    key,
    label,
    options:
      k === "inventory"
        ? (lookup.inventory ?? []).map((r) => ({
            value: String(r.id),
            label:
              text(
                lookup.products?.find((x) => x.id === r.product_id)?.name ??
                  "Product",
              ) +
              " · " +
              text(
                lookup.warehouses?.find((x) => x.id === r.warehouse_id)?.name ??
                  "Warehouse",
              ) +
              " · " +
              (Number(r.quantity) - Number(r.reserved)) +
              " available",
          }))
        : opts(lookup[k] ?? [], display),
  });
  const options = (
    key: string,
    label: string,
    values: string[],
    initial?: string,
  ): Field => ({
    key,
    label,
    options: values.map((v) => ({ value: v, label: v })),
    initial,
  });
  const inventoryFilters: Field[] = [
    { ...select("warehouse_id", "Warehouse", "warehouses"), optional: true },
    {
      ...field("minimum_available", "Minimum available units", "number"),
      optional: true,
    },
  ];
  const supplierFilters: Field[] = [
    { ...select("supplier_id", "Supplier", "suppliers"), optional: true },
    {
      ...field("supplier_query", "Supplier name contains"),
      optional: true,
      maxLength: 120,
    },
    {
      ...field("maximum_price_rupees", "Maximum unit price ₹", "number"),
      optional: true,
      min: 0.01,
      step: 0.01,
    },
    {
      ...field("maximum_lead_days", "Maximum lead days", "number"),
      optional: true,
    },
    {
      ...field("minimum_capacity", "Minimum capacity", "number"),
      optional: true,
    },
    {
      ...options("active_only", "Supplier status", ["true", "false"]),
      optional: true,
    },
  ];
  const normalizeFilters = (d: Row) => {
    const args = { ...d };
    if (args.maximum_price_rupees !== undefined) {
      args.maximum_price_paise = Math.round(
        Number(args.maximum_price_rupees) * 100,
      );
      delete args.maximum_price_rupees;
    }
    if (args.active_only !== undefined)
      args.active_only = args.active_only === "true";
    return args;
  };
  const action = (
    label: string,
    path: string,
    data: unknown = {},
    className?: string,
  ) => (
    <button
      type="button"
      className={className}
      disabled={busy}
      onClick={() => void mutate(path, data)}
    >
      {label}
    </button>
  );
  const getResult = (p: string) =>
    perform(async () => {
      setResult(await api(root + p));
    });
  const operation = (kind: string, fields: Field[], label: string) =>
    form(fields, label, "/operations", (d) => ({
      request_key: crypto.randomUUID(),
      action: { kind, ...d },
    }));
  const form = (
    fields: Field[],
    label: string,
    path: string,
    transform?: (d: Row) => Row,
  ) => (
    <Form
      locale={locale}
      fields={fields}
      label={label}
      busy={busy}
      onSubmit={(d) => mutate(path, transform ? transform(d) : d)}
    />
  );
  let body: ReactNode = null;
  if (page === "dashboard") {
    const counts = isRecord(dashboard?.counts) ? dashboard.counts : {},
      metrics = isRecord(dashboard?.metrics) ? dashboard.metrics : {};
    const ready = Boolean(
      counts.products && counts.warehouses && counts.orders,
    );
    const orders = Array.isArray(dashboard?.orders_to_review)
      ? (dashboard.orders_to_review as Row[])
      : [];
    const hasBudget =
      dashboard?.budget_paise != null && dashboard?.committed_paise != null;
    const totalBudget = hasBudget ? Number(dashboard.budget_paise) : 0;
    const committedBudget = hasBudget ? Number(dashboard.committed_paise) : 0;
    const availableBudget = totalBudget - committedBudget;
    const committedPct =
      totalBudget > 0
        ? Math.min(100, Math.max(0, (committedBudget / totalBudget) * 100))
        : 0;
    const visibleStepsCount = workflowSteps.filter(([k]) => allowed(k)).length;
    body = (
      <>
        <div className="ie-kpi-strip">
          {metricDefs.map(([k, label, target, desc]) => (
            <MetricTile
              key={k}
              label={label}
              value={
                metrics[k] == null
                  ? "—"
                  : k.endsWith("_paise")
                    ? rupees(metrics[k])
                    : text(metrics[k])
              }
              description={desc}
              alert={
                (k === "open_disruptions" || k === "pending_approvals") &&
                Number(metrics[k]) > 0
              }
              action={jump(target, "View details")}
            />
          ))}
        </div>
        <div className="ie-dashboard-grid">
          <article className="panel">
            <div className="ie-panel-head">
              <div>
                <h3>Orders to review</h3>
                <p className="muted">
                  Open orders sorted by delivery deadline.
                </p>
              </div>
              {jump("orders", "View customer orders")}
            </div>
            <Table rows={orders} />
          </article>
          {hasBudget && (
            <article className="panel">
              <h3>Internal budget allocation</h3>
              <p className="muted">
                Committed funds against organization ceiling.
              </p>
              <div className="ie-budget-head">
                <span className="muted" style={{ fontSize: 13 }}>
                  Utilization
                </span>
                <span className="ie-budget-pct">
                  {committedPct.toFixed(1)}%
                </span>
              </div>
              <div
                className="ie-budget-bar"
                role="progressbar"
                aria-label="Committed budget percentage"
                aria-valuenow={Math.round(committedPct)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`ie-budget-fill${committedBudget > totalBudget ? " ie-over" : ""}`}
                  style={{ width: `${committedPct}%` }}
                />
              </div>
              <div className="ie-kv-list">
                <div className="ie-kv-row">
                  <span>
                    <i
                      className={`ie-swatch ${committedBudget > totalBudget ? "ie-swatch-over" : "ie-swatch-committed"}`}
                      aria-hidden="true"
                    />
                    Committed
                  </span>
                  <strong>{rupees(committedBudget)}</strong>
                </div>
                <div className="ie-kv-row">
                  <span>
                    <i
                      className="ie-swatch ie-swatch-available"
                      aria-hidden="true"
                    />
                    Available
                  </span>
                  <strong>{rupees(availableBudget)}</strong>
                </div>
                <div className="ie-kv-row">
                  <span>Total ceiling</span>
                  <strong>{rupees(totalBudget)}</strong>
                </div>
              </div>
            </article>
          )}
        </div>
        {!ready && (
          <article className="panel" style={{ marginBottom: 18 }}>
            <h3>Set up your operations</h3>
            <p className="muted">
              Set up your product catalog, storage locations and customer orders
              to begin planning.
            </p>
            <div className="setup-grid">
              {onboarding
                .filter(([k]) =>
                  k === "warehouses" || k === "inventory"
                    ? warehouse
                    : planning,
                )
                .map(([k, title, desc]) => (
                  <section className="setup-step" key={k}>
                    <strong>{title}</strong>
                    <p className="muted">{desc}</p>
                    {jump(k, counts[k] ? "Manage" : "Get started")}
                  </section>
                ))}
            </div>
            {!planning && !warehouse && (
              <p>
                Ask an authorized team member to set up the business records.
              </p>
            )}
          </article>
        )}
        <OperationalRecordTotals counts={counts} />
        <details className="workflow-guide">
          <summary>
            <span>Guided business workflow</span>
            <span className="ie-guide-meta">
              {visibleStepsCount} steps · optional checklist
            </span>
          </summary>
          <p className="muted">
            Choose a step to open its workspace directly. Complete prerequisites
            before continuing.
          </p>
          <div className="workflow-links">
            {workflowSteps.map(([k, label], i) =>
              allowed(k) ? (
                <button
                  type="button"
                  key={k}
                  disabled={busy}
                  aria-current={page === k ? "step" : undefined}
                  className={page === k ? "selected" : "secondary"}
                  onClick={() => navigate(k)}
                >
                  {i + 1}. {ui(locale, label)}
                </button>
              ) : null,
            )}
          </div>
        </details>
      </>
    );
  } else if (page === "replenishment") {
    body = (
      <>
        {["admin", "manager"].includes(role) && (
          <div className="actions" style={{ marginBottom: 12 }}>
            {action(
              "Refresh alerts and expired approvals",
              "/monitoring/refresh",
              {},
              "secondary",
            )}
          </div>
        )}
        <Table rows={records} />
      </>
    );
  } else if (page === "warehouses") {
    const stock = lookup.inventory ?? [],
      total = stock.reduce((n, x) => n + Number(x.quantity), 0),
      reserved = stock.reduce((n, x) => n + Number(x.reserved), 0);
    body = (
      <>
        <div className="metric-grid overview-metrics">
          {[
            ["Warehouses", records.length],
            ["Available units", total - reserved],
            ["Reserved units", reserved],
          ].map(([label, value]) => (
            <article className="metric" key={String(label)}>
              <span>{label}</span>
              <strong>{value}</strong>
            </article>
          ))}
        </div>
        {warehouse && (
          <details className="panel" open={!records.length || undefined}>
            <summary>Add warehouse</summary>
            <p className="muted">
              Enter a unique, recognizable name for the storage location.
            </p>
            {form(
              [
                {
                  ...field("name", "Warehouse name"),
                  placeholder: "Warehouse name",
                  maxLength: 120,
                },
              ],
              "Create warehouse",
              "/warehouses",
              (d) => ({ name: String(d.name).trim() }),
            )}
          </details>
        )}
        <article className="panel">
          <h3>Warehouse directory</h3>
          <p className="muted">
            Balances reflect recorded inventory, not estimated capacity.
          </p>
          {!records.length && (
            <p className="empty-state">
              {warehouse
                ? "No warehouses yet. Add a warehouse to start recording inventory."
                : "No warehouses have been recorded."}
            </p>
          )}
          {records.map((w) => {
            const items = stock.filter((s) => s.warehouse_id === w.id),
              qty = items.reduce((n, s) => n + Number(s.quantity), 0),
              res = items.reduce((n, s) => n + Number(s.reserved), 0);
            return (
              <section className="warehouse-row" key={String(w.id)}>
                <div>
                  <h3>{text(w.name)}</h3>
                  <p className="muted">
                    {items.length} product lines · {qty - res} available · {res}{" "}
                    reserved
                  </p>
                </div>
                <div className="actions">
                  {jump("inventory", "View inventory")}
                  {warehouse && (
                    <details>
                      <summary>Edit warehouse</summary>
                      {form(
                        [
                          {
                            ...field("name", "Warehouse name"),
                            initial: String(w.name),
                            maxLength: 120,
                          },
                        ],
                        "Save changes",
                        "/warehouses/" + w.id,
                        (d) => ({ name: String(d.name).trim() }),
                      )}
                    </details>
                  )}
                </div>
              </section>
            );
          })}
        </article>
      </>
    );
  } else if (page === "integrated") {
    body = (
      <>
        <Form
          locale={locale}
          busy={busy}
          fields={[
            {
              key: "order_id",
              label: "Order",
              options: opts(
                (lookup.orders ?? []).filter((r) => r.status === "OPEN"),
                "customer",
              ),
            },
            {
              key: "objective",
              label: "Planning objective",
              options: [
                { value: "cost", label: "Lowest total cost" },
                { value: "time", label: "Earliest arrival" },
                { value: "risk", label: "Lowest recorded risk exposure" },
              ],
              initial: "cost",
            },
            {
              key: "offer_id",
              label: "Offer with minimum quantity",
              optional: true,
              options: (lookup.offers ?? []).map((r) => ({
                value: String(r.id),
                label:
                  text(
                    lookup.suppliers?.find((s) => s.id === r.supplier_id)
                      ?.name ?? "Supplier",
                  ) +
                  " · " +
                  text(
                    lookup.products?.find((p) => p.id === r.product_id)?.name ??
                      "Product",
                  ),
              })),
            },
            {
              ...field("minimum_units", "Minimum order units", "number"),
              optional: true,
              min: 1,
            },
          ]}
          label="Compare candidates"
          onSubmit={(d) =>
            perform(async () => {
              if (Boolean(d.offer_id) !== Boolean(d.minimum_units))
                throw Error("Select an offer and minimum quantity together");
              const input = {
                order_id: d.order_id,
                objective: d.objective,
                minimum_order_units: d.offer_id
                  ? { [String(d.offer_id)]: d.minimum_units }
                  : {},
              };
              const data = await api(root + "/integrated-planning", input);
              setResult({ ...(data as Row), input });
            })
          }
        />
        {isRecord(result) && Array.isArray(result.candidates) && (
          <article className="panel">
            <h3>{human(text(result.status).toLowerCase())}</h3>
            <p className="muted">{text(result.reason ?? result.scope)}</p>
            <Table rows={result.candidates as Row[]} />
            {planning &&
              isRecord(result.input) &&
              result.candidates.filter(isRecord).map((c) => (
                <button type="button"
                  key={String(c.carrier_id)}
                  disabled={busy}
                  onClick={() =>
                    void perform(async () => {
                      await api(root + "/integrated-plans", {
                        ...(result.input as Row),
                        carrier_id: c.carrier_id,
                        expected_candidate: c,
                      });
                      navigate("plans");
                    })
                  }
                >
                  Request approval · {text(c.carrier)}
                </button>
              ))}
          </article>
        )}
        <PortfolioPanel
          orders={lookup.orders ?? []}
          warehouses={lookup.warehouses ?? []}
          suppliers={lookup.suppliers ?? []}
          carriers={lookup["transport-providers"] ?? []}
          busy={busy}
          planning={planning}
          onScenario={async (input) => {
            let value: Row = { status: "UNAVAILABLE" };
            await perform(async () => {
              value = (await api(root + "/portfolio/simulate", input)) as Row;
            });
            return value;
          }}
          onAnalyze={async (ids) => {
            let value: Row = { status: "UNAVAILABLE" };
            await perform(async () => {
              value = (await api(root + "/portfolio/integrated", {
                order_ids: ids,
                objective: "cost",
              })) as Row;
            });
            return value;
          }}
          onPropose={(ids, source_fingerprint) =>
            perform(async () => {
              await api(root + "/portfolio/propose", {
                order_ids: ids,
                objective: "cost",
                source_fingerprint,
                request_key: crypto.randomUUID(),
              });
              navigate("operations");
            })
          }
        />
      </>
    );
  } else if (page === "copilot") {
    const selectedOrder =
      isRecord(result) && typeof result.order_id === "string"
        ? ((lookup.orders ?? []).find(
            (o) => String(o.id) === result.order_id,
          ) ?? null)
        : null;
    const canRequestApproval =
      isRecord(result) &&
      result.status === "COMPLETED" &&
      planning &&
      isRecord(result.result) &&
      result.result.workflow === "recovery";
    body = (
      <>
        <PlanningForm
          orders={lookup.orders ?? []}
          busy={busy}
          locale={locale}
          onSubmit={(payload) => runDurableAgent(payload)}
        />
        {isRecord(result) && isRecord(result.result) && (
          <PlanningAssistantDashboard
            key={String(result.id ?? "")}
            run={result}
            selectedOrder={selectedOrder}
            approvalAction={
              canRequestApproval
                ? action(
                    "Request recovery approval",
                    "/agent-runs/" + result.id + "/request-approval",
                  )
                : undefined
            }
          />
        )}
      </>
    );
  } else if (page === "plans") {
    body = (
      <>
        {planning &&
          form(
            [select("order_id", "Order", "orders", "customer")],
            "Calculate recovery proposal",
            "/plans",
          )}
        {records.map((r) => (
          <article className="panel" key={String(r.id)}>
            <div className="actions" style={{ justifyContent: "space-between", marginBottom: 6 }}>
              <h3 style={{ margin: 0 }}>{human(text(r.status).toLowerCase())}</h3>
              <StatusIndicator label={human(text(r.status).toLowerCase())} />
            </div>
            {isRecord(r.proposal) && (
              <div className="plan-summary">
                {[
                  ["Demand", r.proposal.demand],
                  ["Stock allocated", r.proposal.available_allocated],
                  ["Shortage", r.proposal.shortage],
                  [
                    "Procurement cost",
                    rupees(r.proposal.procurement_cost_paise),
                  ],
                ].map(([label, value]) => (
                  <div key={String(label)}>
                    <small>{text(label)}</small>
                    <strong>{text(value)}</strong>
                  </div>
                ))}
              </div>
            )}
            <Evidence data={r.proposal} />
            <div className="actions">
              {r.status === "AWAITING_APPROVAL" &&
                planning &&
                r.creator_id === me?.id &&
                isRecord(r.proposal) && (
                  <>
                    {r.proposal.auto_resume
                      ? "Automatic internal execution enabled."
                      : "Manual execution after approval."}
                    {action(
                      r.proposal.auto_resume
                        ? "Require manual execution"
                        : "Allow automatic internal execution after approval",
                      "/plans/" + r.id + "/resume-policy",
                      { enabled: !r.proposal.auto_resume },
                    )}
                  </>
                )}
              {r.status === "AWAITING_APPROVAL" &&
                finance &&
                r.creator_id !== me?.id && (
                  <>
                    {action("Approve", "/plans/" + r.id + "/approve")}
                    {action("Reject", "/plans/" + r.id + "/reject", {}, "danger")}
                  </>
                )}
              {r.status === "APPROVED" &&
                planning &&
                action("Execute approved plan", "/plans/" + r.id + "/execute")}
              {r.status === "VERIFIED" && (
                <button type="button"
                  className="secondary"
                  disabled={busy}
                  onClick={() =>
                    void perform(async () =>
                      setResult(await api(root + "/plans/" + r.id + "/verify")),
                    )
                  }
                >
                  Verify persisted records
                </button>
              )}
            </div>
          </article>
        ))}
      </>
    );
  } else if (page === "profile") {
    body = (
      <>
        {org && finance && (
          <article className="panel">
            <h3>Organization budget</h3>
            {form(
              [
                {
                  ...field("budget", "Approved budget ₹", "number"),
                  step: 0.01,
                },
              ],
              "Update budget",
              "/budget",
              (d) => ({ budget_paise: Math.round(Number(d.budget) * 100) }),
            )}
          </article>
        )}
        <article className="panel">
          <h3>Profile</h3>
          <Form
            locale={locale}
            busy={busy}
            label="Update profile"
            fields={[{ ...field("name", "Name"), initial: me?.name }]}
            onSubmit={(d) =>
              perform(async () => {
                await api("/auth/profile", d);
                await identity();
                setNotice("Profile saved.");
              })
            }
          />
          <Form
            locale={locale}
            busy={busy}
            label="Change password"
            fields={[
              field("current_password", "Current password", "password"),
              field("new_password", "New password", "password"),
            ]}
            onSubmit={(d) =>
              perform(async () => {
                await api("/auth/change-password", d);
                setNotice("Password changed; other sessions revoked.");
              })
            }
          />
          <button type="button"
            className="danger"
            disabled={busy}
            onClick={() =>
              void perform(async () => {
                await api("/auth/revoke-other-sessions", {});
                setNotice("Other sessions revoked.");
              })
            }
          >
            Revoke other sessions
          </button>
        </article>
        <article className="panel">
          <h3>Email verification</h3>
          <button type="button"
            disabled={busy}
            onClick={() =>
              void perform(async () => {
                await api("/auth/request-verification", {});
                setNotice("Verification request processed.");
              })
            }
          >
            Request verification code
          </button>
          <Form
            locale={locale}
            busy={busy}
            label="Verify email"
            fields={[field("token", "Code")]}
            onSubmit={(d) =>
              perform(async () => {
                await api("/auth/verify-email", d);
                await identity();
                setNotice("Email verified.");
              })
            }
          />
        </article>
      </>
    );
  } else if (page === "reports") {
    body = (
      <>
        <div className="actions" style={{ marginBottom: 14 }}>
          <button type="button"
            disabled={busy}
            onClick={() => void getResult("/reports/summary")}
          >
            Generate current report
          </button>
          <a
            className="text-button"
            href={"/api/v1" + root + "/reports/summary.csv"}
            download="supplymind-summary.csv"
          >
            Export CSV report
          </a>
          <a
            className="text-button"
            href={"/api/v1" + root + "/reports/summary.pdf"}
            download="supplymind-summary.pdf"
          >
            Export PDF report
          </a>
        </div>
        {isRecord(result) && (
          <>
            <div className="metric-grid">
              {Object.entries(result)
                .filter(([, v]) => typeof v === "number")
                .map(([k, v]) => (
                  <div className="metric" key={k}>
                    <span>{k.replaceAll("_", " ")}</span>
                    <strong>
                      {k.endsWith("_paise") ? rupees(v) : text(v)}
                    </strong>
                  </div>
                ))}
            </div>
            <button type="button"
              className="secondary"
              onClick={() => {
                const blob = new Blob([JSON.stringify(result, null, 2)], {
                  type: "application/json",
                });
                const u = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = u;
                a.download = "supplymind-report.json";
                a.click();
                URL.revokeObjectURL(u);
              }}
            >
              Export JSON report
            </button>
          </>
        )}
      </>
    );
  } else if (page === "twin") {
    body = (
      <>
        <button type="button" disabled={busy} onClick={() => void getResult("/digital-twin")}>
          Load organization network
        </button>
        <Form
          locale={locale}
          fields={[
            {
              key: "snapshot_id",
              label: "Historical snapshot",
              options: (lookup.twin_snapshots ?? []).map((r) => ({
                value: String(r.id),
                label:
                  new Date(Number(r.created_at) * 1000).toLocaleString() +
                  " · " +
                  String(r.order_id).slice(0, 8),
              })),
            },
          ]}
          label="Load historical snapshot"
          busy={busy}
          onSubmit={(d) => getResult("/twin-snapshots/" + d.snapshot_id)}
        />
        <Form
          locale={locale}
          fields={[select("order_id", "Order", "orders", "customer")]}
          label="Load supply network"
          busy={busy}
          onSubmit={(d) => getResult("/digital-twin/" + d.order_id)}
        />
        <Form
          locale={locale}
          fields={[select("order_id", "Order", "orders", "customer")]}
          label="Save selected order snapshot"
          busy={busy}
          onSubmit={(d) => mutate("/twin-snapshots/" + d.order_id, {})}
        />
        {form(
          [
            select("order_id", "Order", "orders", "customer"),
            { ...field("quantity", "Demand", "number"), optional: true },
            {
              ...field("deadline_days", "Deadline days", "number"),
              optional: true,
            },
            {
              ...field("supplier_delay_days", "Supplier delay days", "number"),
              initial: 0,
            },
            {
              ...field(
                "transport_delay_days",
                "Modeled transit delay",
                "number",
              ),
              initial: 0,
            },
            {
              ...select(
                "disabled_warehouse_id",
                "Unavailable warehouse",
                "warehouses",
              ),
              optional: true,
            },
            {
              ...select(
                "disabled_offer_id",
                "Unavailable supplier quote",
                "offers",
                "id",
              ),
              optional: true,
            },
          ],
          "Run isolated simulation",
          "/digital-simulations",
        )}
        {isRecord(result) &&
          Array.isArray(result.nodes) &&
          Array.isArray(result.edges) && <Network data={result} />}{" "}
        {isRecord(result) && isRecord(result.graph) && (
          <Network data={result.graph} />
        )}{" "}
        {isRecord(result) &&
          isRecord(result.result) &&
          isRecord(result.result.baseline) && (
            <ScenarioComparison data={result.result} />
          )}
      </>
    );
  } else if (page === "system_status") {
    body = (
      <>
        <h3>Runtime and operational health</h3>
        <p className="muted">
          Worker status is process-local. Last processed events and tool steps
          are recorded in the database.
        </p>
        <div className="actions" style={{ marginBottom: 12 }}>
          <button type="button"
            className="secondary"
            disabled={busy}
            onClick={() => void getResult("/system-status")}
          >
            Refresh health
          </button>
          {role === "admin" &&
            action("Verify configured local model", "/runtime/verify")}
        </div>
      </>
    );
  } else if (page === "mcp") {
    body = (
      <>
        <p>
          Issue a short-lived read-only token for an authorized native MCP
          client. Copy it privately into the client's environment; it is shown
          only once.
        </p>
        {form(
          [
            field("name", "Credential name"),
            {
              ...field("lifetime_minutes", "Lifetime (minutes)", "number"),
              initial: 60,
            },
          ],
          "Issue scoped credential",
          "/mcp-credentials",
        )}
        {records.map((r) => (
          <article className="panel" key={String(r.id)}>
            <h3>{text(r.name)}</h3>
            <p>
              {r.revoked_at
                ? "Revoked"
                : new Date(Number(r.expires) * 1000).toLocaleString(locale)}
            </p>
            {!r.revoked_at &&
              action(
                "Revoke credential",
                "/mcp-credentials/" + r.id + "/revoke",
                {},
                "danger",
              )}
          </article>
        ))}
      </>
    );
  } else if (page === "conversations") {
    body = (
      <>
        <p className="muted">
          Private threads. Only five same-order completed turns within 90 days
          are supplied to the optional local model. Clearing the thread retains
          business audit evidence.
        </p>
        {form(
          [field("title", "Conversation title")],
          "Create conversation",
          "/conversations",
        )}
        {records.map((r) => (
          <article className="panel" key={String(r.id)}>
            <h3>{text(r.title)}</h3>
            <div className="actions">
              <button type="button"
                className="secondary"
                disabled={busy}
                onClick={() => void getResult("/conversations/" + r.id)}
              >
                Open history
              </button>
              <button type="button"
                className="danger"
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      "Clear this thread? Business audit records are retained.",
                    )
                  )
                    void mutate("/conversations/" + r.id + "/clear", {});
                }}
              >
                Clear thread
              </button>
            </div>
            {form(
              [
                select("order_id", "Order", "orders", "customer"),
                options("workflow", "Workflow", [
                  "auto",
                  "recovery",
                  "inventory",
                  "procurement",
                  "logistics",
                  "resilience",
                  "governance",
                  "simulation",
                ]),
                field("message", "Business context", "textarea"),
              ],
              "Add analysis turn",
              "/conversations/" + r.id + "/turn",
              (d) => ({ ...d, locale }),
            )}
          </article>
        ))}
        {isRecord(result) &&
          Array.isArray(result.turns) &&
          result.turns.filter(isRecord).map((run) => (
            <section key={String(run.id)}>
              <p>{text(run.request)}</p>
              <AnalysisEvidence run={run} />
            </section>
          ))}
        {isRecord(result) && isRecord(result.run) && (
          <AnalysisEvidence run={result.run} />
        )}
      </>
    );
  } else if (page === "readonlytools") {
    body = (
      <>
        <p>Run registered evidence tools for a selected order.</p>
        {records.map((r) => (
          <article className="panel" key={String(r.name)}>
            <h3>{text(r.name)}</h3>
            <p>{text(r.description)}</p>
            {form(
              [
                select("order_id", "Order", "orders", "customer"),
                ...(r.name === "get_inventory"
                  ? inventoryFilters
                  : ["search_suppliers", "compare_supplier_quotes"].includes(
                        String(r.name),
                      )
                    ? supplierFilters
                    : []),
              ],
              "Run tool",
              "/tools/execute",
              (d) => ({ name: r.name, arguments: normalizeFilters(d) }),
            )}
          </article>
        ))}
      </>
    );
  } else if (page === "quote_requests") {
    body = (
      <>
        {planning &&
          form(
            [
              {
                key: "supplier_id",
                label: "Supplier",
                options: opts((lookup.suppliers ?? []).filter((r) => r.active)),
              },
              select("product_id", "Product", "products"),
              { ...field("quantity", "Units", "number"), min: 1 },
              { ...field("deadline_days", "Deadline days", "number"), min: 1 },
            ],
            "Create quotation request",
            "/quote-requests",
            (d) => ({ ...d, request_key: crypto.randomUUID() }),
          )}
        {records.map((q) => {
          const response = isRecord(q.response) ? q.response : null;
          const terms =
            response && isRecord(response.terms) ? response.terms : null;
          return (
            <article className="panel" key={String(q.id)}>
              <div className="actions" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>
                  {text(q.supplier)} · {text(q.product)}
                </h3>
                <StatusIndicator label={human(text(q.status).toLowerCase())} />
              </div>
              <p>
                {text(q.quantity)} units · {text(q.deadline_days)} day deadline
              </p>
              {response && terms && (
                <>
                  <p>
                    {rupees(terms.price_paise)} per unit ·{" "}
                    {text(terms.capacity)} available · {text(terms.lead_days)}{" "}
                    days
                  </p>
                  <p>Reference: {text(response.reference)}</p>
                  <p className="muted">
                    {response.eligible
                      ? "Recorded response meets quantity and deadline."
                      : "Recorded response does not meet quantity or deadline."}
                  </p>
                </>
              )}
              {planning &&
                q.status === "INTERNAL_REQUESTED" &&
                form(
                  [
                    {
                      key: "offer_id",
                      label: "Recorded quotation",
                      options: (lookup.offers ?? [])
                        .filter(
                          (r) =>
                            r.supplier_id === q.supplier_id &&
                            r.product_id === q.product_id,
                        )
                        .map((r) => ({
                          value: String(r.id),
                          label:
                            rupees(r.price_paise) +
                            " · " +
                            text(r.capacity) +
                            " units · " +
                            text(r.lead_days) +
                            " days",
                        })),
                    },
                    {
                      ...field("reference", "Supplier response reference"),
                      maxLength: 160,
                    },
                  ],
                  "Record response",
                  "/quote-requests/" + q.id + "/response",
                )}
              {planning &&
                q.status === "RESPONSE_RECORDED" &&
                Boolean(response?.eligible) &&
                action(
                  "Select and request approval",
                  "/quote-requests/" + q.id + "/select",
                )}
              {planning &&
                ["INTERNAL_REQUESTED", "RESPONSE_RECORDED"].includes(
                  String(q.status),
                ) &&
                action(
                  "Decline quotation",
                  "/quote-requests/" + q.id + "/decline",
                )}
              {Boolean(q.purchase_operation_id) &&
                jump("operations", "Review purchase approval")}
            </article>
          );
        })}
        {!records.length && (
          <p className="empty-state">No quotation requests yet.</p>
        )}
      </>
    );
  } else if (page === "purchases") {
    body = (
      <>
        <article className="panel">
          <h3>Standalone purchase commitments</h3>
          <Table rows={lookup.standalone ?? []} />
        </article>
        <article className="panel">
          <h3>Recovery purchase records</h3>
          <Table rows={records} />
        </article>
      </>
    );
  } else if (page === "operations") {
    body = (
      <>
        {warehouse && (
          <>
            {operation(
              "STANDALONE_RECEIPT",
              [
                {
                  key: "purchase_operation_id",
                  label: "Purchase commitment",
                  options: (lookup.standalone ?? [])
                    .filter((r) => Number(r.remaining_units) > 0)
                    .map((r) => ({
                      value: String(r.id),
                      label:
                        text(r.supplier) +
                        " · " +
                        text(r.product) +
                        " · " +
                        text(r.remaining_units) +
                        " outstanding",
                    })),
                },
                select("stock_id", "Receiving stock", "inventory", "id"),
                { ...field("quantity", "Received units", "number"), min: 1 },
              ],
              "Request standalone receipt",
            )}
            {operation(
              "TRANSFER",
              [
                select("stock_id", "Source stock", "inventory", "id"),
                select("destination_warehouse_id", "Destination", "warehouses"),
                field("quantity", "Units", "number"),
              ],
              "Request transfer",
            )}
            {operation(
              "RECEIPT",
              [
                select("stock_id", "Stock", "inventory", "id"),
                field("quantity", "Units", "number"),
              ],
              "Request goods receipt",
            )}
            {operation(
              "PURCHASE_RECEIPT",
              [
                select("purchase_id", "Recovery purchase", "purchases", "id"),
                select("stock_id", "Receiving stock", "inventory", "id"),
                field("quantity", "Received units", "number"),
              ],
              "Request recovery purchase receipt",
            )}
          </>
        )}
        {planning &&
          operation(
            "PURCHASE_CANCELLATION",
            [
              {
                key: "purchase_operation_id",
                label: "Purchase commitment",
                options: (lookup.standalone ?? [])
                  .filter((r) => Number(r.remaining_units) > 0)
                  .map((r) => ({
                    value: String(r.id),
                    label:
                      text(r.supplier) +
                      " · " +
                      text(r.product) +
                      " · " +
                      text(r.remaining_units) +
                      " outstanding",
                  })),
              },
              field("reason", "Cancellation reason"),
            ],
            "Request cancellation approval",
          )}
        {planning &&
          operation(
            "PROCUREMENT_DRAFT",
            [
              select("offer_id", "Supplier offer", "offers", "id"),
              field("quantity", "Units", "number"),
            ],
            "Request purchase",
          )}
        {logistics &&
          operation(
            "SHIPMENT_STATUS",
            [
              select("shipment_id", "Shipment", "shipments", "id"),
              options("status", "Status", [
                "IN_TRANSIT",
                "DELAYED",
                "DELIVERED",
              ]),
            ],
            "Request shipment status",
          )}
        {records
          .filter((r) => r.kind !== "SHIPMENT_SCHEDULE")
          .map((r) => (
            <article className="panel" key={String(r.id)}>
              <div className="actions" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>{human(text(r.kind).toLowerCase())}</h3>
                <StatusIndicator label={human(text(r.status).toLowerCase())} />
              </div>
              <Evidence data={r.payload} />
              {r.status === "AWAITING_APPROVAL" &&
                finance &&
                r.creator_id !== me?.id && (
                  <div className="actions">
                    {action("Approve", "/operations/" + r.id + "/approve")}
                    {action(
                      "Reject",
                      "/operations/" + r.id + "/reject",
                      {},
                      "danger",
                    )}
                  </div>
                )}
              {r.status === "APPROVED" &&
                (([
                  "TRANSFER",
                  "RECEIPT",
                  "PURCHASE_RECEIPT",
                  "STANDALONE_RECEIPT",
                ].includes(String(r.kind)) &&
                  warehouse) ||
                  ([
                    "PROCUREMENT_DRAFT",
                    "PURCHASE_CANCELLATION",
                    "PORTFOLIO_RECOVERY",
                  ].includes(String(r.kind)) &&
                    planning) ||
                  (r.kind === "SHIPMENT_STATUS" && logistics)) &&
                action(
                  "Execute approved operation",
                  "/operations/" + r.id + "/execute",
                )}
              {r.kind === "PROCUREMENT_DRAFT" &&
                planning &&
                ["AWAITING_APPROVAL", "APPROVED", "STALE"].includes(
                  String(r.status),
                ) &&
                action(
                  "Cancel draft",
                  "/purchase-requests/" + r.id + "/cancel",
                  {},
                  "danger",
                )}
            </article>
          ))}
      </>
    );
  } else if (page === "team") {
    body = (
      <>
        {role === "admin" &&
          form(
            [
              field("email", "Staff email", "email"),
              {
                key: "role",
                label: "Role",
                options: [
                  "manager",
                  "procurement",
                  "warehouse",
                  "logistics",
                  "finance",
                  "auditor",
                ].map((v) => ({ value: v, label: v })),
              },
            ],
            "Create staff invitation",
            "/invitations",
          )}
        <Table rows={records} />
        {role === "admin" &&
          records
            .filter((r) => r.role !== "admin")
            .map((r) => (
              <article className="panel" key={String(r.user_id)}>
                <h3>{text(r.name)}</h3>
                {form(
                  [
                    options(
                      "role",
                      "Role",
                      [
                        "manager",
                        "procurement",
                        "warehouse",
                        "logistics",
                        "finance",
                        "auditor",
                      ],
                      String(r.role),
                    ),
                  ],
                  "Change role",
                  "/members/" + r.user_id + "/role",
                )}
                <button type="button"
                  className="danger"
                  disabled={busy}
                  onClick={() => {
                    if (confirm("Remove this staff membership?"))
                      void mutate("/members/" + r.user_id + "/remove", {});
                  }}
                >
                  Remove membership
                </button>
              </article>
            ))}
      </>
    );
  } else if (page === "notifications") {
    body = (
      <>
        {!records.length && (
          <p className="empty-state">{ui(locale, "No records yet.")}</p>
        )}
        {records.map((r) => (
          <article key={String(r.id)} className="panel">
            <h3>{text(r.title)}</h3>
            <p>{text(r.message)}</p>
            {typeof r.original_message === "string" &&
              r.original_message.length > 0 && (
                <details>
                  <summary>Original message</summary>
                  <p>{text(r.original_title)}</p>
                  <p>{text(r.original_message)}</p>
                </details>
              )}
            {!r.read_at &&
              action("Mark as read", "/notifications/" + r.id + "/read")}
          </article>
        ))}
      </>
    );
  } else if (page === "actiontools") {
    body = (
      <>
        {records.map((r) => (
          <article className="panel" key={String(r.name)}>
            <h3>{human(text(r.name))}</h3>
            <p>{text(r.description)}</p>
            <Form
              locale={locale}
              fields={toolFields(r, lookup)}
              label={"Invoke " + human(text(r.name))}
              busy={busy}
              onSubmit={async (d) => {
                const schema = isRecord(r.input_schema) ? r.input_schema : {};
                const props = isRecord(schema.properties)
                  ? schema.properties
                  : {};
                if ("request_key" in props) d.request_key = crypto.randomUUID();
                if ("budget_paise" in d)
                  d.budget_paise = Math.round(Number(d.budget_paise) * 100);
                await mutate(
                  "/action-tools/" + encodeURIComponent(String(r.name)),
                  { arguments: d },
                );
              }}
            />
          </article>
        ))}
      </>
    );
  } else if (page === "knowledge") {
    const manage = ["admin", "manager"].includes(role);
    body = (
      <>
        {manage && (
          <>
            {form(
              [
                { ...field("title", "Document title"), maxLength: 200 },
                field("content", "Document content", "textarea"),
              ],
              "Ingest document",
              "/knowledge",
            )}
            <KnowledgePdfUpload
              busy={busy}
              onUpload={async (d) => {
                if (d.invalid) {
                  setError("Choose a PDF of at most 2 MB");
                  return;
                }
                await mutate("/knowledge/pdf", d);
              }}
            />
          </>
        )}
        {form(
          [
            field("query", "Find document evidence"),
            {
              key: "mode",
              label: "Retrieval mode",
              initial: "lexical",
              options: [
                { value: "lexical", label: "Keyword search" },
                {
                  value: "semantic",
                  label: "Semantic (requires configured embeddings)",
                },
                {
                  value: "hybrid",
                  label: "Hybrid (requires configured embeddings)",
                },
              ],
            },
          ],
          "Search knowledge",
          "/knowledge/search",
          (d) => ({
            query: d.query,
            semantic: d.mode === "semantic",
            hybrid: d.mode === "hybrid",
          }),
        )}
        {isRecord(result) && Array.isArray(result.results) && (
          <article className="panel">
            <h3>Retrieved evidence</h3>
            {result.results.filter(isRecord).map((r) => (
              <section key={String(r.id)} className="trace-row">
                <h4>
                  {text(r.title)} · evidence {Number(r.sequence) + 1}
                </h4>
                <p>{text(r.content)}</p>
              </section>
            ))}
            {!result.results.length && (
              <p className="muted">No matching document evidence.</p>
            )}
          </article>
        )}
        {records.map((d) => (
          <article className="panel" key={String(d.id)}>
            <h3>{text(d.title)}</h3>
            <p className="muted">
              {text(d.indexed_chunks)} / {text(d.chunk_count)} chunks have
              embeddings
            </p>
            {manage && (
              <>
                {form(
                  [
                    {
                      ...field("offset", "Start chunk (zero-based)", "number"),
                      initial: 0,
                    },
                  ],
                  "Reindex next four chunks",
                  "/knowledge/documents/" + d.id + "/reindex",
                )}
                <button type="button"
                  className="danger"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "Remove this document from retrieval? Historical workflow evidence will remain.",
                      )
                    )
                      void mutate("/knowledge/documents/" + d.id + "/remove", {
                        confirm: true,
                      });
                  }}
                >
                  Remove document from index
                </button>
              </>
            )}
          </article>
        ))}
      </>
    );
  } else {
    let editor: ReactNode = null;
    if (page === "customers" && planning)
      editor = form(
        [field("name", "Customer name"), field("code", "Code")],
        "Create customer",
        "/customers",
      );
    if (page === "products" && planning)
      editor = form(
        [field("name", "Product name"), field("sku", "SKU")],
        "Create product",
        "/products",
      );
    if (page === "warehouses" && warehouse)
      editor = form(
        [field("name", "Warehouse name")],
        "Create warehouse",
        "/warehouses",
      );
    if (page === "suppliers" && planning)
      editor = form(
        [field("name", "Supplier name")],
        "Create supplier",
        "/suppliers",
      );
    if (page === "inventory" && warehouse)
      editor = form(
        [
          select("product_id", "Product", "products"),
          select("warehouse_id", "Warehouse", "warehouses"),
          field("quantity", "Quantity", "number"),
        ],
        "Save stock",
        "/inventory",
      );
    if (page === "offers" && planning)
      editor = form(
        [
          select("supplier_id", "Supplier", "suppliers"),
          select("product_id", "Product", "products"),
          {
            ...field("price", "Unit price ₹", "number"),
            min: 0.01,
            step: 0.01,
          },
          field("capacity", "Capacity", "number"),
          field("lead_days", "Lead days", "number"),
        ],
        "Save quotation",
        "/offers",
        (d) => ({
          supplier_id: d.supplier_id,
          product_id: d.product_id,
          capacity: d.capacity,
          lead_days: d.lead_days,
          price_paise: Math.round(Number(d.price) * 100),
        }),
      );
    if (page === "orders" && planning)
      editor = form(
        [
          {
            key: "customer_id",
            label: "Customer",
            options: opts((lookup.customers ?? []).filter((c) => c.active)),
          },
          select("product_id", "Product", "products"),
          { ...field("quantity", "Quantity", "number"), min: 1 },
          { ...field("deadline_days", "Deadline days", "number"), min: 1 },
        ],
        "Create order",
        "/orders",
      );
    if (page === "disruptions")
      editor = (
        <>
          {planning && action("Detect disruptions", "/disruptions/detect")}
          {records.map((d) => {
            const st = isRecord(d.decision) ? d.decision : {};
            const manage = ["admin", "manager"].includes(role);
            const triage =
              manage ||
              ["procurement", "warehouse", "logistics"].includes(role);
            const submit = (a: string, fields: Field[], label: string) =>
              form(
                fields,
                label,
                "/disruptions/" + d.id + "/decision",
                (v) => ({ action: a, ...v }),
              );
            return (
              <article className="panel" key={String(d.id)}>
                <div className="actions" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                  <h3 style={{ margin: 0 }}>
                    {human(text(d.kind).toLowerCase())} · {text(d.customer)}
                  </h3>
                  <StatusIndicator label={human(text(d.status).toLowerCase())} />
                </div>
                <p>
                  {text(d.assignee ?? "Unassigned")}
                  {st.escalated ? " · Escalated" : ""}
                </p>
                {Boolean(st.reason) && <p>{text(st.reason)}</p>}
                {Boolean(st.resolution_basis) && (
                  <p>
                    Resolution basis:{" "}
                    {human(text(st.resolution_basis).toLowerCase())}
                  </p>
                )}
                {d.status !== "RESOLVED" && (
                  <>
                    {manage &&
                      submit(
                        "assign",
                        [
                          {
                            key: "assignee_id",
                            label: "Assigned member",
                            options: (lookup.team ?? [])
                              .filter((m) =>
                                [
                                  "admin",
                                  "manager",
                                  "procurement",
                                  "warehouse",
                                  "logistics",
                                ].includes(String(m.role)),
                              )
                              .map((m) => ({
                                value: String(m.user_id),
                                label:
                                  text(m.name ?? m.email ?? m.user_id) +
                                  " · " +
                                  text(m.role),
                              })),
                          },
                          {
                            ...field("reason", "Assignment reason"),
                            maxLength: 500,
                          },
                        ],
                        "Assign incident",
                      )}
                    {triage &&
                      !st.escalated &&
                      (manage || st.assignee_id === me?.id) &&
                      submit(
                        "escalate",
                        [
                          {
                            ...field("reason", "Escalation reason"),
                            maxLength: 500,
                          },
                        ],
                        "Escalate incident",
                      )}
                    {manage &&
                      submit(
                        "resolve",
                        [
                          {
                            ...field(
                              "reason",
                              "Resolution evidence or reference",
                            ),
                            maxLength: 500,
                          },
                        ],
                        "Resolve incident",
                      )}
                  </>
                )}
              </article>
            );
          })}
        </>
      );
    if (page === "manual_reservations" && warehouse)
      editor = (
        <>
          {form(
            [
              select("stock_id", "Stock", "inventory", "id"),
              select("order_id", "Order", "orders", "customer"),
              field("quantity", "Quantity", "number"),
            ],
            "Reserve stock",
            "/manual-reservations",
            (d) => ({ ...d, request_key: crypto.randomUUID() }),
          )}
          {records
            .filter((r) => r.status === "ACTIVE")
            .map((r) => (
              <div className="actions" key={String(r.id)}>
                {text(r.quantity)} units{" "}
                {action(
                  "Release reservation",
                  "/manual-reservations/" + r.id + "/release",
                )}
              </div>
            ))}
        </>
      );
    if (page === "quote_requests" && planning)
      editor = form(
        [
          select("supplier_id", "Supplier", "suppliers"),
          select("product_id", "Product", "products"),
          field("quantity", "Units", "number"),
          field("deadline_days", "Deadline days", "number"),
        ],
        "Request quotation",
        "/quote-requests",
        (d) => ({ ...d, request_key: crypto.randomUUID() }),
      );
    if (page === "transport-providers" && logistics)
      editor = form(
        [
          field("name", "Provider name"),
          field("capacity", "Capacity", "number"),
          { ...field("cost", "Cost ₹", "number"), step: 0.01 },
          field("lead_days", "Lead days", "number"),
        ],
        "Add transport provider",
        "/transport-providers",
        (d) => ({
          name: d.name,
          capacity: d.capacity,
          lead_days: d.lead_days,
          cost_paise: Math.round(Number(d.cost) * 100),
        }),
      );
    if (page === "supplier_performance" && planning)
      editor = form(
        [
          select("supplier_id", "Supplier", "suppliers"),
          field("promised_day", "Promised day", "number"),
          field("received_day", "Received day", "number"),
          field("ordered_units", "Ordered units", "number"),
          field("accepted_units", "Accepted units", "number"),
          field("reference", "Recorded reference"),
        ],
        "Record performance",
        "/supplier-performance",
      );
    if (page === "business_rules")
      editor = (
        <>
          {["admin", "manager"].includes(role) &&
            form(
              [
                select("product_id", "Product", "products"),
                field("daily_demand", "Daily demand", "number"),
                field("replenishment_days", "Replenishment days", "number"),
                field("safety_stock", "Safety stock", "number"),
                field(
                  "penalty_paise_per_unit_day",
                  "Penalty paise/unit/day",
                  "number",
                ),
              ],
              "Save business rule",
              "/business-rules",
            )}
          <article className="panel">
            <h3>Supplier minimum order quantities</h3>
            <Table rows={lookup.policies ?? []} />
            {["admin", "manager"].includes(role) && (
              <Form
                locale={locale}
                busy={busy}
                fields={[
                  {
                    key: "offer_id",
                    label: "Supplier quotation",
                    options: (lookup.policies ?? []).map((r) => ({
                      value: String(r.offer_id),
                      label: text(r.supplier) + " · " + text(r.product),
                    })),
                  },
                  {
                    ...field(
                      "minimum_order_units",
                      "Minimum order units",
                      "number",
                    ),
                    min: 1,
                    initial: 1,
                  },
                  {
                    ...field("reason", "Policy change reason"),
                    maxLength: 300,
                  },
                ]}
                label="Save supplier minimum"
                onSubmit={(d) =>
                  mutate("/offers/" + d.offer_id + "/minimum-order", {
                    minimum_order_units: d.minimum_order_units,
                    reason: d.reason,
                  })
                }
              />
            )}
          </article>
        </>
      );
    if (page === "shipment_schedules")
      editor = (
        <>
          {logistics &&
            form(
              [
                select("shipment_id", "Shipment", "shipments", "id"),
                select("provider_id", "Provider", "transport-providers"),
                field("ready_days", "Ready days", "number"),
              ],
              "Request shipment schedule",
              "/shipment-schedule-requests",
              (d) => ({ ...d, request_key: crypto.randomUUID() }),
            )}
          {(lookup.operations ?? [])
            .filter((r) => r.kind === "SHIPMENT_SCHEDULE")
            .map((r) => (
              <article key={String(r.id)} className="panel">
                <div className="actions" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                  <h3 style={{ margin: 0 }}>Schedule request</h3>
                  <StatusIndicator label={human(text(r.status).toLowerCase())} />
                </div>
                <Evidence data={r.payload} />
                {r.status === "AWAITING_APPROVAL" &&
                  finance &&
                  r.creator_id !== me?.id && (
                    <>
                      {action(
                        "Approve schedule",
                        "/shipment-schedule-requests/" + r.id + "/approve",
                      )}
                      {action(
                        "Reject schedule",
                        "/shipment-schedule-requests/" + r.id + "/reject",
                        {},
                        "danger",
                      )}
                    </>
                  )}
                {r.status === "APPROVED" &&
                  logistics &&
                  action(
                    "Apply schedule",
                    "/shipment-schedule-requests/" + r.id + "/execute",
                  )}
              </article>
            ))}
        </>
      );
    if (page === "route_matrices")
      editor = (
        <>
          {logistics && (
            <RouteEditor
              busy={busy}
              onSave={(d) => mutate("/route-matrices", d)}
            />
          )}{" "}
          {records.map((r) => (
            <article key={String(r.id)} className="panel">
              <h3>{text(r.name)}</h3>
              <button type="button"
                disabled={busy}
                onClick={() =>
                  void getResult("/route-matrices/" + r.id + "/optimize")
                }
              >
                Optimize route
              </button>
            </article>
          ))}
          {isRecord(result) && "status" in result && (
            <article className="panel">
              <h3>{human(text(result.status).toLowerCase())}</h3>
              <p>
                {Array.isArray(result.route)
                  ? result.route.join(" → ")
                  : text(result.reason)}
              </p>
              {result.minutes != null && (
                <p>{text(result.minutes)} travel minutes</p>
              )}
            </article>
          )}
        </>
      );
    if (page === "products" && planning)
      editor = (
        <>
          {editor}
          {records.length > 0 && (
            <div className="ie-edit-list">
              {records.map((r) => (
                <details key={String(r.id)}>
                  <summary>Edit {text(r.name)}</summary>
                  {form(
                    [
                      { ...field("name", "Name"), initial: String(r.name) },
                      { ...field("sku", "SKU"), initial: String(r.sku) },
                    ],
                    "Save changes",
                    "/products/" + r.id,
                  )}
                </details>
              ))}
            </div>
          )}
        </>
      );
    if (page === "suppliers" && planning)
      editor = (
        <>
          {editor}
          {records.length > 0 && (
            <div className="ie-edit-list">
              {records.map((r) => (
                <details key={String(r.id)}>
                  <summary>Edit {text(r.name)}</summary>
                  {form(
                    [
                      { ...field("name", "Name"), initial: String(r.name) },
                      options(
                        "active",
                        "Active",
                        ["true", "false"],
                        String(r.active),
                      ),
                    ],
                    "Save changes",
                    "/suppliers/" + r.id,
                    (d) => ({ ...d, active: d.active === "true" }),
                  )}
                </details>
              ))}
            </div>
          )}
        </>
      );
    if (page === "warehouses" && warehouse)
      editor = (
        <>
          {editor}
          {records.length > 0 && (
            <div className="ie-edit-list">
              {records.map((r) => (
                <details key={String(r.id)}>
                  <summary>Edit {text(r.name)}</summary>
                  {form(
                    [{ ...field("name", "Name"), initial: String(r.name) }],
                    "Save changes",
                    "/warehouses/" + r.id,
                  )}
                </details>
              ))}
            </div>
          )}
        </>
      );
    if (page === "customers" && planning)
      editor = (
        <>
          {editor}
          {records.length > 0 && (
            <div className="ie-edit-list">
              {records.map((r) => (
                <details key={String(r.id)}>
                  <summary>Edit {text(r.name)}</summary>
                  {form(
                    [
                      { ...field("name", "Name"), initial: String(r.name) },
                      { ...field("code", "Code"), initial: String(r.code) },
                      options(
                        "active",
                        "Active",
                        ["true", "false"],
                        String(r.active),
                      ),
                    ],
                    "Save changes",
                    "/customers/" + r.id,
                    (d) => ({ ...d, active: d.active === "true" }),
                  )}
                </details>
              ))}
            </div>
          )}
        </>
      );
    if (page === "workflow_jobs" && planning)
      editor = (
        <>
          {action(
            "Queue recovery workflows",
            "/workflow-jobs/enqueue?locale=" + encodeURIComponent(locale),
          )}
          {action(
            "Process domain events",
            "/workflow-events/process?locale=" + encodeURIComponent(locale),
          )}
          {records.map((r) => (
            <article className="panel" key={String(r.id)}>
              <div className="actions" style={{ justifyContent: "space-between", marginBottom: 6 }}>
                <h3 style={{ margin: 0 }}>Recovery workflow</h3>
                <StatusIndicator label={human(text(r.status).toLowerCase())} />
              </div>
              <p>
                {text(r.steps_completed)} of {text(r.steps_total)} tools
                completed · {text(r.locale ?? "en")}
              </p>
              {isRecord(r.localized_summary) && (
                <p lang={String(r.localized_summary.language ?? "en")}>
                  {text(r.localized_summary.text)}
                </p>
              )}
              <progress
                aria-label="Workflow progress"
                max={Number(r.steps_total) || 1}
                value={Number(r.steps_completed) || 0}
              />
              {Array.isArray(r.events) &&
                r.events.filter(isRecord).map((e) => (
                  <p className="muted" key={String(e.trace_id)}>
                    {text(e.agent)} · {human(text(e.tool))} ·{" "}
                    {Math.round(Number(e.duration_ms))} ms
                  </p>
                ))}
              {Number(r.next_attempt_at) > Date.now() / 1000 && (
                <p className="muted">
                  Retry scheduled for{" "}
                  {new Date(
                    Number(r.next_attempt_at) * 1000,
                  ).toLocaleTimeString()}
                </p>
              )}
              {r.status === "QUEUED" && (
                <button
                  disabled={
                    busy || Number(r.next_attempt_at) > Date.now() / 1000
                  }
                  onClick={() => void continueWorkflow(r)}
                >
                  Run / resume workflow
                </button>
              )}
              {r.status === "FAILED" &&
                Number(r.manual_retries) < 2 &&
                action(
                  "Retry failed workflow",
                  "/workflow-jobs/" + r.id + "/retry",
                )}
              {r.status === "COMPLETED" &&
                r.run_id != null &&
                r.requested_by === me?.id &&
                action(
                  "Request recovery approval",
                  "/agent-runs/" + r.run_id + "/request-approval",
                )}
            </article>
          ))}
        </>
      );
    const flatEditor = [
      "disruptions",
      "shipment_schedules",
      "workflow_jobs",
    ].includes(page);
    body = (
      <>
        {editor && (
          <section
            className={`record-editor${flatEditor ? " ie-editor-flat" : ""}`}
            key={page}
          >
            <h2>{ui(locale, "Manage records")}</h2>
            {editor}
          </section>
        )}
        {pagingConfig[page] && (
          <details className="panel">
            <summary>Search and filter records</summary>
            <Form
              locale={locale}
              key={page + "-" + JSON.stringify(query)}
              busy={busy}
              fields={[
                {
                  key: "q",
                  label: "Search records",
                  optional: true,
                  initial: query.q,
                },
                {
                  key: "sort",
                  label: "Sort records",
                  options: ["id", ...pagingConfig[page].sort].map((v) => ({
                    value: v,
                    label: v === "id" ? "Default order" : human(v),
                  })),
                  initial: query.sort,
                },
                {
                  key: "descending",
                  label: "Sort direction",
                  options: [
                    { value: "false", label: "Ascending" },
                    { value: "true", label: "Descending" },
                  ],
                  initial: String(query.descending),
                },
                ...(pagingConfig[page].filter.length
                  ? [
                      {
                        key: "status",
                        label: "Filter status",
                        optional: true,
                        options: pagingConfig[page].filter.map((v) => ({
                          value: v,
                          label: human(v.toLowerCase()),
                        })),
                        initial: query.status,
                      },
                    ]
                  : []),
              ]}
              label="Apply filters"
              onSubmit={async (d) => {
                setQuery({
                  q: String(d.q ?? "").trim(),
                  sort: String(d.sort),
                  descending: d.descending === "true",
                  status: String(d.status ?? ""),
                  offset: 0,
                });
              }}
            />
            <div className="ie-table-pager" style={{ marginTop: 10 }}>
              <button
                type="button"
                className="secondary ie-btn-compact"
                disabled={busy || query.offset === 0}
                onClick={() =>
                  setQuery((q) => ({
                    ...q,
                    offset: Math.max(0, q.offset - 25),
                  }))
                }
              >
                Previous page
              </button>
              <span className="ie-table-count">
                {total
                  ? String(query.offset + 1) +
                    "–" +
                    Math.min(query.offset + 25, total) +
                    " of " +
                    total
                  : "0 records"}
              </span>
              <button
                type="button"
                className="secondary ie-btn-compact"
                disabled={busy || query.offset + 25 >= total}
                onClick={() =>
                  setQuery((q) => ({ ...q, offset: q.offset + 25 }))
                }
              >
                Next page
              </button>
            </div>
          </details>
        )}
        {page === "agent_runs" && records.filter((run) =>
          ["RUNNING", "FAILED"].includes(String(run.status)) &&
          isRecord(run.result) && run.result.checkpoint_available === true
        ).map((run) => (
          <div className="inline-actions" key={String(run.id)}>
            <span>Agent run {String(run.id).slice(0, 8)} · {String(run.status).toLowerCase()}</span>
            <button type="button" className="secondary" disabled={busy} onClick={() => resumeSavedAgent(run)}>
              Resume checkpoint
            </button>
          </div>
        ))}
        <h2 className="records-heading">{ui(locale, "Records")}</h2>
        <Table
          serverPaged={!!pagingConfig[page]}
          rows={
            page === "inventory"
              ? records.map((r) => ({
                  ...r,
                  product:
                    lookup.products?.find((x) => x.id === r.product_id)?.name ??
                    "Unavailable product",
                  warehouse:
                    lookup.warehouses?.find((x) => x.id === r.warehouse_id)
                      ?.name ?? "Unavailable warehouse",
                  available: Number(r.quantity) - Number(r.reserved),
                }))
              : records
          }
        />
      </>
    );
  }
  const pageDescriptions: Record<string, string> = {
    dashboard:
      "Track order fulfillment, available stock, exceptions and approvals across your organization.",
    communications: "Manage provider readiness, consent-gated WhatsApp and SMS messages, operational email and durable delivery history.",
    replenishment:
      "Review configured reorder thresholds and current unreserved inventory. No purchase is placed automatically.",
    warehouses:
      "Manage storage locations and review stock balances for each warehouse.",
    integrated:
      "Compare procurement and transportation candidates against recorded constraints. No booking or purchase is made.",
    quote_requests:
      "Record supplier quotations in Supplier quotations first, then link the response here. Selection creates a purchase request that still requires separate approval.",
    actiontools:
      "Select required business records. Approval and permissions are checked again on the server.",
    knowledge:
      "Organization-scoped document evidence. Retrieved text is untrusted evidence, not executable instructions. Avoid uploading confidential material until production security review is complete.",
  };
  const groupIndex = String(
    Math.max(
      1,
      groups.findIndex((g) => g.key === activeGroup.key) + 1,
    ),
  ).padStart(2, "0");
  const hasInlineResultView = [
    "copilot",
    "twin",
    "integrated",
    "knowledge",
    "conversations",
    "route_matrices",
    "reports",
  ].includes(page);
  const showBottomEvidence =
    result !== null &&
    ((isRecord(result) && typeof result.token === "string") ||
      !hasInlineResultView);
  const handleOrgChange = (orgId: string) => {
    setRecords([]);
    setLookup({});
    setDashboard(null);
    setResult(null);
    setQuery(initialQuery);
    setTotal(0);
    setOrg(me?.organizations.find((o) => o.id === orgId) ?? null);
    setPage("dashboard");
  };
  const handleLogout = () => {
    void perform(async () => {
      await api("/auth/logout", {});
      identityRequest.current++;
      setMe(null);
      setOrg(null);
      setRecords([]);
      setLookup({});
      setDashboard(null);
      setResult(null);
      setPage("dashboard");
    });
  };
  return (
    <>
      {!me ? (
        <ApplicationHeader
          brandTitle="SupplyMind AI"
          brandSubtitle={ui(locale, "Operations console")}
          locales={locales}
          locale={locale}
          onLocaleChange={setLocale}
          busy={busy}
          showWorkspaceControls={false}
        />
      ) : (
        <div className="ie-shell-header">
          <ApplicationHeader
            brandTitle="SupplyMind AI"
            brandSubtitle={ui(locale, "Operations console")}
            locales={locales}
            locale={locale}
            onLocaleChange={setLocale}
            orgs={me.organizations}
            org={org}
            onOrgChange={handleOrgChange}
            userName={me.name}
            roleLabel={role ? human(role) : "No org"}
            busy={busy}
            canRefresh={Boolean(org)}
            refreshLabel={t(locale, "refresh")}
            onRefresh={() => void perform(load)}
            logoutLabel={t(locale, "logout")}
            onLogout={handleLogout}
            menuOpen={menuOpen}
            onToggleMenu={() => setMenuOpen((v) => !v)}
            showWorkspaceControls={true}
          />
          {org && ["admin", "manager"].includes(role) && locale !== "en" && (
            <div className="inline-actions" role="group" aria-label="Interface translation">
              <button type="button" className="secondary" disabled={busy} onClick={translateUiCatalog}>
                Translate remaining interface labels with Sarvam
              </button>
              <span className="muted">Sends fixed UI labels only; not business records.</span>
            </div>
          )}
          <PrimaryNavigation
            groups={groups}
            activeGroupKey={activeGroup.key}
            allowed={allowed}
            labelFor={(label) => ui(locale, label)}
            busy={busy}
            hasOrg={Boolean(org)}
            onNavigate={navigate}
            onOpenProfile={() => setPage("profile")}
            menuOpen={menuOpen}
          />
          {org && (
            <SubNavBar
              pages={activeGroup.pages.filter(allowed)}
              activePage={page}
              labelFor={(k) => ui(locale, sections[k])}
              busy={busy}
              onNavigate={navigate}
            />
          )}
        </div>
      )}
      {!translated(locale) && (
        <p className="language-note">{localeStatus(locale)}</p>
      )}
      {!me ? (
        <main className="welcome">
          <section>
            <span className="eyebrow">EVIDENCE · APPROVAL · EXECUTION</span>
            <h1>Plan for disruption. Recover with confidence.</h1>
            <p>
              Analyze recorded inventory, compare recovery candidates, and
              execute authorized internal operations with a traceable audit
              history.
            </p>
            <div className="ie-broadsheet-list" aria-label="Operating principles">
              <div>
                <span>01</span>
                <strong>Evidence</strong>
                <small>Tool-backed stock, offer and route checks</small>
              </div>
              <div>
                <span>02</span>
                <strong>Approval</strong>
                <small>Independent review before execution</small>
              </div>
              <div>
                <span>03</span>
                <strong>Execution</strong>
                <small>Internal records with audit trail</small>
              </div>
            </div>
            <p className="muted">
              Internal planning and approvals. External purchasing, carrier
              booking and payments are disabled. Use non-sensitive records until
              security review is complete.
            </p>
            <div className="publiclinks">
              <a href="/about">About</a>
              <a href="/features">Features</a>
              <a href="/help">Help</a>
              <a href="/faq">FAQ</a>
              <a href="/contact">Contact</a>
            </div>
          </section>
          <article className="panel">
            <h2>{t(locale, "signin")}</h2>
            {checkingSession && (
              <p className="muted" role="status">
                Connecting to backend and checking session… Free hosting may
                take a little longer to start.
              </p>
            )}
            {error && (
              <p role="alert" className="form-hint">
                {error}
              </p>
            )}
            <Form
              locale={locale}
              busy={busy || checkingSession}
              label={t(locale, "signin")}
              fields={[
                field("email", t(locale, "email"), "email"),
                field("password", t(locale, "password"), "password"),
              ]}
              onSubmit={(d) =>
                perform(async () => {
                  await api("/auth/login", d);
                  await identity(true);
                })
              }
            />
            <p className="muted">Or continue with your verified Google account.</p>
            <a href="/api/v1/auth/google/start" className="button secondary">
              Continue with Google
            </a>
            <details>
              <summary>{t(locale, "register")}</summary>
              <Form
                locale={locale}
                busy={busy || checkingSession}
                label={t(locale, "register")}
                fields={[
                  field("name", "Name"),
                  field("email", t(locale, "email"), "email"),
                  field("password", "Password (12+ characters)", "password"),
                ]}
                onSubmit={(d) =>
                  perform(async () => {
                    await api("/auth/register", d);
                    await identity(true);
                  })
                }
              />
            </details>
            <details>
              <summary>Forgot password?</summary>
              <Form
                locale={locale}
                fields={[field("email", "Email", "email")]}
                label="Request reset code"
                busy={busy}
                onSubmit={(d) =>
                  perform(async () => {
                    await api("/auth/request-password-reset", d);
                    setNotice("If eligible, a reset code was requested.");
                  })
                }
              />
              <Form
                locale={locale}
                fields={[
                  field("token", "Reset code"),
                  field("password", "New password", "password"),
                ]}
                label="Reset password"
                busy={busy}
                onSubmit={(d) =>
                  perform(async () => {
                    await api("/auth/reset-password", d);
                    setNotice("Sign in with your new password.");
                  })
                }
              />
            </details>
          </article>
        </main>
      ) : (
        <main className="workspace">
          <PageHeading
            index={org ? groupIndex : "00"}
            eyebrow={org ? ui(locale, activeGroup.label) : "Account setup"}
            title={
              org
                ? page === "dashboard"
                  ? t(locale, page)
                  : ui(locale, sections[page])
                : "Set up your workspace"
            }
            description={org ? ui(locale, pageDescriptions[page]) : undefined}
          />
          {(!org || page === "profile") && (
            <article className="panel">
              <h3>Organization settings</h3>
              <p className="muted">
                Create an organization or join an existing team. External
                transactions are disabled.
              </p>
              <details>
                <summary>Create an organization</summary>
                <Form
                  locale={locale}
                  busy={busy}
                  fields={[
                    field("name", "Name"),
                    field("budget", "Budget ₹", "number"),
                  ]}
                  label="Create organization"
                  onSubmit={(d) =>
                    perform(async () => {
                      await api("/organizations", {
                        name: d.name,
                        budget_paise: Number(d.budget) * 100,
                        demo: true,
                      });
                      await identity();
                    })
                  }
                />
              </details>
              <details>
                <summary>Join team</summary>
                <Form
                  locale={locale}
                  busy={busy}
                  fields={[field("token", "Invitation code")]}
                  label="Accept invitation"
                  onSubmit={(d) =>
                    perform(async () => {
                      await api("/invitations/accept", d);
                      await identity();
                    })
                  }
                />
              </details>
            </article>
          )}
          {busy && page !== "profile" && (
            <LoadingState message="Loading workspace…" />
          )}
          {org || page === "profile" ? (
            <div aria-busy={busy}>{body}</div>
          ) : (
            <p className="muted">
              Your workspace starts with no business records.
            </p>
          )}
          {showBottomEvidence && (
            <article className="panel">
              <h3>Operation evidence</h3>
              {isRecord(result) && typeof result.token === "string" ? (
                <div className="credential-result">
                  <p>Copy this credential privately. It is shown only once.</p>
                  <code>{result.token}</code>
                </div>
              ) : (
                <Evidence data={result} />
              )}
            </article>
          )}
        </main>
      )}
      {(busy || error || notice) && (
        <div role="status" className={"status " + (error ? "error" : "")}>
          {error || notice || (busy ? t(locale, "loading") : "")}
        </div>
      )}
      <footer>
        SupplyMind AI · Internal operations only · Workspace 0.3.1
      </footer>
    </>
  );
}
