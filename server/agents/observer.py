from __future__ import annotations

import time
from typing import Any, Dict, Tuple

from ..mesh import build_mesh_snapshot
from ..models import AgentRole, AgentStep, FaultKind, StepStatus


class ObserverAgent:
    """Agent 1 (READ_ONLY): Inspects fault telemetry and computes mesh blast radius."""

    name = "ObserverAgent"
    label = "1. Observer"
    role = AgentRole.READ_ONLY

    def analyze(self, fault_kind: FaultKind) -> Tuple[AgentStep, Dict[str, Any]]:
        t0 = time.perf_counter()
        nodes, _, blast_count = build_mesh_snapshot(active_fault=fault_kind)
        impacted = [n.id for n in nodes if n.in_blast_radius]
        isolated = [n.id for n in nodes if not n.in_blast_radius and n.status == "healthy"]

        if fault_kind == FaultKind.INGRESS_DROP:
            proposal = {
                "service": "cbom-prod-checkout-5xx",
                "action": "mesh.restore_netpol",
                "target_resource": "netpol/db-5432",
                "dry_run": "PASSED",
            }
        else:
            proposal = {
                "service": "cbom-prod-checkout-oom",
                "action": "k8s.restart_deploy",
                "target_resource": "deploy/checkout-v4",
                "dry_run": "PASSED",
            }

        handoff = {
            "fault_kind": fault_kind.value,
            "blast_radius": f"{blast_count}/{len(nodes)}",
            "impacted_nodes": impacted,
            "isolated_healthy": isolated,
            **proposal,
        }
        latency = round((time.perf_counter() - t0) * 1000, 2)
        step = AgentStep(
            agent=self.name,
            label=self.label,
            role=self.role,
            status=StepStatus.DONE,
            latency_ms=latency,
            handoff=handoff,
        )
        return step, handoff
