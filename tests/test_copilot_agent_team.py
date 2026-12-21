"""Integration tests for multi-agent /copilot and /agent-team orchestration."""
import json
import os
import tempfile
import unittest
import uuid
from pathlib import Path
from unittest import mock

# Always use an isolated test database; never touch local or production DBs.
from urllib.parse import urlsplit

_test_url = os.environ.get("SUPPLYMIND_TEST_DATABASE_URL")
if _test_url:
    _parsed = urlsplit(_test_url)
    if (
        _parsed.scheme not in ("postgresql", "postgresql+psycopg")
        or _parsed.hostname not in ("localhost", "127.0.0.1")
        or _parsed.path != "/supplymind_test"
    ):
        raise RuntimeError("Refusing non-disposable PostgreSQL test target")
    os.environ["DATABASE_URL"] = _test_url
else:
    _TEST_DIR = tempfile.TemporaryDirectory()
    os.environ["DATABASE_URL"] = "sqlite:///" + (Path(_TEST_DIR.name) / "copilot_tests.db").as_posix()
os.environ["APP_ENV"] = "test"
for _key in (
    "RENDER",
    "ENABLE_LOCAL_MODEL",
    "ENABLE_HOSTED_AI",
    "ALLOW_HOSTED_AI_DATA",
    "ENABLE_ACCOUNT_EMAIL",
    "REQUIRE_VERIFIED_EMAIL",
    "ENABLE_EMBEDDED_WORKER",
    "ENABLE_HOSTED_MCP",
    "ENABLE_WORKFLOW_WORKER",
):
    os.environ[_key] = "false"

from fastapi.testclient import TestClient

from app.main import app
from app.db import engine
from app import agent_team
from app.agent_team import AGENT_CONFIG, AGENT_ORDER, WORKFLOW_AGENTS
from app.intelligence import TEMPLATES


def tearDownModule():
    engine.dispose()

H = {"X-SupplyMind-Request": "1"}
PW = "demonstration-password-123"


def post(client, url, data=None, expected=200):
    response = client.post("/api/v1" + url, json=data or {}, headers=H)
    assert response.status_code == expected, (url, response.status_code, response.text)
    return response.json()


def get(client, url, expected=200):
    response = client.get("/api/v1" + url)
    assert response.status_code == expected, (url, response.status_code, response.text)
    return response.json()


def create_env():
    suffix = uuid.uuid4().hex
    admin = TestClient(app, client=("198.18." + str(int(suffix[:2], 16)) + "." + str(int(suffix[2:4], 16)), 51000))
    finance = TestClient(app, client=("198.19." + str(int(suffix[:2], 16)) + "." + str(int(suffix[2:4], 16)), 51001))
    outsider = TestClient(app, client=("198.20." + str(int(suffix[:2], 16)) + "." + str(int(suffix[2:4], 16)), 51002))
    admin.__enter__()
    finance.__enter__()
    outsider.__enter__()
    for client, tag in [(admin, "admin"), (finance, "finance"), (outsider, "outside")]:
        post(client, "/auth/register", {"name": tag, "email": f"{tag}{suffix}@example.test", "password": PW}, 201)
    org = post(admin, "/organizations", {"name": "CopilotTestOrg", "budget_paise": 300000000, "demo": True}, 201)
    root = "/organizations/" + org["id"]
    inv = post(admin, root + "/invitations", {"email": f"finance{suffix}@example.test", "role": "finance"}, 201)
    post(finance, "/invitations/accept", {"token": inv["token"]})
    order = post(admin, root + "/demo-seed")["order_id"]
    return admin, finance, outsider, root, order


def close_env(*clients):
    for client in clients:
        client.__exit__(None, None, None)


