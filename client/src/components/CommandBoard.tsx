import { useState } from "react";
import { Mic, RotateCcw, Send, Zap } from "lucide-react";
import type { CommandResponse, FaultKind, IncidentRecord } from "../types";
import { AgentStepper } from "./AgentStepper";

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string; confidence: number }>>;
}
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

export function CommandBoard({
  incidents,
  onInject,
  onCommand,
}: {
  incidents: IncidentRecord[];
  onInject: (kind: FaultKind) => Promise<void>;
  onCommand: (payload: { incident_id?: string; transcript: string; confidence: number; source: "voice_stt" | "console" }) => Promise<CommandResponse>;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [confidence, setConfidence] = useState(0.96);
  const [listening, setListening] = useState(false);
  const [lastRes, setLastRes] = useState<CommandResponse | null>(null);
  const [busy, setBusy] = useState(false);

  const active = incidents.find((i) => i.id === selectedId) ?? incidents[0] ?? null;

  const submit = async (text: string, conf = confidence, source: "voice_stt" | "console" = "console") => {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const res = await onCommand({
        incident_id: active?.id,
        transcript: text.trim(),
        confidence: conf,
        source,
      });
      setLastRes(res);
      setInput("");
    } finally {
      setBusy(false);
    }
  };

  const startVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "en-US";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e) => {
      const alt = e.results[0]?.[0];
      if (alt) {
        const conf = alt.confidence > 0 ? alt.confidence : 0.94;
        setConfidence(conf);
        void submit(alt.transcript, conf, "voice_stt");
      }
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const onTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const rx = ((e.clientY - r.top) / r.height - 0.5) * -4;
    const ry = ((e.clientX - r.left) / r.width - 0.5) * 4;
    e.currentTarget.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
    e.currentTarget.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
  };
  const resetTilt = (e: React.MouseEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };

  return (
    <div className="stack">
      <div className="row between">
        <div className="row">
          <h1 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.03em" }}>Command Board</h1>
          <span className="pill">{incidents.length} INCIDENTS</span>
        </div>
        <div className="row">
          <button type="button" className="btn small" onClick={() => void onInject("ingress_drop")}>
            <Zap size={13} /> Inject NetPol
          </button>
          <button type="button" className="btn small" onClick={() => void onInject("oom_crashloop")}>
            <Zap size={13} /> Inject OOM
          </button>
        </div>
      </div>

      <div className="two-col">
        <div className="stack">
          {incidents.map((inc) => (
            <div
              key={inc.id}
              className="panel tilt-3d"
              style={{ borderColor: active?.id === inc.id ? "var(--accent)" : undefined, cursor: "pointer" }}
              onMouseMove={onTilt}
              onMouseLeave={resetTilt}
              onClick={() => setSelectedId(inc.id)}
            >
              <div className="row between">
                <div className="row">
                  <span className={`pill ${inc.status === "resolved" ? "green" : inc.status === "rolled_back" ? "amber" : "red"}`}>
                    {inc.status}
                  </span>
                  <strong style={{ fontSize: 15 }}>{inc.service}</strong>
                </div>
                <div className="row">
                  {!inc.woken ? <span className="pill dark">ZERO-WAKE</span> : null}
                  <span className="mono small faint">{inc.id}</span>
                </div>
              </div>

              <div className="row small mono faint" style={{ marginTop: 8 }}>
                <span>{inc.action}</span>
                <span>·</span>
                <span>{inc.target_resource}</span>
                {inc.receipt_sha256 ? (
                  <>
                    <span>·</span>
                    <span className="pill green">SHA {inc.receipt_sha256.slice(0, 10)}</span>
                  </>
                ) : null}
              </div>

              <AgentStepper trace={inc.agent_trace} />
            </div>
          ))}
        </div>

        <aside className="panel stack">
          <div className="row between">
            <span className="mono small faint">VOICE GATE</span>
            <span className="pill green">CONF {Math.round(confidence * 100)}%</span>
          </div>

          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              void submit(input);
            }}
          >
            <input
              className="input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="approve fix 1"
              aria-label="Voice Command"
            />
            <div className="row">
              <button type="submit" className="btn primary" disabled={busy || !input.trim()}>
                <Send size={13} /> Execute
              </button>
              <button type="button" className="btn" onClick={startVoice} disabled={listening}>
                <Mic size={13} /> {listening ? "Listening" : "Speak"}
              </button>
            </div>
          </form>

          <div className="row">
            <button type="button" className="btn small" onClick={() => void submit("yes do it", 0.98)}>
              Test Vague
            </button>
            <button type="button" className="btn small primary" onClick={() => void submit("approve fix 1", 0.96)}>
              approve fix 1
            </button>
            <button type="button" className="btn small" onClick={() => void submit("rollback fix 1", 0.95)}>
              <RotateCcw size={12} /> rollback fix 1
            </button>
            <button type="button" className="btn small dark" onClick={() => void submit("grant policy 7d", 0.97)}>
              grant policy 7d
            </button>
          </div>

          {lastRes ? (
            <div className="panel" style={{ background: "var(--bg)", padding: 12 }}>
              <div className="row between">
                <span className={`pill ${lastRes.verdict === "BLOCKED" ? "red" : "green"}`}>{lastRes.verdict}</span>
                <span className="mono small faint">{lastRes.layer}</span>
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
