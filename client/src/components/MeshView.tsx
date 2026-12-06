import { useState } from "react";
import type { FaultKind, MeshSnapshot, NodeStatus } from "../types";

const COLOR: Record<NodeStatus, string> = {
  healthy: "#15803d",
  degraded: "#b45309",
  fault: "#ff4a1f",
  healing: "#b45309",
  auto: "#18191b",
};

export function MeshView({
  mesh,
  onInject,
}: {
  mesh: MeshSnapshot | null;
  onInject: (kind: FaultKind) => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState<string>("netpol-gate");
  if (!mesh) return <div className="panel mono small">LOADING MESH</div>;

  const nodeMap = new Map(mesh.nodes.map((n) => [n.id, n]));
  const selected = nodeMap.get(selectedId) ?? mesh.nodes[0];

  return (
    <div className="stack">
      <div className="row between">
        <div className="row">
          <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.03em" }}>Blast-Radius Mesh</h1>
          <span className={`pill ${mesh.blast_count > 0 ? "red" : "green"}`}>
            {mesh.blast_count} / {mesh.total_nodes} IMPACTED
          </span>
        </div>
        <div className="row">
          <button type="button" className="btn small" onClick={() => void onInject("ingress_drop")}>
            Inject NetPol
          </button>
          <button type="button" className="btn small" onClick={() => void onInject("oom_crashloop")}>
            Inject OOM
          </button>
        </div>
      </div>

      <div className="two-col">
        <div className="panel" style={{ overflowX: "auto" }}>
          <svg viewBox="0 0 880 300" className="mesh-svg" role="img" aria-label="Service Mesh">
            {mesh.blast_count > 0 ? (
              <rect
                x="18"
                y="24"
                width={mesh.blast_count >= 4 ? 844 : 386}
                height="160"
                rx="10"
                fill="rgba(255,74,31,0.06)"
                stroke="rgba(255,74,31,0.45)"
                strokeDasharray="6 6"
                strokeWidth="1.5"
              />
            ) : null}

            {mesh.edges.map((e) => {
              const a = nodeMap.get(e.source);
              const b = nodeMap.get(e.target);
              if (!a || !b) return null;
              const mx = (a.x + b.x) / 2;
              const my = (a.y + b.y) / 2;
              const stroke = COLOR[e.status];
              return (
                <g key={e.id}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={stroke} strokeOpacity="0.22" strokeWidth="3" />
                  <line
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={stroke}
                    strokeWidth="2"
                    strokeDasharray="6 8"
                    className={`flow-line ${e.status}`}
                  />
                  <rect x={mx - 38} y={my - 9} width="76" height="18" rx="4" fill="#ffffff" stroke={stroke} strokeOpacity="0.45" />
                  <text x={mx} y={my + 3.5} textAnchor="middle" fill={stroke} fontSize="9" fontFamily="JetBrains Mono, monospace" fontWeight="600">
                    {e.protocol}
                  </text>
                </g>
              );
            })}

            {mesh.nodes.map((n) => {
              const c = COLOR[n.status];
              const isSel = n.id === selected.id;
              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x}, ${n.y})`}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelectedId(n.id)}
                >
                  <rect
                    x="-76"
                    y="-30"
                    width="152"
                    height="60"
                    rx="8"
                    fill={isSel ? "#e4e6e8" : "#ffffff"}
                    stroke={isSel ? "#ff4a1f" : c}
                    strokeWidth={isSel ? "2" : "1.4"}
                  />
                  <circle cx="-60" cy="-10" r="4.5" fill={c} />
                  <text x="-48" y="-6" fill="#18191b" fontSize="12.5" fontWeight="600" fontFamily="Host Grotesk, sans-serif">
                    {n.name}
                  </text>
                  <text x="-64" y="10" fill="#5b5c5e" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
                    {n.resource}
                  </text>
                  <text x="-64" y="23" fill={c} fontSize="9.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
                    {n.latency_ms}ms · {n.error_pct}%
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <aside className="panel stack">
          <div className="row between">
            <span className="mono small faint">NODE TELEMETRY</span>
            <span className={`pill ${selected.status === "fault" ? "red" : selected.status === "healthy" ? "green" : "amber"}`}>
              {selected.status}
            </span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.02em" }}>{selected.name}</div>
          <div className="mono small faint">{selected.resource} · {selected.tier}</div>

          <div className="grid-2">
            <div className="panel" style={{ padding: 12 }}>
              <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>{selected.latency_ms}ms</div>
              <div className="mono small faint">LATENCY</div>
            </div>
            <div className="panel" style={{ padding: 12 }}>
              <div className="mono" style={{ fontSize: 18, fontWeight: 700 }}>{selected.error_pct}%</div>
              <div className="mono small faint">5XX RATE</div>
            </div>
          </div>

          <div className="row between">
            <span className="mono small faint">BLAST ZONE</span>
            <span className={`pill ${selected.in_blast_radius ? "red" : "green"}`}>
              {selected.in_blast_radius ? "IMPACTED" : "ISOLATED"}
            </span>
          </div>
          <div className="row between">
            <span className="mono small faint">RBAC SCOPE</span>
            <span className={`pill ${selected.remediable ? "green" : ""}`}>
              {selected.remediable ? "REMEDIABLE" : "READ-ONLY"}
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