class CopilotMultiAgentTests(unittest.TestCase):
    def setUp(self):
        self.admin, self.finance, self.outsider, self.root, self.order = create_env()

    def tearDown(self):
        close_env(self.admin, self.finance, self.outsider)

    def _assert_structured_response(self, run, expected_workflow):
        self.assertIn(run["status"], ("COMPLETED", "PARTIAL", "FAILED"))
        result = run["result"]
        self.assertEqual(result["mode"], "multi_agent_langgraph")
        self.assertEqual(result["workflow"], expected_workflow)
        self.assertEqual(result["execution_status"], run["status"])
        self.assertIs(result["external_commitments"], False)
        self.assertEqual(result["external_commitment_status"], "NONE_EXECUTED")
        self.assertIsInstance(result["selected_agents"], list)
        self.assertIsInstance(result["agent_outputs"], dict)
        self.assertIsInstance(result["events"], list)
        self.assertIsInstance(result["trace_ids"], list)
        self.assertEqual(result["trace_ids"], [e["trace_id"] for e in result["events"]])
        self.assertIsInstance(result["final_report"], dict)
        self.assertIs(result["final_report"]["approval_required"], True)
        self.assertIn("executive_summary", result["final_report"])
        self.assertIn("recommended_actions", result["final_report"])
        self.assertIn("major_risks", result["final_report"])

    def test_all_explicit_workflows_via_copilot(self):
        before_inv = get(self.admin, self.root + "/records/inventory")
        for workflow, expected_agents in WORKFLOW_AGENTS.items():
            with self.subTest(workflow=workflow):
                run = post(
                    self.admin,
                    self.root + "/copilot",
                    {"order_id": self.order, "message": f"Run {workflow} review", "workflow": workflow, "locale": "en"},
                )
                self._assert_structured_response(run, workflow)
                self.assertEqual(run["status"], "COMPLETED")
                result = run["result"]
                self.assertEqual(result["selected_agents"], expected_agents)
                self.assertEqual(result["selection_mode"], "explicit_workflow")
                self.assertEqual(list(result["agent_outputs"].keys()), expected_agents)
                self.assertEqual(result["failed_tools"], [])
                self.assertEqual(result["summary"]["status"], "COMPLETED")
                self.assertEqual(result["summary"]["agents_completed"], len(expected_agents))
                self.assertEqual(result["summary"]["agents_partial"], 0)
                self.assertEqual(result["summary"]["agents_failed"], 0)
                self.assertEqual(result["summary"]["tools_failed"], 0)
                self.assertEqual(result["summary"]["tools_completed"], len(result["events"]))
                self.assertTrue(result["knowledge_retrieved_before_selection"])
                self.assertEqual(result["retrieval_mode"], "lexical")
                self.assertEqual(result["localized_summary"]["language"], "en")
                self.assertFalse(result["localized_summary"]["fallback"])
                self.assertEqual(result["prior_turns_used"], 0)

        self.assertEqual(get(self.admin, self.root + "/records/inventory"), before_inv)
        self.assertEqual(get(self.admin, self.root + "/records/purchases"), [])
        self.assertEqual(get(self.admin, self.root + "/records/plans"), [])
        self.assertEqual(get(self.admin, self.root + "/dashboard")["committed_paise"], 0)

    def test_auto_workflow_without_model(self):
        cases = [
            ("Analyze stock shortage in warehouse", ["inventory", "validation"]),
            ("Compare supplier quotes", ["procurement", "validation"]),
            ("Check delivery carrier shipment", ["logistics", "validation"]),
            ("Optimize best plan for minimum cost", ["optimization", "validation"]),
            ("Simulate supplier failure scenario", ["procurement", "risk", "validation"]),
            ("Validate budget policy constraints", ["validation"]),
            ("Build a recovery plan for this order", AGENT_ORDER),
            ("Help me review this order", AGENT_ORDER),
        ]
        for message, expected_agents in cases:
            with self.subTest(message=message):
                run = post(
                    self.admin,
                    self.root + "/copilot",
                    {"order_id": self.order, "message": message, "workflow": "auto", "locale": "en"},
                )
                self._assert_structured_response(run, "auto")
                self.assertEqual(run["status"], "COMPLETED")
                result = run["result"]
                self.assertEqual(result["selection_mode"], "keyword_router")
                self.assertEqual(result["selected_agents"], expected_agents)

    def test_auto_workflow_with_mocked_model_and_approval_enforced(self):
        def fake_model_request(path, payload, timeout=8):
            system = payload["messages"][0]["content"]
            user_data = json.loads(payload["messages"][1]["content"])
            if "Manager Agent" in system:
                return {"choices": [{"message": {"content": json.dumps({"agents": ["inventory", "procurement"]})}}]}
            if "final SupplyMind AI Manager" in system:
                # Even if model asks to skip approval, backend must force approval_required=True.
                return {
                    "choices": [
                        {
                            "message": {
                                "content": json.dumps(
                                    {
                                        "executive_summary": "Reviewed inventory, procurement and validation evidence.",
                                        "recommended_actions": ["Review Supplier B quote before approval."],
                                        "major_risks": ["No external commitment has been executed."],
                                        "approval_required": False,
                                    }
                                )
                            }
                        }
                    ]
                }
            refs = [e["trace_id"] for e in user_data.get("evidence", [])]
            return {
                "choices": [
                    {
                        "message": {
                            "content": json.dumps(
                                {
                                    "summary": "Evidence checked.",
                                    "findings": ["Checked tool outputs."],
                                    "risks": ["Needs approval."],
                                    "recommendations": [],
                                    "evidence_refs": refs[:1],
                                }
                            )
                        }
                    }
                ]
            }

        with (
            mock.patch.dict(os.environ, {"ENABLE_LOCAL_MODEL": "true", "LOCAL_CHAT_MODEL": "mock-model"}),
            mock.patch.object(agent_team, "model_request", side_effect=fake_model_request),
        ):
            run = post(
                self.admin,
                self.root + "/copilot",
                {"order_id": self.order, "message": "Investigate order options", "workflow": "auto", "locale": "en"},
            )

        self._assert_structured_response(run, "auto")
        self.assertEqual(run["status"], "COMPLETED")
        result = run["result"]
        self.assertEqual(result["selection_mode"], "llm_manager")
        self.assertEqual(result["selected_agents"], ["inventory", "procurement", "validation"])
        self.assertEqual(result["final_report"]["mode"], "llm_evidence_grounded")
        self.assertIs(result["final_report"]["approval_required"], True)
        for output in result["agent_outputs"].values():
            self.assertEqual(output["analysis"]["reasoning_mode"], "llm_evidence_grounded")

    def test_auto_workflow_model_unavailable_and_invalid_allowlist_fallback(self):
        with (
            mock.patch.dict(os.environ, {"ENABLE_LOCAL_MODEL": "true", "LOCAL_CHAT_MODEL": "mock-model"}),
            mock.patch.object(agent_team, "model_request", side_effect=RuntimeError("model down")),
        ):
            run = post(
                self.admin,
                self.root + "/copilot",
                {"order_id": self.order, "message": "Check stock shortage", "workflow": "auto", "locale": "en"},
            )
        self.assertEqual(run["status"], "COMPLETED")
        self.assertEqual(run["result"]["selection_mode"], "keyword_fallback")
        self.assertEqual(run["result"]["selected_agents"], ["inventory", "validation"])

        def bad_allowlist(path, payload, timeout=8):
            return {"choices": [{"message": {"content": json.dumps({"agents": ["execute_purchase"]})}}]}

        with (
            mock.patch.dict(os.environ, {"ENABLE_LOCAL_MODEL": "true", "LOCAL_CHAT_MODEL": "mock-model"}),
            mock.patch.object(agent_team, "model_request", side_effect=bad_allowlist),
        ):
            run2 = post(
                self.admin,
                self.root + "/copilot",
                {"order_id": self.order, "message": "Check carrier shipment", "workflow": "auto", "locale": "en"},
            )
        self.assertEqual(run2["status"], "COMPLETED")
        self.assertEqual(run2["result"]["selection_mode"], "keyword_fallback")
        self.assertEqual(run2["result"]["selected_agents"], ["logistics", "validation"])

    def test_agent_team_endpoint_compatibility_and_audit(self):
        run = post(
            self.admin,
            self.root + "/agent-team",
            {"order_id": self.order, "message": "Inventory check", "workflow": "inventory", "locale": "en"},
        )
        self._assert_structured_response(run, "inventory")
        self.assertEqual(run["status"], "COMPLETED")
        self.assertEqual(run["result"]["selected_agents"], ["inventory", "validation"])

        actions = [a["action"] for a in get(self.admin, self.root + "/records/audit")]
        self.assertIn("agent.team_run", actions)

        post(
            self.admin,
            self.root + "/copilot",
            {"order_id": self.order, "message": "Inventory check", "workflow": "inventory", "locale": "en"},
        )
        actions = [a["action"] for a in get(self.admin, self.root + "/records/audit")]
        self.assertIn("agent.run", actions)

    def test_knowledge_retrieval_and_localized_summary_preserved(self):
        doc = post(
            self.admin,
            self.root + "/knowledge",
            {"title": "Recovery SOP", "content": "Review stock shortage before contacting suppliers."},
            201,
        )
        run = post(
            self.admin,
            self.root + "/copilot",
            {"order_id": self.order, "message": "stock shortage review", "workflow": "recovery", "locale": "mr"},
        )
        self.assertEqual(run["status"], "COMPLETED")
        result = run["result"]
        self.assertEqual(result["knowledge_evidence"][0]["document_id"], doc["id"])
        self.assertTrue(result["knowledge_retrieved_before_selection"])
        loc = result["localized_summary"]
        self.assertEqual(loc["language"], "mr")
        self.assertFalse(loc["fallback"])
        self.assertEqual(loc["document_citations"][0]["document_id"], doc["id"])
        post(
            self.admin,
            self.root + "/copilot",
            {"order_id": self.order, "message": "stock", "workflow": "inventory", "locale": "xx"},
            422,
        )

    def test_auth_tenant_isolation_and_privacy(self):
        # Unauthenticated / missing header
        self.assertEqual(self.admin.post(f"/api/v1{self.root}/copilot", json={"order_id": self.order, "message": "hi"}).status_code, 403)
        # Outsider cannot access org
        post(self.outsider, self.root + "/copilot", {"order_id": self.order, "message": "hi"}, 404)
        # Outsider cannot use foreign order_id inside their own org
        other = post(self.outsider, "/organizations", {"name": "OtherOrg", "budget_paise": 0, "demo": True}, 201)
        post(self.outsider, f"/organizations/{other['id']}/copilot", {"order_id": self.order, "message": "hi"}, 404)
        # Admin run is private to admin
        post(self.admin, self.root + "/copilot", {"order_id": self.order, "message": "Stock review", "workflow": "inventory"})
        self.assertEqual(get(self.finance, self.root + "/records/agent_runs"), [])
        self.assertEqual(len(get(self.admin, self.root + "/records/agent_runs")), 1)

    def test_partial_and_failed_tool_handling_and_unavailable_tool_validation(self):
        orig_run_read = agent_team.run_read_tool

        def fail_one(name, snap):
            if name == "detect_stock_shortage":
                raise RuntimeError("secret-db-password-never-leak")
            return orig_run_read(name, snap)

        with mock.patch.object(agent_team, "run_read_tool", side_effect=fail_one):
            run = post(
                self.admin,
                self.root + "/copilot",
                {"order_id": self.order, "message": "Recovery review", "workflow": "recovery", "locale": "en"},
            )
        self._assert_structured_response(run, "recovery")
        self.assertEqual(run["status"], "PARTIAL")
        result = run["result"]
        self.assertNotIn("secret-db-password-never-leak", json.dumps(result))
        self.assertIn("detect_stock_shortage", result["failed_tools"])
        self.assertNotIn("detect_stock_shortage", result["selected_tools"])
        self.assertEqual(result["agent_outputs"]["inventory"]["status"], "PARTIAL")
        self.assertEqual(result["agent_outputs"]["inventory"]["tools_failed"], ["detect_stock_shortage"])
        self.assertEqual(result["summary"]["agents_partial"], 1)
        self.assertEqual(result["summary"]["tools_failed"], 1)
        # Partial recovery run cannot request approval!
        post(self.admin, f"{self.root}/agent-runs/{run['id']}/request-approval", expected=409)

        # Unregistered tool validation
        patched_cfg = {k: {**v, "tools": list(v["tools"])} for k, v in AGENT_CONFIG.items()}
        patched_cfg["inventory"]["tools"].append("nonexistent_tool_xyz")
        with mock.patch.dict(agent_team.AGENT_CONFIG, patched_cfg, clear=True):
            run_unavail = post(
                self.admin,
                self.root + "/copilot",
                {"order_id": self.order, "message": "Inventory review", "workflow": "inventory", "locale": "en"},
            )
        self.assertEqual(run_unavail["status"], "PARTIAL")
        bad_events = [e for e in run_unavail["result"]["events"] if e["tool"] == "nonexistent_tool_xyz"]
        self.assertEqual(len(bad_events), 1)
        self.assertEqual(bad_events[0]["status"], "FAILED")
        self.assertEqual(bad_events[0]["error_type"], "ToolUnavailable")
        self.assertNotIn("nonexistent_tool_xyz", run_unavail["result"]["selected_tools"])
        self.assertIn("nonexistent_tool_xyz", run_unavail["result"]["failed_tools"])

        # All tools fail -> FAILED status and no fabricated recommendations from empty {}
        with mock.patch.object(agent_team, "run_read_tool", side_effect=RuntimeError("boom")):
            run_fail = post(
                self.admin,
                self.root + "/copilot",
                {"order_id": self.order, "message": "Governance check", "workflow": "governance", "locale": "en"},
            )
        self.assertEqual(run_fail["status"], "FAILED")
        self.assertEqual(run_fail["result"]["selected_tools"], [])
        self.assertEqual(run_fail["result"]["summary"]["tools_completed"], 0)
        self.assertEqual(run_fail["result"]["summary"]["agents_failed"], 1)
        self.assertEqual(run_fail["result"]["localized_summary"]["recommendations"], [])
        self.assertIn("failed", run_fail["result"]["final_report"]["executive_summary"].lower())

        # Unexpected orchestration exception -> FAILED without leaking exception text
        with mock.patch.object(agent_team, "run_agent_team", side_effect=RuntimeError("sensitive-internal")):
            run_crash = post(
                self.admin,
                self.root + "/copilot",
                {"order_id": self.order, "message": "Crash test", "workflow": "recovery", "locale": "en"},
            )
        self.assertEqual(run_crash["status"], "FAILED")
        self.assertNotIn("sensitive-internal", json.dumps(run_crash))
        self._assert_structured_response(run_crash, "recovery")

    def test_recovery_approval_compatibility_and_independent_checks(self):
        # Non-recovery workflow cannot request approval
        inv_run = post(
            self.admin,
            self.root + "/copilot",
            {"order_id": self.order, "message": "Stock only", "workflow": "inventory", "locale": "en"},
        )
        post(self.admin, f"{self.root}/agent-runs/{inv_run['id']}/request-approval", expected=409)

        # Auto workflow (even selecting all agents) cannot request approval without explicit recovery workflow
        auto_run = post(
            self.admin,
            self.root + "/copilot",
            {"order_id": self.order, "message": "Build recovery plan", "workflow": "auto", "locale": "en"},
        )
        self.assertEqual(auto_run["result"]["selected_agents"], AGENT_ORDER)
        post(self.admin, f"{self.root}/agent-runs/{auto_run['id']}/request-approval", expected=409)

        # Completed recovery workflow works and enforces independent approval checks
        rec_run = post(
            self.admin,
            self.root + "/copilot",
            {"order_id": self.order, "message": "Recovery plan", "workflow": "recovery", "locale": "en"},
        )
        self.assertEqual(rec_run["status"], "COMPLETED")
        self.assertTrue(set(TEMPLATES["recovery"]).issubset(rec_run["result"]["selected_tools"]))
        # Finance user is not creator -> 403
        post(self.finance, f"{self.root}/agent-runs/{rec_run['id']}/request-approval", expected=403)
        # Outsider -> 404
        post(self.outsider, f"{self.root}/agent-runs/{rec_run['id']}/request-approval", expected=404)
        # Creator requests approval -> AWAITING_APPROVAL, no commitment yet
        plan = post(self.admin, f"{self.root}/agent-runs/{rec_run['id']}/request-approval")
        self.assertEqual(plan["status"], "AWAITING_APPROVAL")
        self.assertEqual(get(self.admin, self.root + "/dashboard")["committed_paise"], 0)
        # Self-approval blocked -> 403
        post(self.admin, f"{self.root}/plans/{plan['id']}/approve", expected=403)
        # Independent finance approver approves, creator executes
        self.assertEqual(post(self.finance, f"{self.root}/plans/{plan['id']}/approve")["status"], "APPROVED")
        exec_res = post(self.admin, f"{self.root}/plans/{plan['id']}/execute")
        self.assertTrue(exec_res["verification"]["verified"])

    def test_conversation_turn_uses_multi_agent_copilot(self):
        conv = post(self.admin, self.root + "/conversations", {"title": "Multi-agent thread"}, 201)
        turn1 = post(
            self.admin,
            f"{self.root}/conversations/{conv['id']}/turn",
            {"order_id": self.order, "message": "Check stock", "workflow": "inventory", "locale": "en"},
        )
        self.assertEqual(turn1["sequence"], 1)
        self._assert_structured_response(turn1["run"], "inventory")
        self.assertEqual(turn1["run"]["result"]["prior_turns_used"], 0)

        turn2 = post(
            self.admin,
            f"{self.root}/conversations/{conv['id']}/turn",
            {"order_id": self.order, "message": "Check budget policy", "workflow": "governance", "locale": "en"},
        )
        self.assertEqual(turn2["sequence"], 2)
        self._assert_structured_response(turn2["run"], "governance")
        self.assertEqual(turn2["run"]["result"]["prior_turns_used"], 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
