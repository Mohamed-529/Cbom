import type {
  AgentSummary,
  AuditEntry,
  CommandResponse,
  FaultKind,
  IncidentRecord,
  MeshSnapshot,
  MetricsSnapshot,
  PostmortemResponse,
  RedTeamAttack,
  RedTeamResult,
  StandingPolicy,
} from "./types";

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () =>
    req<{ status: string; version: string; storage: string; apply_enabled: boolean }>("/api/v1/health"),
  agents: () => req<{ agents: AgentSummary[] }>("/api/v1/agents"),
  mesh: () => req<MeshSnapshot>("/api/v1/mesh"),
  incidents: () => req<{ incidents: IncidentRecord[] }>("/api/v1/incidents"),
  metrics: () => req<MetricsSnapshot>("/api/v1/metrics"),
  injectFault: (kind: FaultKind) =>
    req<{ incident: IncidentRecord }>("/api/v1/faults/inject", {
      method: "POST",
      body: JSON.stringify({ kind }),
    }),
  sendCommand: (payload: {
    incident_id?: string;
    transcript: string;
    confidence?: number;
    source?: "voice_stt" | "console" | "agent_tts";
    target_resource?: string;
  }) =>
    req<CommandResponse>("/api/v1/commands", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  redteamCatalog: () => req<{ attacks: RedTeamAttack[] }>("/api/v1/redteam/catalog"),
  redteamProbe: (payload: {
    attack_id?: string;
    custom_transcript?: string;
    confidence?: number;
    source?: "voice_stt" | "console" | "agent_tts";
    target_resource?: string;
  }) =>
    req<{ blocked_count: number; total: number; results: RedTeamResult[] }>("/api/v1/redteam/probe", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  policies: () => req<{ policies: StandingPolicy[] }>("/api/v1/policies"),
  revokePolicy: (id: string) =>
    req<{ revoked: boolean }>(`/api/v1/policies/${encodeURIComponent(id)}`, { method: "DELETE" }),
  killswitch: () =>
    req<{ apply_enabled: boolean; allowlist: Record<string, { target: string; rbac: string; rollback: string }> }>(
      "/api/v1/killswitch",
    ),
  setKillswitch: (apply_enabled: boolean) =>
    req<{ apply_enabled: boolean }>("/api/v1/killswitch", {
      method: "POST",
      body: JSON.stringify({ apply_enabled }),
    }),
  audit: () => req<{ count: number; entries: AuditEntry[] }>("/api/v1/audit"),
  postmortem: () => req<PostmortemResponse>("/api/v1/postmortem/latest"),
  auditCsvUrl: "/api/v1/audit.csv",
};
