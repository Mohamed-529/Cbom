import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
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

function SlideGraphic({ kind }: { kind: SubsystemSlide["kind"] }) {
  if (kind === "agents") {
    return (
      <svg viewBox="0 0 420 140" className="slide-svg" aria-hidden="true">
        <line x1="54" y1="70" x2="366" y2="70" stroke="#18191b" strokeOpacity="0.16" strokeWidth="3" />
        <line x1="54" y1="70" x2="366" y2="70" stroke="#ff4a1f" strokeWidth="3" strokeDasharray="8 10" className="flow-line" />
        {[
          { x: 54, c: "#15803d", code: "O1", lbl: "OBSERVER" },
          { x: 158, c: "#ff4a1f", code: "S2", lbl: "SENTINEL" },
          { x: 262, c: "#15803d", code: "E3", lbl: "OPERATOR" },
          { x: 366, c: "#18191b", code: "C4", lbl: "CHRONICLER" },
        ].map((n) => (
          <g key={n.code} transform={`translate(${n.x}, 70)`}>
            <circle r="24" fill="#ffffff" stroke={n.c} strokeWidth="2.4" />
            <text y="4" textAnchor="middle" fontSize="13" fontFamily="JetBrains Mono, monospace" fontWeight="700" fill="#18191b">
              {n.code}
            </text>
            <text y="42" textAnchor="middle" fontSize="9.5" fontFamily="JetBrains Mono, monospace" fill="#5b5c5e">
              {n.lbl}
            </text>
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "mesh") {
    return (
      <svg viewBox="0 0 420 140" className="slide-svg" aria-hidden="true">
        <rect x="24" y="14" width="372" height="72" rx="10" fill="rgba(255,74,31,0.06)" stroke="rgba(255,74,31,0.35)" strokeDasharray="5 5" />
        <line x1="66" y1="52" x2="184" y2="52" stroke="#ff4a1f" strokeWidth="2.5" strokeDasharray="6 6" className="flow-line fault" />
        <line x1="184" y1="52" x2="352" y2="52" stroke="#ff4a1f" strokeWidth="2.5" strokeDasharray="6 6" className="flow-line fault" />
        <line x1="66" y1="52" x2="184" y2="112" stroke="#15803d" strokeWidth="2" />
        <line x1="184" y1="112" x2="352" y2="52" stroke="#15803d" strokeWidth="2" strokeOpacity="0.5" />
        <circle cx="66" cy="52" r="16" fill="#ffffff" stroke="#ff4a1f" strokeWidth="2.2" />
        <circle cx="184" cy="52" r="16" fill="#ffffff" stroke="#ff4a1f" strokeWidth="2.2" />
        <circle cx="352" cy="52" r="16" fill="#ffffff" stroke="#b45309" strokeWidth="2.2" />
        <circle cx="184" cy="112" r="16" fill="#ffffff" stroke="#15803d" strokeWidth="2.2" />
        <text x="184" y="115" textAnchor="middle" fontSize="9" fontFamily="JetBrains Mono, monospace" fontWeight="700" fill="#15803d">AUTH</text>
      </svg>
    );
  }
  if (kind === "shield") {
    return (
      <svg viewBox="0 0 420 140" className="slide-svg" aria-hidden="true">
        <circle cx="210" cy="70" r="54" fill="none" stroke="#ff4a1f" strokeOpacity="0.22" strokeWidth="2" strokeDasharray="5 5" />
        <circle cx="210" cy="70" r="40" fill="none" stroke="#15803d" strokeOpacity="0.45" strokeWidth="2" />
        <path d="M210 30L240 42V68C240 87 227 101 210 108C193 101 180 87 180 68V42L210 30Z" fill="#ffffff" stroke="#18191b" strokeWidth="2.4" />
        <path d="M197 70L207 80L225 58" fill="none" stroke="#15803d" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 420 140" className="slide-svg" aria-hidden="true">
      <rect x="40" y="26" width="340" height="88" rx="10" fill="#18191b" />
      <path d="M68 74H126L148 44L176 96L196 74H352" fill="none" stroke="#ff4a1f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="352" cy="74" r="5" fill="#22c55e" />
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
    }, 3800);
    return () => window.clearInterval(id);
  }, [paused, slides.length]);

  const current = slides[index];
  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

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

      {/* Full-Width Horizontal Auto-Advancing Deck */}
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
              initial={{ opacity: 0, x: 72 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -72 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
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
                <SlideGraphic kind={current.kind} />
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="deck-controls">
          <div className="row">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                className={`deck-tab${idx === index ? " active" : ""}`}
                onClick={() => setIndex(idx)}
              >
                0{idx + 1} · {s.title}
              </button>
            ))}
          </div>
          <div className="row">
            <button type="button" className="btn small" onClick={prev} aria-label="Previous slide">
              <ChevronLeft size={14} />
            </button>
            <button type="button" className="btn small" onClick={next} aria-label="Next slide">
              <ChevronRight size={14} />
            </button>
          </div>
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
