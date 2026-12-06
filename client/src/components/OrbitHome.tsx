import { useState } from "react";
import type { AgentSummary, MetricsSnapshot } from "../types";
import { RadialGauge } from "./RadialGauge";

interface SubsystemCard {
  id: string;
  tag: string;
  title: string;
  status: string;
  pill: string;
  metric: string;
  sub: string;
  href: string;
  kind: "agents" | "mesh" | "shield" | "policy";
}

function CardGraphic({ kind }: { kind: SubsystemCard["kind"] }) {
  if (kind === "agents") {
    return (
      <svg viewBox="0 0 240 74" className="orb-svg" aria-hidden="true">
        <line x1="28" y1="37" x2="212" y2="37" stroke="#18191b" strokeOpacity="0.2" strokeWidth="2" />
        <line x1="28" y1="37" x2="212" y2="37" stroke="#ff4a1f" strokeWidth="2" strokeDasharray="6 8" className="flow-line" />
        {[
          { x: 28, c: "#15803d", t: "O1" },
          { x: 90, c: "#ff4a1f", t: "S2" },
          { x: 150, c: "#15803d", t: "E3" },
          { x: 212, c: "#18191b", t: "C4" },
        ].map((n) => (
          <g key={n.t} transform={`translate(${n.x}, 37)`}>
            <circle r="14" fill="#ffffff" stroke={n.c} strokeWidth="2" />
            <text y="4" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="600" fill="#18191b">
              {n.t}
            </text>
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "mesh") {
    return (
      <svg viewBox="0 0 240 74" className="orb-svg" aria-hidden="true">
        <line x1="34" y1="37" x2="108" y2="17" stroke="#ff4a1f" strokeWidth="2" strokeDasharray="5 6" className="flow-line fault" />
        <line x1="34" y1="37" x2="108" y2="57" stroke="#15803d" strokeWidth="2" />
        <line x1="108" y1="17" x2="204" y2="37" stroke="#ff4a1f" strokeWidth="2" strokeDasharray="5 6" className="flow-line fault" />
        <line x1="108" y1="57" x2="204" y2="37" stroke="#15803d" strokeWidth="1.5" strokeOpacity="0.5" />
        <circle cx="34" cy="37" r="10" fill="#ffffff" stroke="#ff4a1f" strokeWidth="2" />
        <circle cx="108" cy="17" r="10" fill="#ffffff" stroke="#ff4a1f" strokeWidth="2" />
        <circle cx="108" cy="57" r="10" fill="#ffffff" stroke="#15803d" strokeWidth="2" />
        <circle cx="204" cy="37" r="10" fill="#ffffff" stroke="#b45309" strokeWidth="2" />
      </svg>
    );
  }
  if (kind === "shield") {
    return (
      <svg viewBox="0 0 240 74" className="orb-svg" aria-hidden="true">
        <circle cx="120" cy="37" r="30" fill="none" stroke="#ff4a1f" strokeOpacity="0.25" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d="M120 14L137 21V36C137 47 129 55 120 59C111 55 103 47 103 36V21L120 14Z" fill="#ffffff" stroke="#18191b" strokeWidth="2" />
        <path d="M112 37L118 43L129 30" fill="none" stroke="#15803d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 240 74" className="orb-svg" aria-hidden="true">
      <rect x="28" y="16" width="184" height="42" rx="6" fill="#18191b" />
      <path d="M44 39H74L86 24L102 50L114 39H196" fill="none" stroke="#ff4a1f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="196" cy="39" r="3.5" fill="#22c55e" />
    </svg>
  );
}

export function OrbitHome({
  metrics,
  agents,
  blastCount,
}: {
  metrics: MetricsSnapshot | null;
  agents: AgentSummary[];
  blastCount: number;
}) {
  const [paused, setPaused] = useState(false);
  const totalRuns = agents.reduce((acc, a) => acc + a.runs, 0);

  const cards: SubsystemCard[] = [
    {
      id: "agents",
      tag: "CBOM SUPERVISOR",
      title: "4-Agent Mesh",
      status: `${agents.length || 4} ROLES`,
      pill: "green",
      metric: `${totalRuns} RUNS`,
      sub: "RBAC ISOLATED",
      href: "#board",
      kind: "agents",
    },
    {
      id: "mesh",
      tag: "6-NODE GRAPH",
      title: "Blast Topology",
      status: blastCount > 0 ? "FAULT" : "NOMINAL",
      pill: blastCount > 0 ? "red" : "green",
      metric: `${blastCount} / 6`,
      sub: "AUTH ISOLATED",
      href: "#mesh",
      kind: "mesh",
    },
    {
      id: "shield",
      tag: "ZERO-WRITE GATE",
      title: "5-Layer Shield",
      status: "HARDENED",
      pill: "red",
      metric: `${metrics?.blocked_attacks ?? 0} BLOCKED`,
      sub: ">=85% CONF",
      href: "#redteam",
      kind: "shield",
    },
    {
      id: "policy",
      tag: "STANDING POLICY",
      title: "Auto-Heal Core",
      status: "ACTIVE",
      pill: "dark",
      metric: `${metrics?.auto_healed ?? 0} ZERO-WAKE`,
      sub: "SHA-256 CERT",
      href: "#governance",
      kind: "policy",
    },
  ];

  return (
    <div className="stack">
      <div className="hero-bar">
        <div>
          <div className="row" style={{ marginBottom: 8 }}>
            <span className="pill green">LIVE COCKPIT</span>
            <span className="mono small faint">4-AGENT · SQLITE WAL · SHA-256</span>
          </div>
          <h1 className="hero-title">Cbom Control Plane</h1>
        </div>
        <div className="row">
          <a className="btn primary" href="#board">Command Board</a>
          <a className="btn" href="#mesh">Service Mesh</a>
          <a className="btn" href="#redteam">Red Team</a>
        </div>
      </div>

      <div
        className={`orbit-stage${paused ? " paused" : ""}`}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="orbit-ring">
          {cards.map((card, idx) => (
            <a
              key={card.id}
              href={card.href}
              className="orbit-card"
              style={{ "--card-i": idx } as React.CSSProperties}
            >
              <div className="row between">
                <span className="mono small faint">{card.tag}</span>
                <span className={`pill ${card.pill}`}>{card.status}</span>
              </div>
              <div className="orb-title">{card.title}</div>
              <CardGraphic kind={card.kind} />
              <div className="orb-foot">
                <span className="orb-metric">{card.metric}</span>
                <span className="mono small faint">{card.sub}</span>
              </div>
            </a>
          ))}
        </div>
      </div>

      <div className="gauge-grid">
        <RadialGauge
          value={metrics?.resolved ?? 0}
          max={Math.max(1, metrics?.total_incidents ?? 1)}
          label="Resolved"
          display={`${metrics?.resolved ?? 0}/${metrics?.total_incidents ?? 0}`}
          tone="green"
        />
        <RadialGauge
          value={6 - blastCount}
          max={6}
          label="Healthy Nodes"
          display={`${6 - blastCount}/6`}
          tone={blastCount > 0 ? "accent" : "green"}
        />
        <RadialGauge
          value={metrics?.blocked_attacks ?? 5}
          max={Math.max(5, metrics?.blocked_attacks ?? 5)}
          label="Probes Blocked"
          display={String(metrics?.blocked_attacks ?? 0)}
          tone="accent"
        />
        <RadialGauge
          value={metrics?.active_policies ?? 0}
          max={3}
          label="Active Policies"
          display={String(metrics?.active_policies ?? 0)}
          tone="ink"
        />
      </div>
    </div>
  );
}
