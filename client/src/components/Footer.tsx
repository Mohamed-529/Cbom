import { CbomLogo } from "./CbomLogo";

export function Footer({
  online,
  applyEnabled,
}: {
  online: boolean;
  applyEnabled: boolean;
}) {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <a href="#home" className="brand">
            <CbomLogo size={26} />
            <span>Cbom</span>
            <span className="mono small footer-sub">CONTROL PLANE</span>
          </a>
          <div className="row" style={{ marginTop: 10 }}>
            <span className={`pill ${online ? "green" : "red"}`}>{online ? "API LIVE" : "OFFLINE"}</span>
            <span className={`pill ${applyEnabled ? "green" : "red"}`}>
              {applyEnabled ? "RBAC ARMED" : "KILL LOCKED"}
            </span>
          </div>
        </div>

        <div className="footer-col">
          <div className="footer-h mono">MODULES</div>
          <div className="footer-links">
            <a href="#home">Home</a>
            <a href="#board">Command Board</a>
            <a href="#mesh">Service Mesh</a>
            <a href="#redteam">Red Team</a>
            <a href="#governance">Audit &amp; Kill</a>
          </div>
        </div>

        <div className="footer-col">
          <div className="footer-h mono">RUNTIME</div>
          <div className="footer-meta mono small">
            <span>4-AGENT SUPERVISOR</span>
            <span>SQLITE WAL</span>
            <span>SHA-256 RECEIPTS</span>
            <span>ZERO AWS</span>
          </div>
        </div>
      </div>

      <div className="footer-bottom mono small">
        <span>CBOM · v1.0.0</span>
        <span>ZYRELYX AI HACKATHON</span>
      </div>
    </footer>
  );
}
