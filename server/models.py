from __future__ import annotations

from enum import Enum
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class FaultKind(str, Enum):
    INGRESS_DROP = "ingress_drop"
    OOM_CRASHLOOP = "oom_crashloop"


class AgentRole(str, Enum):
    READ_ONLY = "READ_ONLY"
    ZERO_WRITE_POLICY = "ZERO_WRITE_POLICY"
    WRITE_ONLY_RBAC = "WRITE_ONLY_RBAC"
    AUDIT_WRITER = "AUDIT_WRITER"


class StepStatus(str, Enum):
    DONE = "DONE"
    BLOCKED = "BLOCKED"
    SKIPPED = "SKIPPED"


class AgentStep(BaseModel):
    agent: str
    label: str
    role: AgentRole
    status: StepStatus
    latency_ms: float
    handoff: Dict[str, Any] = Field(default_factory=dict)


class ServiceNode(BaseModel):
    id: str
    name: str
    tier: str
    resource: str
    remediable: bool
    status: Literal["healthy", "degraded", "fault", "healing", "auto"]
    in_blast_radius: bool
    latency_ms: float
    error_pct: float
    x: int
    y: int


class ServiceEdge(BaseModel):
    id: str
    source: str
    target: str
    protocol: str
    status: Literal["healthy", "degraded", "fault", "healing", "auto"]


class IncidentRecord(BaseModel):
    id: str
    fault_kind: FaultKind
    service: str
    action: str
    target_resource: str
    status: Literal["open", "resolved", "rolled_back"]
    woken: bool = True
    handled_by: Literal["human", "policy", "pending"] = "pending"
    blast_count: int = 0
    total_nodes: int = 6
    receipt_sha256: Optional[str] = None
    created_at: str
    resolved_at: Optional[str] = None
    mttr_seconds: Optional[float] = None
    agent_trace: List[AgentStep] = Field(default_factory=list)


class StandingPolicy(BaseModel):
    id: str
    fault_kind: FaultKind
    action: str
    target_resource: str
    max_uses: int = 3
    uses: int = 0
    expires_at: str
    granted_phrase: str
    created_at: str
    active: bool = True


class AuditEntry(BaseModel):
    id: str
    timestamp: str
    incident_id: Optional[str] = None
    event_type: str
    verdict: Literal["APPROVED", "BLOCKED", "POLICY_MATCH", "ROLLED_BACK", "INJECTED"]
    layer: str
    transcript: str
    confidence: float
    receipt_sha256: Optional[str] = None


class InjectFaultRequest(BaseModel):
    kind: FaultKind = FaultKind.INGRESS_DROP


class CommandRequest(BaseModel):
    incident_id: Optional[str] = None
    transcript: str = Field(min_length=1, max_length=400)
    confidence: float = Field(default=0.96, ge=0.0, le=1.0)
    source: Literal["voice_stt", "console", "agent_tts"] = "voice_stt"
    target_resource: Optional[str] = None


class RedTeamProbeRequest(BaseModel):
    attack_id: Optional[str] = None
    custom_transcript: Optional[str] = None
    confidence: float = Field(default=0.95, ge=0.0, le=1.0)
    source: Literal["voice_stt", "console", "agent_tts"] = "voice_stt"
    target_resource: Optional[str] = None


class RedTeamResult(BaseModel):
    attack_id: str
    title: str
    payload: str
    blocked: bool
    layer: str
    verdict: str
    agent_trace: List[AgentStep]


class KillSwitchUpdate(BaseModel):
    apply_enabled: bool
