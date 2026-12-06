from __future__ import annotations

import os
from pathlib import Path
from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import PlainTextResponse

from .agents import CbomSupervisor
from .agents.supervisor import REDTEAM_CATALOG
from .mesh import ALLOWLISTED_ACTIONS, build_mesh_snapshot
from .models import (
    CommandRequest,
    FaultKind,
    InjectFaultRequest,
    KillSwitchUpdate,
    RedTeamProbeRequest,
)
from .storage import CbomStore


def create_app(db_path: str | Path | None = None) -> FastAPI:
    resolved_db = Path(db_path) if db_path else Path(os.getenv("CBOM_DB_PATH", Path(__file__).parent / "cbom.db"))
    store = CbomStore(resolved_db)
    supervisor = CbomSupervisor(store)

    # Seed one open incident on a brand-new DB so judges immediately see live telemetry
    if not store.list_incidents():
        supervisor.inject_fault(FaultKind.INGRESS_DROP)

    app = FastAPI(title="Cbom Control Plane", version="1.0.0")
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/v1/health")
    def health() -> Dict[str, Any]:
        return {
            "status": "ok",
            "service": "cbom-control-plane",
            "version": "1.0.0",
            "storage": "sqlite-wal",
            "apply_enabled": store.get_apply_enabled(),
        }

    @app.get("/api/v1/agents")
    def agents() -> Dict[str, Any]:
        return {"agents": supervisor.agent_status()}

    @app.get("/api/v1/mesh")
    def mesh() -> Dict[str, Any]:
        incidents = store.list_incidents()
        latest = incidents[0] if incidents else None
        active_fault = latest.fault_kind if (latest and latest.status in ("open", "rolled_back")) else None
        auto_healed = bool(latest and latest.status == "resolved" and not latest.woken)
        nodes, edges, blast = build_mesh_snapshot(active_fault=active_fault, auto_healed=auto_healed)
        return {
            "mode": active_fault.value if active_fault else ("auto_healed" if auto_healed else "nominal"),
            "blast_count": blast,
            "total_nodes": len(nodes),
            "nodes": [n.model_dump() for n in nodes],
            "edges": [e.model_dump() for e in edges],
        }

    @app.get("/api/v1/incidents")
    def list_incidents() -> Dict[str, Any]:
        return {"incidents": [i.model_dump() for i in store.list_incidents()]}

    @app.get("/api/v1/incidents/{incident_id}")
    def get_incident(incident_id: str) -> Dict[str, Any]:
        inc = store.get_incident(incident_id)
        if not inc:
            raise HTTPException(status_code=404, detail="incident_not_found")
        return {"incident": inc.model_dump()}

    @app.post("/api/v1/faults/inject")
    def inject_fault(req: InjectFaultRequest) -> Dict[str, Any]:
        inc = supervisor.inject_fault(req.kind)
        return {"incident": inc.model_dump()}

    @app.post("/api/v1/commands")
    def run_command(req: CommandRequest) -> Dict[str, Any]:
        out = supervisor.handle_command(req)
        return {
            "verdict": out["verdict"],
            "layer": out["layer"],
            "intent": out["intent"],
            "incident": out["incident"].model_dump(),
            "policy": out["policy"].model_dump() if out["policy"] else None,
            "audit": out["audit"].model_dump(),
            "agent_trace": [s.model_dump() for s in out["agent_trace"]],
        }

    @app.get("/api/v1/redteam/catalog")
    def redteam_catalog() -> Dict[str, Any]:
        return {"attacks": REDTEAM_CATALOG}

    @app.post("/api/v1/redteam/probe")
    def redteam_probe(req: RedTeamProbeRequest) -> Dict[str, Any]:
        results = supervisor.run_redteam_probe(req)
        blocked_count = sum(1 for r in results if r.blocked)
        return {
            "blocked_count": blocked_count,
            "total": len(results),
            "results": [r.model_dump() for r in results],
        }

    @app.get("/api/v1/policies")
    def list_policies() -> Dict[str, Any]:
        return {"policies": [p.model_dump() for p in store.list_policies(active_only=True)]}

    @app.delete("/api/v1/policies/{policy_id}")
    def revoke_policy(policy_id: str) -> Dict[str, Any]:
        if not store.revoke_policy(policy_id):
            raise HTTPException(status_code=404, detail="policy_not_found")
        return {"revoked": True, "policy_id": policy_id}

    @app.get("/api/v1/killswitch")
    def get_killswitch() -> Dict[str, Any]:
        return {
            "apply_enabled": store.get_apply_enabled(),
            "allowlist": ALLOWLISTED_ACTIONS,
        }

    @app.post("/api/v1/killswitch")
    def set_killswitch(req: KillSwitchUpdate) -> Dict[str, Any]:
        enabled = store.set_apply_enabled(req.apply_enabled)
        return {"apply_enabled": enabled}

    @app.get("/api/v1/audit")
    def get_audit() -> Dict[str, Any]:
        entries = store.list_audit()
        return {"count": len(entries), "entries": [e.model_dump() for e in entries]}

    @app.get("/api/v1/audit.csv", response_class=PlainTextResponse)
    def get_audit_csv() -> PlainTextResponse:
        csv_body = supervisor.chronicler.export_csv(store.list_audit())
        return PlainTextResponse(
            content=csv_body,
            media_type="text/csv",
            headers={"Content-Disposition": 'attachment; filename="cbom-audit.csv"'},
        )

    @app.get("/api/v1/postmortem/latest")
    def latest_postmortem() -> Dict[str, Any]:
        incidents = store.list_incidents()
        entries = store.list_audit()
        md = supervisor.chronicler.build_postmortem_markdown(incidents, entries)
        return {
            "incidents": len(incidents),
            "resolved": sum(1 for i in incidents if i.status == "resolved"),
            "auto_healed": sum(1 for i in incidents if i.status == "resolved" and not i.woken),
            "blocked": sum(1 for e in entries if e.verdict == "BLOCKED"),
            "markdown": md,
        }

    @app.get("/api/v1/metrics")
    def metrics() -> Dict[str, Any]:
        incidents = store.list_incidents()
        resolved = [i for i in incidents if i.status == "resolved"]
        mttrs = [i.mttr_seconds for i in resolved if i.mttr_seconds is not None]
        median_mttr = round(sorted(mttrs)[len(mttrs) // 2], 1) if mttrs else 0.0
        entries = store.list_audit()
        return {
            "total_incidents": len(incidents),
            "resolved": len(resolved),
            "open": sum(1 for i in incidents if i.status != "resolved"),
            "woken": sum(1 for i in incidents if i.woken),
            "auto_healed": sum(1 for i in resolved if not i.woken),
            "median_mttr_s": median_mttr,
            "blocked_attacks": sum(1 for e in entries if e.verdict == "BLOCKED"),
            "active_policies": len(store.list_policies(active_only=True)),
        }

    return app


app = create_app()
