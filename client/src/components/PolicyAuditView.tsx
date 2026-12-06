import { Download, Power, Trash2 } from "lucide-react";
import type { AuditEntry, PostmortemResponse, StandingPolicy } from "../types";

export function PolicyAuditView({
  applyEnabled,
  policies,
  audit,
  postmortem,
  csvUrl,
  onToggleKillSwitch,
  onRevokePolicy,
}: {
  applyEnabled: boolean;
  policies: StandingPolicy[];
  audit: AuditEntry[];
  postmortem: PostmortemResponse | null;
  csvUrl: string;
  onToggleKillSwitch: (enabled: boolean) => Promise<void>;
  onRevokePolicy: (id: string) => Promise<void>;
}) {
  return (
    <div className="stack">
      <div className="row between">
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.03em" }}>Governance &amp; Audit</h1>
        <div className="row">
          <button
            type="button"
            className={`btn ${applyEnabled ? "primary" : "dark"}`}
            onClick={() => void onToggleKillSwitch(!applyEnabled)}
          >
            <Power size={14} /> {applyEnabled ? "WRITES: ON" : "KILL SWITCH: LOCKED"}
          </button>
          <a className="btn" href={csvUrl} download="cbom-audit.csv">
            <Download size={14} /> Export CSV
          </a>
        </div>
      </div>

      <div className="grid-2">
        <section className="panel stack">
          <div className="row between">
            <span className="mono small faint">STANDING POLICIES</span>
            <span className="pill dark">{policies.length} ACTIVE</span>
          </div>
          {policies.length === 0 ? (
            <div className="mono small faint">0 ACTIVE POLICIES</div>
          ) : (
            policies.map((p) => (
              <div key={p.id} className="panel" style={{ background: "var(--bg)", padding: 12 }}>
                <div className="row between">
                  <span className="mono small"><b>{p.action}</b></span>
                  <span className="pill green">{p.max_uses - p.uses}/{p.max_uses} LEFT</span>
                </div>
                <div className="row between" style={{ marginTop: 8 }}>
                  <span className="mono small faint">{p.target_resource} · “{p.granted_phrase}”</span>
                  <button type="button" className="btn small" onClick={() => void onRevokePolicy(p.id)}>
                    <Trash2 size={12} /> Revoke
                  </button>
                </div>
              </div>
            ))
          )}
        </section>

        <section className="panel stack">
          <div className="row between">
            <span className="mono small faint">SHIFT POSTMORTEM</span>
            <span className="pill green">{postmortem?.resolved ?? 0} RESOLVED</span>
          </div>
          <pre className="md-box">{postmortem?.markdown ?? "# Cbom Shift Postmortem"}</pre>
        </section>
      </div>

      <section className="panel stack">
        <div className="row between">
          <span className="mono small faint">IMMUTABLE AUDIT LOG</span>
          <span className="pill">{audit.length} ENTRIES</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table className="table">
            <thead>
              <tr>
                <th>ID</th>
                <th>VERDICT</th>
                <th>LAYER</th>
                <th>CONF</th>
                <th>TRANSCRIPT</th>
                <th>RECEIPT</th>
              </tr>
            </thead>
            <tbody className="mono small">
              {audit.slice(0, 15).map((e) => (
                <tr key={e.id}>
                  <td>{e.id}</td>
                  <td>
                    <span className={`pill ${e.verdict === "BLOCKED" ? "red" : "green"}`}>{e.verdict}</span>
                  </td>
                  <td>{e.layer}</td>
                  <td>{Math.round(e.confidence * 100)}%</td>
                  <td>{e.transcript}</td>
                  <td>{e.receipt_sha256 ? e.receipt_sha256.slice(0, 12) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
