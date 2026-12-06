const COLUMNS: Array<{ label: string; links: Array<{ text: string; href: string }> }> = [
  {
    label: "Control",
    links: [
      { text: "Home Cockpit", href: "#home" },
      { text: "Command Board", href: "#board" },
      { text: "Service Mesh", href: "#mesh" },
      { text: "Red-Team Shield", href: "#redteam" },
      { text: "Governance & Audit", href: "#governance" },
    ],
  },
  {
    label: "Agents",
    links: [
      { text: "1. Observer (Read-Only)", href: "#board" },
      { text: "2. Sentinel (Zero-Write)", href: "#redteam" },
      { text: "3. Operator (RBAC)", href: "#mesh" },
      { text: "4. Chronicler (Audit)", href: "#governance" },
    ],
  },
  {
    label: "Security",
    links: [
      { text: "5-Layer Firewall", href: "#redteam" },
      { text: "SHA-256 Receipts", href: "#governance" },
      { text: "Global Kill Switch", href: "#governance" },
    ],
  },
  {
    label: "Runtime",
    links: [
      { text: "SQLite WAL Engine", href: "#governance" },
      { text: "Blast-Radius Graph", href: "#mesh" },
      { text: "Standing Policies", href: "#governance" },
    ],
  },
];

export function Footer({
  online,
  applyEnabled,
}: {
  online: boolean;
  applyEnabled: boolean;
}) {
  return (
    <footer className="ed-footer">
      <div className="ed-footer-cols">
        {COLUMNS.map((col) => (
          <div key={col.label} className="ed-footer-col">
            <div className="ed-footer-label">{col.label}</div>
            {col.links.map((l) => (
              <a key={l.text} href={l.href}>
                {l.text}
              </a>
            ))}
          </div>
        ))}
      </div>

      <div className="ed-wordmark" aria-hidden="true">
        Cbom
      </div>

      <div className="ed-footer-line">
        <span>© Cbom Control Plane · Multi-Agent Autonomous SRE</span>
        <span className="row">
          <span className={`pill ${online ? "green" : "red"}`}>{online ? "API LIVE" : "OFFLINE"}</span>
          <span className={`pill ${applyEnabled ? "green" : "red"}`}>{applyEnabled ? "RBAC ARMED" : "LOCKED"}</span>
        </span>
        <span className="mono">v1.0.0</span>
      </div>
    </footer>
  );
}
