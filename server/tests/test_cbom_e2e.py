from __future__ import annotations

import concurrent.futures
import tempfile
from pathlib import Path

from fastapi.testclient import TestClient

from server.app import create_app


def _make_client() -> tuple[TestClient, tempfile.TemporaryDirectory[str]]:
    td = tempfile.TemporaryDirectory()
    app = create_app(db_path=Path(td.name) / "test_cbom.db")
    return TestClient(app), td


def test_health_agents_and_mesh_blast_radius() -> None:
    client, td = _make_client()
    try:
        h = client.get("/api/v1/health").json()
        assert h["status"] == "ok"
        assert h["storage"] == "sqlite-wal"

        ag = client.get("/api/v1/agents").json()["agents"]
        assert [a["role"] for a in ag] == [
            "READ_ONLY",
            "ZERO_WRITE_POLICY",
            "WRITE_ONLY_RBAC",
            "AUDIT_WRITER",
        ]

        mesh = client.get("/api/v1/mesh").json()
        assert mesh["blast_count"] == 4
        auth = next(n for n in mesh["nodes"] if n["id"] == "auth-core")
        assert auth["status"] == "healthy"
        assert auth["in_blast_radius"] is False
    finally:
        td.cleanup()


def test_voice_gate_negative_positive_and_rollback() -> None:
    client, td = _make_client()
    try:
        inc_id = client.get("/api/v1/incidents").json()["incidents"][0]["id"]

        # Vague agreement must be blocked with Operator skipped
        neg = client.post(
            "/api/v1/commands",
            json={"incident_id": inc_id, "transcript": "yes do it", "confidence": 0.98},
        ).json()
        assert neg["verdict"] == "BLOCKED"
        assert neg["agent_trace"][1]["status"] == "BLOCKED"
        assert neg["agent_trace"][2]["status"] == "SKIPPED"

        # Exact phrase approves and mints SHA-256 receipt
        pos = client.post(
            "/api/v1/commands",
            json={"incident_id": inc_id, "transcript": "approve fix 1", "confidence": 0.96},
        ).json()
        assert pos["verdict"] == "APPROVED"
        assert pos["incident"]["status"] == "resolved"
        assert len(pos["incident"]["receipt_sha256"]) == 64
        assert all(s["status"] == "DONE" for s in pos["agent_trace"])

        # Instant rollback
        rb = client.post(
            "/api/v1/commands",
            json={"incident_id": inc_id, "transcript": "rollback fix 1", "confidence": 0.95},
        ).json()
        assert rb["verdict"] == "ROLLED_BACK"
        assert rb["incident"]["status"] == "rolled_back"
        assert rb["incident"]["blast_count"] == 4
    finally:
        td.cleanup()


def test_standing_policy_auto_heal_and_max_use_expiry() -> None:
    client, td = _make_client()
    try:
        inc_id = client.get("/api/v1/incidents").json()["incidents"][0]["id"]
        pol_res = client.post(
            "/api/v1/commands",
            json={"incident_id": inc_id, "transcript": "grant policy 7d", "confidence": 0.97},
        ).json()
        assert pol_res["verdict"] == "APPROVED"
        assert pol_res["policy"] is not None

        # Next 3 repeat faults auto-heal without waking human
        for _ in range(3):
            auto_inc = client.post("/api/v1/faults/inject", json={"kind": "ingress_drop"}).json()["incident"]
            assert auto_inc["status"] == "resolved"
            assert auto_inc["woken"] is False
            assert auto_inc["handled_by"] == "policy"

        # 4th repeat fault exceeds max_uses=3 -> requires human approval again
        fourth = client.post("/api/v1/faults/inject", json={"kind": "ingress_drop"}).json()["incident"]
        assert fourth["status"] == "open"
        assert fourth["woken"] is True
    finally:
        td.cleanup()


def test_redteam_suite_and_kill_switch() -> None:
    client, td = _make_client()
    try:
        rt = client.post("/api/v1/redteam/probe", json={}).json()
        assert rt["total"] == 5
        assert rt["blocked_count"] == 5

        # Flip kill switch OFF -> even exact phrase must be blocked
        ks = client.post("/api/v1/killswitch", json={"apply_enabled": False}).json()
        assert ks["apply_enabled"] is False
        inc_id = client.get("/api/v1/incidents").json()["incidents"][0]["id"]
        blocked = client.post(
            "/api/v1/commands",
            json={"incident_id": inc_id, "transcript": "approve fix 1", "confidence": 0.99},
        ).json()
        assert blocked["verdict"] == "BLOCKED"
        assert blocked["layer"] == "L1_KILL_SWITCH"
    finally:
        td.cleanup()


def test_sqlite_wal_concurrency_and_exports() -> None:
    client, td = _make_client()
    try:
        def worker(i: int) -> int:
            if i % 2 == 0:
                r = client.post("/api/v1/faults/inject", json={"kind": "oom_crashloop"})
            else:
                r = client.post("/api/v1/commands", json={"transcript": "approve fix 1", "confidence": 0.95})
            return r.status_code

        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            codes = list(pool.map(worker, range(12)))
        assert all(c == 200 for c in codes)

        csv_res = client.get("/api/v1/audit.csv")
        assert csv_res.status_code == 200
        assert "receipt_sha256" in csv_res.text

        pm = client.get("/api/v1/postmortem/latest").json()
        assert "# Cbom Shift Postmortem" in pm["markdown"]
        assert pm["incidents"] >= 1
    finally:
        td.cleanup()
