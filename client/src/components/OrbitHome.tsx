import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import type { AgentSummary, MetricsSnapshot } from "../types";
import { RadialGauge } from "./RadialGauge";

interface SubsystemSlide {
  id: string;
  tag: string;
  title: string;
  status: string;
  pill: string;
  metric: string;
  sub: string;
  chips: string[];
  href: string;
  cta: string;
  kind: "agents" | "mesh" | "shield" | "policy";
}

function Scene3D({ kind }: { kind: SubsystemSlide["kind"] }) {
  if (kind === "agents") {
    return (
      <div className="s3d-stage" aria-hidden="true">
        <div className="s3d-orbit-system">
          <div className="s3d-core">
            <span>SUPERVISOR</span>
          </div>
          <div className="s3d-ring s3d-ring-a" />
          <div className="s3d-ring s3d-ring-b" />
          <div className="s3d-sat sat-1">O1</div>
          <div className="s3d-sat sat-2">S2</div>
          <div className="s3d-sat sat-3">E3</div>
          <div className="s3d-sat sat-4">C4</div>
        </div>
      </div>
    );
  }
  if (kind === "mesh") {
    return (
      <div className="s3d-stage" aria-hidden="true">
        <div className="s3d-iso-grid">
          <div className="s3d-pillar fault p1"><span>EDGE</span></div>
          <div className="s3d-pillar fault p2"><span>PODS</span></div>
          <div className="s3d-pillar fault p3"><span>NETPOL</span></div>
          <div className="s3d-pillar ok p4"><span>AUTH</span></div>
          <div className="s3d-pillar warn p5"><span>PG16</span></div>
          <div className="s3d-pillar dark p6"><span>EXEC</span></div>
        </div>
      </div>
    );
  }
  if (kind === "shield") {
    return (
      <div className="s3d-stage" aria-hidden="true">
        <div className="s3d-shield-stack">
          <div className="s3d-plate l1"><span>L1 · KILL SWITCH</span></div>
          <div className="s3d-plate l2"><span>L2 · ECHO GUARD</span></div>
          <div className="s3d-plate l3"><span>L3 · REGEX GATE</span></div>
          <div className="s3d-plate l4"><span>L4 · CONF ≥ 85%</span></div>
          <div className="s3d-plate l5"><span>L5 · RBAC SCOPE</span></div>
          <div className="s3d-laser" />
        </div>
      </div>
    );
  }
  return (
    <div className="s3d-stage" aria-hidden="true">
      <div className="s3d-gyro">
        <div className="s3d-gyro-ring g1" />
        <div className="s3d-gyro-ring g2" />
        <div className="s3d-gyro-ring g3" />
        <div className="s3d-cube">
          <div className="face f1">SHA</div>
          <div className="face f2">256</div>
          <div className="face f3">AUTO</div>
          <div className="face f4">HEAL</div>
        </div>
      </div>
    </div>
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
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const totalRuns = agents.reduce((acc, a) => acc + a.runs, 0);

  const slides: SubsystemSlide[] = [
    {
      id: "agents",
      tag: "CBOM SUPERVISOR",
      title: "4-Agent Mesh",
      status: `${agents.length || 4} ROLES`,
      pill: "green",
      metric: `${totalRuns} RUNS`,
      sub: "RBAC ISOLATED",
      chips: ["READ_ONLY", "ZERO_WRITE", "WRITE_RBAC", "AUDIT"],
      href: "#board",
      cta: "Open Board",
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
      chips: ["NETPOL GATE", "CHECKOUT PODS", "AUTH SAFE"],
      href: "#mesh",
      cta: "Open Mesh",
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
      chips: ["KILL SWITCH", "ECHO GUARD", "REGEX GATE"],
      href: "#redteam",
      cta: "Run Probes",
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
      chips: ["7D TTL", "MAX 3 USES", "INSTANT ROLLBACK"],
      href: "#governance",
      cta: "Open Audit",
      kind: "policy",
    },
  ];

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [paused, slides.length]);

  const current = slides[index];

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

      {/* Pure Automatic Full-Width 3D Motion Showcase (zero tab clutter) */}
      <section
        className="deck-stage"
        aria-label="Subsystem Showcase"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="deck-viewport">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={current.id}
              className="deck-slide"
              initial={{ opacity: 0, x: 96 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -96 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="deck-left">
                <div className="row">
                  <span className="mono small faint">{current.tag}</span>
                  <span className={`pill ${current.pill}`}>{current.status}</span>
                </div>
                <h2 className="deck-title">{current.title}</h2>
                <div className="row">
                  {current.chips.map((c) => (
                    <span key={c} className="pill">{c}</span>
                  ))}
                </div>
                <div className="deck-foot">
                  <div>
                    <div className="deck-metric">{current.metric}</div>
                    <div className="mono small faint">{current.sub}</div>
                  </div>
                  <a href={current.href} className="btn primary">
                    {current.cta} <ArrowRight size={14} />
                  </a>
                </div>
              </div>

              <div className="deck-right">
                <Scene3D kind={current.kind} />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Minimal 2px Auto-Slide Progress Rail */}
        <div className="deck-progress-rail" aria-hidden="true">
          <motion.div
            key={`${current.id}-${paused ? "p" : "r"}`}
            className="deck-progress-bar"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: paused ? 0.35 : 1 }}
            transition={{ duration: paused ? 0.2 : 3.6, ease: "linear" }}
          />
        </div>
      </section>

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
