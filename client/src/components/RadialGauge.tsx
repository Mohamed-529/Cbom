export function RadialGauge({
  value,
  max,
  label,
  display,
  tone = "accent",
}: {
  value: number;
  max: number;
  label: string;
  display: string;
  tone?: "accent" | "green" | "ink";
}) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const ratio = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const offset = c * (1 - ratio);
  const stroke = tone === "green" ? "#15803d" : tone === "ink" ? "#18191b" : "#ff4a1f";

  return (
    <div className="gauge-card">
      <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r={r} fill="none" stroke="rgba(24,25,27,0.12)" strokeWidth="5" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={stroke}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 28 28)"
          style={{ transition: "stroke-dashoffset 0.5s ease" }}
        />
      </svg>
      <div>
        <div className="gauge-val">{display}</div>
        <div className="gauge-lbl">{label}</div>
      </div>
    </div>
  );
}
