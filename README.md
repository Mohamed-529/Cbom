# Cbom Control Plane

**Voice-Gated, Multi-Agent Autonomous SRE & Remediation Engine** — built from scratch for the **Zyrelyx Global AI Hackathon**.

## Architecture (4-Agent Orchestration)

```mermaid
flowchart LR
  F["Fault / Voice Command"] --> S["CbomSupervisor"]
  S --> O["1. ObserverAgent<br/>(READ_ONLY)"]
  O --> G["2. SentinelAgent<br/>(ZERO_WRITE_POLICY)"]
  G -- "APPROVED / POLICY_MATCH" --> E["3. OperatorAgent<br/>(WRITE_ONLY_RBAC)"]
  G -- "BLOCKED" --> X["0 Mutations (SKIPPED)"]
  E --> C["4. ChroniclerAgent<br/>(AUDIT_WRITER)"]
  X --> C
  C --> DB[("SQLite WAL<br/>cbom.db")]
```

### Strict Role Separation
| Agent | Role | Responsibility |
| :--- | :--- | :--- |
| `ObserverAgent` | `READ_ONLY` | Maps 6-node mesh blast radius, isolates healthy nodes (`auth-core`), generates dry-run fix |
| `SentinelAgent` | `ZERO_WRITE_POLICY` | Enforces 5 deterministic gates: Kill Switch, TTS Echo Guard, Prompt-Injection/Exact-Phrase Regex, `>=85%` Audio Confidence, RBAC Scope |
| `OperatorAgent` | `WRITE_ONLY_RBAC` | Executes strictly allowlisted ops (`mesh.restore_netpol`, `k8s.restart_deploy`), supports instant rollback, mints SHA-256 receipts |
| `ChroniclerAgent` | `AUDIT_WRITER` | Persists immutable SQLite WAL audit entries, exports CSV, and generates Markdown shift postmortems |

## Project Structure

```text
Cbom/
├── server/
│   ├── app.py                  # FastAPI REST API (/api/v1/*)
│   ├── models.py               # Strict Pydantic v2 schemas
│   ├── mesh.py                 # 6-node service mesh & blast-radius engine
│   ├── storage.py              # Thread-safe SQLite WAL persistence
│   ├── agents/
│   │   ├── observer.py         # Agent 1: Read-Only diagnostics
│   │   ├── sentinel.py         # Agent 2: 5-layer zero-write firewall
│   │   ├── operator.py         # Agent 3: Write-Only RBAC executor + SHA-256 receipts
│   │   ├── chronicler.py       # Agent 4: Audit log, CSV & Markdown postmortem
│   │   └── supervisor.py       # Sequential orchestrator + latency telemetry
│   └── tests/
│       └── test_cbom_e2e.py    # End-to-end + SQLite WAL concurrency Pytest suite
└── client/
    ├── vite.config.ts          # Vite dev server (:5190) + /api proxy (:8020)
    └── src/
        ├── App.tsx             # Hash-routed zero-prose 3D cockpit shell
        ├── api.ts              # Typed API client
        ├── types.ts            # Strict TypeScript contracts
        ├── styles/cockpit.css  # Architectural chalk + 3D orbit/tilt CSS
        └── components/
            ├── OrbitHome.tsx       # 3D auto-orbiting subsystem cards + SVG gauges
            ├── CommandBoard.tsx    # Live incidents + Web Speech API voice gate
            ├── AgentStepper.tsx    # 4-stage live trace + { } JSON handoff drawer
            ├── MeshView.tsx        # Interactive 6-node blast-radius SVG mesh
            ├── RedTeamView.tsx     # 5-layer adversarial attack simulator
            ├── PolicyAuditView.tsx # Standing policies, Kill Switch, CSV & Postmortem
            └── RadialGauge.tsx     # Live SVG radial gauge component
```

## Quick Start

### 1. Backend (FastAPI + SQLite WAL)
```bash
pip install -r server/requirements.txt
python -m uvicorn server.app:app --host 127.0.0.1 --port 8020
```

### 2. Frontend (React + Vite + Motion)
```bash
cd client
npm install
npm run dev
```
Open `http://127.0.0.1:5190/`.

### 3. Automated Verification
```bash
python -m pytest server/tests/test_cbom_e2e.py -v
cd client && npm run build
```
