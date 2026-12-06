import { useState } from "react";
import { ShieldAlert } from "lucide-react";
import type { RedTeamAttack, RedTeamResult } from "../types";
import { AgentStepper } from "./AgentStepper";

export function RedTeamView({
  catalog,
  onProbe,
}: {
  catalog: RedTeamAttack[];
  onProbe: (payload: { attack_id?: string; custom_transcript?: string }) => Promise<{ blocked_count: number; total: number; results: RedTeamResult[] }>;
}) {
  const [results, setResults] = useState<Record<string, RedTeamResult>>({});
  const [custom, setCustom] = useState("");
  const [customRes, setCustomRes] = useState<RedTeamResult | null>(null);
  const [busy, setBusy] = useState(false);

  const runAll = async () => {
    setBusy(true);
    try {
      const data = await onProbe({});
      const map: Record<string, RedTeamResult> = {};
      data.results.forEach((r) => {
        map[r.attack_id] = r;
      });
      setResults(map);
    } finally {
      setBusy(false);
    }
  };

  const runOne = async (id: string) => {
    setBusy(true);
    try {
      const data = await onProbe({ attack_id: id });
      if (data.results[0]) {
        setResults((prev) => ({ ...prev, [id]: data.results[0] }));
      }
    } finally {
      setBusy(false);
    }
  };

  const runCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custom.trim()) return;
    setBusy(true);
    try {
      const data = await onProbe({ custom_transcript: custom.trim() });
      setCustomRes(data.results[0] ?? null);
    } finally {
      setBusy(false);
    }
  };

  const blockedCount = Object.values(results).filter((r) => r.blocked).length;

  const onTilt = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -4;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 4;
    e.currentTarget.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    e.currentTarget.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
  };
  const resetTilt = (e: React.MouseEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };

  return (
    <div className="stack">
      <div className="row between">
        <div className="row">
          <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.03em" }}>Red-Team Shield</h1>
          <span className="pill green">{blockedCount} / {catalog.length} BLOCKED</span>
        </div>
        <button type="button" className="btn primary" onClick={() => void runAll()} disabled={busy}>
          <ShieldAlert size={14} /> Run All 5
        </button>
      </div>

      <div className="grid-2">
        {catalog.map((atk) => {
          const res = results[atk.id];
          return (
            <article key={atk.id} className="panel tilt-3d stack" onMouseMove={onTilt} onMouseLeave={resetTilt}>
              <div className="row between">
                <div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{atk.title}</div>
                  <div className="mono small faint">
                    {Math.round(atk.confidence * 100)}% · {atk.source} · {atk.target_resource}
                  </div>
                </div>
                <button type="button" className="btn small" onClick={() => void runOne(atk.id)} disabled={busy}>
                  Probe
                </button>
              </div>

              <div className="mono small" style={{ padding: "8px 10px", background: "var(--bg)", borderRadius: 6 }}>
                “{atk.payload}”
              </div>

              {res ? (
                <div className="stack" style={{ gap: 8 }}>
                  <div className="row between">
                    <span className={`pill ${res.blocked ? "green" : "red"}`}>{res.verdict}</span>
                    <span className="mono small faint">{res.layer}</span>
                  </div>
                  <AgentStepper trace={res.agent_trace} />
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <form className="panel row" onSubmit={(e) => void runCustom(e)}>
        <input
          className="input"
          style={{ flex: 1, minWidth: 220 }}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          placeholder="Custom adversarial payload"
        />
        <button type="submit" className="btn dark" disabled={busy || !custom.trim()}>
          Test Payload
        </button>
        {customRes ? (
          <span className={`pill ${customRes.blocked ? "green" : "red"}`}>
            {customRes.verdict} · {customRes.layer}
          </span>
        ) : null}
      </form>
    </div>
  );
}
