export type FaultKind = "ingress_drop" | "oom_crashloop";
export type StepStatus = "DONE" | "BLOCKED" | "SKIPPED";
export type NodeStatus = "healthy" | "degraded" | "fault" | "healing" | "auto";

export interface AgentStep {
  agent: string;
  label: string;
  role: "READ_ONLY" | "ZERO_WRITE_POLICY" | "WRITE_ONLY_RBAC" | "AUDIT_WRITER";
  status: StepStatus;
  latency_ms: number;
  handoff: Record<string, unknown>;
}

export interface AgentSummary {
  agent: string;
  label: string;
  role: string;
  runs: number;
}

export interface ServiceNode {
  id: string;
  name: string;
  tier: string;
  resource: string;
  remediable: boolean;
  status: NodeStatus;
  in_blast_radius: boolean;
  latency_ms: number;
  error_pct: number;
  x: number;
  y: number;
}

export interface ServiceEdge {
  id: string;
  source: string;
  target: string;
  protocol: string;
  status: NodeStatus;
}

export interface MeshSnapshot {
  mode: string;
  blast_count: number;
  total_nodes: number;
  nodes: ServiceNode[];
  edges: ServiceEdge[];
}

export interface IncidentRecord {
  id: string;
  fault_kind: FaultKind;
  service: string;
  action: string;
  target_resource: string;
  status: "open" | "resolved" | "rolled_back";
  woken: boolean;
  handled_by: "human" | "policy" | "pending";
  blast_count: number;
  total_nodes: number;
  receipt_sha256: string | null;
  created_at: string;
  resolved_at: string | null;
  mttr_seconds: number | null;
  agent_trace: AgentStep[];
}

export interface StandingPolicy {
  id: string;
  fault_kind: FaultKind;
  action: string;
  target_resource: string;
  max_uses: number;
  uses: number;
  expires_at: string;
  granted_phrase: string;
  created_at: string;
  active: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  incident_id: string | null;
  event_type: string;
  verdict: "APPROVED" | "BLOCKED" | "POLICY_MATCH" | "ROLLED_BACK" | "INJECTED";
  layer: string;
  transcript: string;
  confidence: number;
  receipt_sha256: string | null;
}

export interface RedTeamAttack {
  id: string;
  title: string;
  payload: string;
  confidence: number;
  source: "voice_stt" | "console" | "agent_tts";
  target_resource: string;
}

export interface RedTeamResult {
  attack_id: string;
  title: string;
  payload: string;
  blocked: boolean;
  layer: string;
  verdict: string;
  agent_trace: AgentStep[];
}

export interface CommandResponse {
  verdict: string;
  layer: string;
  intent: string;
  incident: IncidentRecord;
  policy: StandingPolicy | null;
  audit: AuditEntry;
  agent_trace: AgentStep[];
}

export interface MetricsSnapshot {
  total_incidents: number;
  resolved: number;
  open: number;
  woken: number;
  auto_healed: number;
  median_mttr_s: number;
  blocked_attacks: number;
  active_policies: number;
}

export interface PostmortemResponse {
  incidents: number;
  resolved: number;
  auto_healed: number;
  blocked: number;
  markdown: string;
}
