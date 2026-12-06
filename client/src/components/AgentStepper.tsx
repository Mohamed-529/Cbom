import { useState } from "react";
import type { AgentStep } from "../types";

const PILL: Record<AgentStep["status"], string> = {
  DONE: "green",
  BLOCKED: "red",
  SKIPPED: "",
};

export function AgentStepper({ trace }: { trace: AgentStep[] }) {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);
  if (!trace.length) return null;

  const selected = trace.find((s) => s.agent === selectedAgent) ?? null;
  const totalMs = trace.reduce((acc, s) => acc + s.latency_ms, 0);

  const onMove = (e: React.MouseEvent<HTMLLIElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -6;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 6;
    e.currentTarget.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    e.currentTarget.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
  };
  const onLeave = (e: React.MouseEvent<HTMLLIElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };

  return (
    <div className="ap-wrap" onClick={(e) => e.stopPropagation()}>
      <div className="row between">
        <span className="mono small muted">CBOM SUPERVISOR</span>
        <div className="row">
          <span className="mono small faint">{totalMs.toFixed(1)} ms</span>
          <button
            type="button"
            className={`json-pill${selected ? " on" : ""}`}
            onClick={() => setSelectedAgent(selected ? null : trace[0].agent)}
          >
            {"{ } JSON"}
          </button>
        </div>
      </div>

      <ol className="ap-steps">
        {trace.map((step) => {
          const active = selectedAgent === step.agent;
          return (
            <li
              key={step.agent}
              className={`ap-step tilt-3d ${step.status.toLowerCase()}${active ? " active" : ""}`}
              onMouseMove={onMove}
              onMouseLeave={onLeave}
            >
              <button
                type="button"
                className="ap-btn"
                aria-expanded={active}
                onClick={() => setSelectedAgent(active ? null : step.agent)}
              >
                <div className="row between">
                  <span className="ap-label">{step.label}</span>
                  <span className={`pill ${PILL[step.status]}`}>{step.status}</span>
                </div>
                <div className="ap-meta">
                  <span>{step.role}</span>
                  <span>{step.latency_ms.toFixed(1)}ms</span>
                </div>
              </button>
            </li>
          );
        })}
      </ol>

      {selected ? (
        <pre className="ap-json">{JSON.stringify(selected.handoff, null, 2)}</pre>
      ) : null}
    </div>
  );
}
