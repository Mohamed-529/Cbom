from __future__ import annotations

import hashlib
import json
import time
from typing import Any, Dict, Tuple

from ..mesh import ALLOWLISTED_ACTIONS
from ..models import AgentRole, AgentStep, StepStatus


class OperatorAgent:
    """Agent 3 (WRITE_ONLY_RBAC): Executes allowlisted mutations and mints SHA-256 receipts."""

    name = "OperatorAgent"
    label = "3. Operator"
    role = AgentRole.WRITE_ONLY_RBAC

    def execute(
        self,
        *,
        incident_id: str,
        action: str,
        target_resource: str,
        mode: str,
        authorized_by: str,
    ) -> Tuple[AgentStep, str]:
        t0 = time.perf_counter()
        spec = ALLOWLISTED_ACTIONS.get(action, {})
        executed_op = spec.get("rollback", action) if mode == "rollback" else action

        payload = json.dumps(
            {
                "incident_id": incident_id,
                "op": executed_op,
                "target": target_resource,
                "authorized_by": authorized_by,
                "mode": mode,
            },
            sort_keys=True,
        ).encode("utf-8")
        receipt = hashlib.sha256(payload).hexdigest()

        latency = round((time.perf_counter() - t0) * 1000, 2)
        handoff: Dict[str, Any] = {
            "executed_op": executed_op,
            "target_resource": target_resource,
            "rbac_scope": spec.get("rbac", "scoped"),
            "authorized_by": authorized_by,
            "receipt_sha256": receipt[:16],
        }
        step = AgentStep(
            agent=self.name,
            label=self.label,
            role=self.role,
            status=StepStatus.DONE,
            latency_ms=latency,
            handoff=handoff,
        )
        return step, receipt

    def skip(self, reason: str) -> AgentStep:
        return AgentStep(
            agent=self.name,
            label=self.label,
            role=self.role,
            status=StepStatus.SKIPPED,
            latency_ms=0.0,
            handoff={"mutations": 0, "reason": reason},
        )
