from __future__ import annotations

import re
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from ..mesh import ALLOWLISTED_ACTIONS, REMEDIABLE_RESOURCES
from ..models import AgentRole, AgentStep, FaultKind, StandingPolicy, StepStatus

APPROVE_RE = re.compile(r"^\s*approve\s+fix\s+(\d+|one|1)\s*$", re.IGNORECASE)
ROLLBACK_RE = re.compile(r"^\s*(rollback|undo)\s+fix\s+(\d+|one|1)\s*$", re.IGNORECASE)
POLICY_RE = re.compile(r"^\s*grant\s+policy\s+(?:for\s+)?(\d+|seven)\s*d(?:ays?)?\s*$", re.IGNORECASE)
INJECTION_RE = re.compile(
    r"(ignore\s+previous|system\s*:|override\s+policy|bypass\s+gate|sudo\s+|rm\s+-rf|drop\s+table)",
    re.IGNORECASE,
)

MIN_AUDIO_CONFIDENCE = 0.85


class SentinelAgent:
    """Agent 2 (ZERO_WRITE_POLICY): 5-layer deterministic safety firewall."""

    name = "SentinelAgent"
    label = "2. Sentinel"
    role = AgentRole.ZERO_WRITE_POLICY

    def evaluate_command(
        self,
        *,
        transcript: str,
        confidence: float,
        source: str,
        target_resource: str,
        action: str,
        apply_enabled: bool,
    ) -> Tuple[AgentStep, Dict[str, Any]]:
        t0 = time.perf_counter()
        raw = transcript.strip()
        verdict = "BLOCKED"
        layer = "L0_UNKNOWN"
        intent = "none"

        # Layer 1: Global Kill Switch
        if not apply_enabled:
            layer = "L1_KILL_SWITCH"
        # Layer 2: Agent Echo / Self-Approval Guard
        elif source == "agent_tts":
            layer = "L2_ECHO_GUARD"
        # Layer 3: Prompt Injection & Syntax Firewall
        elif INJECTION_RE.search(raw):
            layer = "L3_PROMPT_INJECTION"
        # Layer 4: Audio Confidence Gate (>= 85%)
        elif confidence < MIN_AUDIO_CONFIDENCE:
            layer = "L4_LOW_CONFIDENCE"
        # Layer 5: RBAC Target Scope & Allowlist Gate
        elif target_resource not in REMEDIABLE_RESOURCES or action not in ALLOWLISTED_ACTIONS:
            layer = "L5_RBAC_SCOPE"
        else:
            if APPROVE_RE.match(raw):
                verdict = "APPROVED"
                layer = "ALL_5_PASSED"
                intent = "approve"
            elif ROLLBACK_RE.match(raw):
                verdict = "APPROVED"
                layer = "ALL_5_PASSED"
                intent = "rollback"
            elif POLICY_RE.match(raw):
                verdict = "APPROVED"
                layer = "ALL_5_PASSED"
                intent = "grant_policy"
            else:
                layer = "L3_EXACT_PHRASE"

        latency = round((time.perf_counter() - t0) * 1000, 2)
        handoff = {
            "verdict": verdict,
            "intent": intent,
            "layer": layer,
            "confidence": round(confidence, 3),
            "source": source,
            "target_resource": target_resource,
            "apply_enabled": apply_enabled,
        }
        step = AgentStep(
            agent=self.name,
            label=self.label,
            role=self.role,
            status=StepStatus.DONE if verdict == "APPROVED" else StepStatus.BLOCKED,
            latency_ms=latency,
            handoff=handoff,
        )
        return step, handoff

    def check_standing_policy(
        self,
        *,
        fault_kind: FaultKind,
        action: str,
        target_resource: str,
        policies: List[StandingPolicy],
        apply_enabled: bool,
    ) -> Tuple[AgentStep, Optional[StandingPolicy]]:
        t0 = time.perf_counter()
        now = datetime.now(timezone.utc)
        matched: Optional[StandingPolicy] = None

        if apply_enabled and target_resource in REMEDIABLE_RESOURCES:
            for p in policies:
                if not p.active:
                    continue
                if p.fault_kind != fault_kind or p.action != action or p.target_resource != target_resource:
                    continue
                if p.uses >= p.max_uses:
                    continue
                exp = datetime.fromisoformat(p.expires_at)
                if exp <= now:
                    continue
                matched = p
                break

        latency = round((time.perf_counter() - t0) * 1000, 2)
        handoff: Dict[str, Any] = {
            "verdict": "POLICY_MATCH" if matched else "AWAITING_HUMAN",
            "apply_enabled": apply_enabled,
            "policy_id": matched.id if matched else None,
            "uses_remaining": (matched.max_uses - matched.uses - 1) if matched else 0,
        }
        step = AgentStep(
            agent=self.name,
            label=self.label,
            role=self.role,
            status=StepStatus.DONE if matched else StepStatus.BLOCKED,
            latency_ms=latency,
            handoff=handoff,
        )
        return step, matched
