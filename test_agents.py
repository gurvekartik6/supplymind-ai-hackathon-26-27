
import json

from sqlalchemy import select

from app.db import Session, Order, Organization
from app.main import snapshot
from app.agent_team import (
    run_agent_team,
    AGENT_CONFIG,
    WORKFLOW_AGENTS,
)
from app.tools import REGISTRY


def print_section(title):
    print("\n" + "=" * 70)
    print(title)
    print("=" * 70)


def show_registered_tools():
    print_section("AGENT TOOL REGISTRY CHECK")

    for agent_key, config in AGENT_CONFIG.items():
        print(f"\n{config['name']}")

        for tool_name in config["tools"]:
            status = (
                "REGISTERED"
                if tool_name in REGISTRY
                else "MISSING"
            )
            print(f"  {tool_name}: {status}")


def choose_existing_order():
    print_section("EXISTING OPEN ORDERS")

    with Session() as session:
        orders = session.scalars(
            select(Order)
            .where(Order.status == "OPEN")
            .order_by(Order.id)
        ).all()

        if not orders:
            print("No OPEN orders found.")
            print(
                "Create or identify a suitable demo order "
                "through the application before testing."
            )
            return None

        for index, order in enumerate(orders, start=1):
            organization = session.get(
                Organization,
                order.org_id
            )

            org_name = (
                organization.name
                if organization
                else "Unknown organization"
            )

            print(
                f"{index}. "
                f"Organization: {org_name} | "
                f"Order ID: {order.id} | "
                f"Quantity: {order.quantity} | "
                f"Deadline: {order.deadline_days} days"
            )

        choice = input(
            "\nEnter the number of the order to test: "
        ).strip()

        if not choice.isdigit():
            print("Invalid selection.")
            return None

        index = int(choice) - 1

        if index < 0 or index >= len(orders):
            print("Order selection is out of range.")
            return None

        selected_id = orders[index].id
        return selected_id


def main():
    print_section("SUPPLYMIND SIX-AGENT TEST")

    show_registered_tools()

    order_id = choose_existing_order()

    if not order_id:
        return

    workflow = input(
        "\nChoose workflow "
        "(inventory/procurement/logistics/recovery/"
        "resilience/governance/simulation/auto): "
    ).strip().lower()

    if workflow not in list(WORKFLOW_AGENTS) + ["auto"]:
        print("Invalid workflow.")
        return

    message = input(
        "\nEnter the supply-chain request: "
    ).strip()

    if not message:
        print("Request cannot be empty.")
        return

    # Read the selected order and build its snapshot.
    with Session() as session:
        order = session.get(Order, order_id)

        if not order:
            print("Selected order no longer exists.")
            return

        business_snapshot = snapshot(
            session,
            order.org_id,
            order.id
        )

    print_section("RUNNING AGENT TEAM")
    print("Workflow:", workflow)
    print("Order ID:", order_id)
    print("Request:", message)

    result = run_agent_team(
        message=message,
        snapshot=business_snapshot,
        workflow=workflow
    )

    print_section("EXECUTION SUMMARY")

    print("Mode:", result.get("mode"))
    print("Workflow:", result.get("workflow"))
    print("Selected agents:")

    for agent in result.get("selected_agents", []):
        print(" -", agent)

    print(
        "External commitments:",
        result.get("external_commitments")
    )

    print_section("SPECIALIST AGENT OUTPUTS")

    for key, output in result.get(
        "agent_outputs", {}
    ).items():

        print("\nAgent:", output.get("agent"))
        print("Status:", output.get("status"))

        print(
            "Tools executed:",
            output.get("tools_executed")
        )

        analysis = output.get("analysis", {})

        print(
            "Reasoning mode:",
            analysis.get("reasoning_mode")
        )

        print("Summary:", analysis.get("summary"))

        print("Findings:")
        for item in analysis.get("findings", []):
            print(" -", item)

        print("Risks:")
        for item in analysis.get("risks", []):
            print(" -", item)

        print("Recommendations:")
        for item in analysis.get("recommendations", []):
            print(" -", item)

        print(
            "Evidence references:",
            analysis.get("evidence_refs")
        )

    print_section("TOOL EXECUTION EVENTS")

    for event in result.get("events", []):
        print(
            f"{event.get('agent')} | "
            f"{event.get('tool')} | "
            f"{event.get('status')} | "
            f"{event.get('duration_ms')} ms"
        )

        if event.get("error_type"):
            print("Error:", event["error_type"])

        print("Trace ID:", event.get("trace_id"))

    print_section("FINAL MANAGER REPORT")

    print(
        json.dumps(
            result.get("final_report", {}),
            indent=4,
            ensure_ascii=False
        )
    )

    print_section("COMPLETE RAW RESULT")

    print(
        json.dumps(
            result,
            indent=4,
            ensure_ascii=False,
            default=str
        )
    )


if __name__ == "__main__":
    main()
