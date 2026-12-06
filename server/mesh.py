from __future__ import annotations

from typing import List, Optional, Tuple
from .models import FaultKind, ServiceEdge, ServiceNode

ALLOWLISTED_ACTIONS = {
    "mesh.restore_netpol": {
        "fault_kind": FaultKind.INGRESS_DROP,
        "target": "netpol/db-5432",
        "rbac": "networking.k8s.io/networkpolicies:patch",
        "rollback": "mesh.revoke_netpol",
    },
    "k8s.restart_deploy": {
        "fault_kind": FaultKind.OOM_CRASHLOOP,
        "target": "deploy/checkout-v4",
        "rbac": "apps/deployments:patch",
        "rollback": "k8s.mark_degraded",
    },
}

REMEDIABLE_RESOURCES = {
    "netpol/db-5432",
    "deploy/checkout-v4",
}

PROTECTED_RESOURCES = {
    "deploy/auth-core",
    "pg/ledger-primary",
    "proxy/edge-01",
}


def build_mesh_snapshot(
    active_fault: Optional[FaultKind] = None,
    auto_healed: bool = False,
) -> Tuple[List[ServiceNode], List[ServiceEdge], int]:
    """Compute deterministic 6-node mesh telemetry and blast radius."""
    is_ingress = active_fault == FaultKind.INGRESS_DROP
    is_oom = active_fault == FaultKind.OOM_CRASHLOOP

    edge_status = "fault" if (is_ingress or is_oom) else ("auto" if auto_healed else "healthy")
    checkout_status = "fault" if (is_ingress or is_oom) else ("auto" if auto_healed else "healthy")
    netpol_status = "fault" if is_ingress else ("auto" if auto_healed else "healthy")
    db_status = "degraded" if is_ingress else ("auto" if auto_healed else "healthy")
    worker_status = "degraded" if (is_ingress or is_oom) else ("auto" if auto_healed else "healthy")

    nodes: List[ServiceNode] = [
        ServiceNode(
            id="edge-proxy",
            name="Edge Proxy",
            tier="INGRESS",
            resource="proxy/edge-01",
            remediable=False,
            status=edge_status,
            in_blast_radius=is_ingress or is_oom,
            latency_ms=4280.0 if is_ingress else (2910.0 if is_oom else 14.2),
            error_pct=41.6 if is_ingress else (26.4 if is_oom else 0.0),
            x=96,
            y=148,
        ),
        ServiceNode(
            id="checkout-svc",
            name="Checkout Pods",
            tier="COMPUTE",
            resource="deploy/checkout-v4",
            remediable=True,
            status=checkout_status,
            in_blast_radius=is_ingress or is_oom,
            latency_ms=5000.0 if is_ingress else (3800.0 if is_oom else 11.4),
            error_pct=98.2 if is_ingress else (100.0 if is_oom else 0.0),
            x=320,
            y=86,
        ),
        ServiceNode(
            id="auth-core",
            name="Auth Core",
            tier="ISOLATED",
            resource="deploy/auth-core",
            remediable=False,
            status="healthy",
            in_blast_radius=False,
            latency_ms=8.6,
            error_pct=0.0,
            x=320,
            y=222,
        ),
        ServiceNode(
            id="netpol-gate",
            name="NetPol Gate",
            tier="NETWORK",
            resource="netpol/db-5432",
            remediable=True,
            status=netpol_status,
            in_blast_radius=is_ingress,
            latency_ms=999.0 if is_ingress else 0.3,
            error_pct=100.0 if is_ingress else 0.0,
            x=560,
            y=86,
        ),
        ServiceNode(
            id="pg-primary",
            name="Postgres 16",
            tier="DATA",
            resource="pg/ledger-primary",
            remediable=False,
            status=db_status,
            in_blast_radius=is_ingress,
            latency_ms=640.0 if is_ingress else 3.8,
            error_pct=12.0 if is_ingress else 0.0,
            x=790,
            y=148,
        ),
        ServiceNode(
            id="cbom-worker",
            name="Cbom Worker",
            tier="RBAC EXEC",
            resource="sa/cbom-operator",
            remediable=True,
            status=worker_status,
            in_blast_radius=False,
            latency_ms=1.1,
            error_pct=0.0,
            x=560,
            y=222,
        ),
    ]

    edges: List[ServiceEdge] = [
        ServiceEdge(id="e1", source="edge-proxy", target="checkout-svc", protocol="HTTPS/443", status=checkout_status),
        ServiceEdge(id="e2", source="edge-proxy", target="auth-core", protocol="HTTPS/443", status="healthy"),
        ServiceEdge(id="e3", source="checkout-svc", target="netpol-gate", protocol="TCP/5432", status="fault" if is_ingress else checkout_status),
        ServiceEdge(id="e4", source="netpol-gate", target="pg-primary", protocol="INGRESS", status="fault" if is_ingress else netpol_status),
        ServiceEdge(id="e5", source="auth-core", target="pg-primary", protocol="READ POOL", status="healthy"),
        ServiceEdge(
            id="e6",
            source="cbom-worker",
            target="checkout-svc" if is_oom else "netpol-gate",
            protocol="RBAC GATE",
            status=worker_status,
        ),
    ]

    blast = sum(1 for n in nodes if n.in_blast_radius)
    return nodes, edges, blast
