import { useCallback, useEffect, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { api } from "./api";
import { CbomLogo } from "./components/CbomLogo";
import { CommandBoard } from "./components/CommandBoard";
import { Footer } from "./components/Footer";
import { MeshView } from "./components/MeshView";
import { OrbitHome } from "./components/OrbitHome";
import { PolicyAuditView } from "./components/PolicyAuditView";
import { RedTeamView } from "./components/RedTeamView";
import { TargetCursor } from "./components/TargetCursor";
import type {
  AgentSummary,
  AuditEntry,
  FaultKind,
  IncidentRecord,
  MeshSnapshot,
  MetricsSnapshot,
  PostmortemResponse,
  RedTeamAttack,
  StandingPolicy,
} from "./types";

type Route = "home" | "board" | "mesh" | "redteam" | "governance";
const ROUTES: Array<{ id: Route; label: string }> = [
  { id: "home", label: "Home" },
  { id: "board", label: "Board" },
  { id: "mesh", label: "Mesh" },
  { id: "redteam", label: "Red Team" },
  { id: "governance", label: "Audit" },
];

function readRoute(): Route {
  const h = window.location.hash.replace("#", "") as Route;
  return ROUTES.some((r) => r.id === h) ? h : "home";
}

export default function App() {
  const [route, setRoute] = useState<Route>(readRoute);
  const [online, setOnline] = useState(false);
  const [applyEnabled, setApplyEnabled] = useState(true);
  const [agents, setAgents] = useState<AgentSummary[]>([]);
  const [mesh, setMesh] = useState<MeshSnapshot | null>(null);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [metrics, setMetrics] = useState<MetricsSnapshot | null>(null);
  const [catalog, setCatalog] = useState<RedTeamAttack[]>([]);
  const [policies, setPolicies] = useState<StandingPolicy[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [postmortem, setPostmortem] = useState<PostmortemResponse | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const [h, ag, m, inc, met, cat, pol, aud, pm] = await Promise.all([
        api.health(),
        api.agents(),
        api.mesh(),
        api.incidents(),
        api.metrics(),
        api.redteamCatalog(),
        api.policies(),
        api.audit(),
        api.postmortem(),
      ]);
      setOnline(h.status === "ok");
      setApplyEnabled(h.apply_enabled);
      setAgents(ag.agents);
      setMesh(m);
      setIncidents(inc.incidents);
      setMetrics(met);
      setCatalog(cat.attacks);
      setPolicies(pol.policies);
      setAudit(aud.entries);
      setPostmortem(pm);
    } catch {
      setOnline(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const id = window.setInterval(() => void refresh(), 5000);
    return () => window.clearInterval(id);
  }, [refresh]);

  const handleInject = async (kind: FaultKind) => {
    await api.injectFault(kind);
    await refresh();
  };

  const handleCommand = async (payload: {
    incident_id?: string;
    transcript: string;
    confidence: number;
    source: "voice_stt" | "console";
  }) => {
    const res = await api.sendCommand(payload);
    await refresh();
    return res;
  };

  const handleProbe = async (payload: { attack_id?: string; custom_transcript?: string }) => {
    const res = await api.redteamProbe(payload);
    await refresh();
    return res;
  };

  const handleKillSwitch = async (enabled: boolean) => {
    await api.setKillswitch(enabled);
    await refresh();
  };

  const handleRevoke = async (id: string) => {
    await api.revokePolicy(id);
    await refresh();
  };

  return (
    <MotionConfig reducedMotion="user">
      <TargetCursor />
      <div className="shell">
        <header className="topbar">
          <a href="#home" className="brand">
            <CbomLogo size={26} />
            <span>Cbom</span>
            <span className="mono small faint">CONTROL</span>
          </a>

          <nav className="nav" aria-label="Primary">
            {ROUTES.map((r) => (
              <a key={r.id} href={`#${r.id}`} className={route === r.id ? "active" : ""}>
                {r.label}
              </a>
            ))}
          </nav>

          <div className="row">
            <span className={`pill ${online ? "green" : "red"}`}>{online ? "LIVE" : "OFFLINE"}</span>
            <span className={`pill ${applyEnabled ? "green" : "red"}`}>
              {applyEnabled ? "WRITES ON" : "LOCKED"}
            </span>
          </div>
        </header>

        <motion.main
          key={route}
          className="main"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {route === "home" ? (
            <OrbitHome metrics={metrics} agents={agents} blastCount={mesh?.blast_count ?? 0} />
          ) : route === "board" ? (
            <CommandBoard incidents={incidents} onInject={handleInject} onCommand={handleCommand} />
          ) : route === "mesh" ? (
            <MeshView mesh={mesh} onInject={handleInject} />
          ) : route === "redteam" ? (
            <RedTeamView catalog={catalog} onProbe={handleProbe} />
          ) : (
            <PolicyAuditView
              applyEnabled={applyEnabled}
              policies={policies}
              audit={audit}
              postmortem={postmortem}
              csvUrl={api.auditCsvUrl}
              onToggleKillSwitch={handleKillSwitch}
              onRevokePolicy={handleRevoke}
            />
          )}
        </motion.main>
        <Footer online={online} applyEnabled={applyEnabled} />
      </div>
    </MotionConfig>
  );
}
