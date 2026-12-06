from __future__ import annotations

import json
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional

from .models import AgentStep, AuditEntry, FaultKind, IncidentRecord, StandingPolicy


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


class CbomStore:
    """Thread-safe SQLite WAL persistence layer for Cbom."""

    def __init__(self, db_path: str | Path) -> None:
        self.db_path = str(db_path)
        self._lock = threading.RLock()
        self._init_schema()

    @contextmanager
    def _conn(self) -> Iterator[sqlite3.Connection]:
        with self._lock:
            conn = sqlite3.connect(self.db_path, timeout=10.0, check_same_thread=False)
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute("PRAGMA synchronous=NORMAL;")
            conn.execute("PRAGMA busy_timeout=5000;")
            try:
                yield conn
                conn.commit()
            finally:
                conn.close()

    def _init_schema(self) -> None:
        with self._conn() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS incidents (
                    id TEXT PRIMARY KEY,
                    fault_kind TEXT NOT NULL,
                    service TEXT NOT NULL,
                    action TEXT NOT NULL,
                    target_resource TEXT NOT NULL,
                    status TEXT NOT NULL,
                    woken INTEGER NOT NULL,
                    handled_by TEXT NOT NULL,
                    blast_count INTEGER NOT NULL,
                    total_nodes INTEGER NOT NULL,
                    receipt_sha256 TEXT,
                    created_at TEXT NOT NULL,
                    resolved_at TEXT,
                    mttr_seconds REAL,
                    agent_trace_json TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS policies (
                    id TEXT PRIMARY KEY,
                    fault_kind TEXT NOT NULL,
                    action TEXT NOT NULL,
                    target_resource TEXT NOT NULL,
                    max_uses INTEGER NOT NULL,
                    uses INTEGER NOT NULL,
                    expires_at TEXT NOT NULL,
                    granted_phrase TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    active INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS audit_entries (
                    id TEXT PRIMARY KEY,
                    timestamp TEXT NOT NULL,
                    incident_id TEXT,
                    event_type TEXT NOT NULL,
                    verdict TEXT NOT NULL,
                    layer TEXT NOT NULL,
                    transcript TEXT NOT NULL,
                    confidence REAL NOT NULL,
                    receipt_sha256 TEXT
                );
                CREATE TABLE IF NOT EXISTS kv_state (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
                """
            )
            conn.execute(
                "INSERT OR IGNORE INTO kv_state (key, value) VALUES ('apply_enabled', 'true')"
            )

    def get_apply_enabled(self) -> bool:
        with self._conn() as conn:
            row = conn.execute("SELECT value FROM kv_state WHERE key='apply_enabled'").fetchone()
            return (row["value"] if row else "true") == "true"

    def set_apply_enabled(self, enabled: bool) -> bool:
        with self._conn() as conn:
            conn.execute(
                "INSERT OR REPLACE INTO kv_state (key, value) VALUES ('apply_enabled', ?)",
                ("true" if enabled else "false",),
            )
        return enabled

    def save_incident(self, inc: IncidentRecord) -> None:
        trace_json = json.dumps([s.model_dump() for s in inc.agent_trace])
        with self._conn() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO incidents (
                    id, fault_kind, service, action, target_resource, status,
                    woken, handled_by, blast_count, total_nodes, receipt_sha256,
                    created_at, resolved_at, mttr_seconds, agent_trace_json
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    inc.id,
                    inc.fault_kind.value,
                    inc.service,
                    inc.action,
                    inc.target_resource,
                    inc.status,
                    1 if inc.woken else 0,
                    inc.handled_by,
                    inc.blast_count,
                    inc.total_nodes,
                    inc.receipt_sha256,
                    inc.created_at,
                    inc.resolved_at,
                    inc.mttr_seconds,
                    trace_json,
                ),
            )

    def _row_to_incident(self, row: sqlite3.Row) -> IncidentRecord:
        raw_trace = json.loads(row["agent_trace_json"] or "[]")
        return IncidentRecord(
            id=row["id"],
            fault_kind=FaultKind(row["fault_kind"]),
            service=row["service"],
            action=row["action"],
            target_resource=row["target_resource"],
            status=row["status"],
            woken=bool(row["woken"]),
            handled_by=row["handled_by"],
            blast_count=row["blast_count"],
            total_nodes=row["total_nodes"],
            receipt_sha256=row["receipt_sha256"],
            created_at=row["created_at"],
            resolved_at=row["resolved_at"],
            mttr_seconds=row["mttr_seconds"],
            agent_trace=[AgentStep(**s) for s in raw_trace],
        )

    def list_incidents(self) -> List[IncidentRecord]:
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT * FROM incidents ORDER BY created_at DESC"
            ).fetchall()
            return [self._row_to_incident(r) for r in rows]

    def get_incident(self, inc_id: str) -> Optional[IncidentRecord]:
        with self._conn() as conn:
            row = conn.execute("SELECT * FROM incidents WHERE id=?", (inc_id,)).fetchone()
            return self._row_to_incident(row) if row else None

    def save_policy(self, policy: StandingPolicy) -> None:
        with self._conn() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO policies (
                    id, fault_kind, action, target_resource, max_uses, uses,
                    expires_at, granted_phrase, created_at, active
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    policy.id,
                    policy.fault_kind.value,
                    policy.action,
                    policy.target_resource,
                    policy.max_uses,
                    policy.uses,
                    policy.expires_at,
                    policy.granted_phrase,
                    policy.created_at,
                    1 if policy.active else 0,
                ),
            )

    def list_policies(self, active_only: bool = True) -> List[StandingPolicy]:
        with self._conn() as conn:
            q = "SELECT * FROM policies WHERE active=1 ORDER BY created_at DESC" if active_only else "SELECT * FROM policies ORDER BY created_at DESC"
            rows = conn.execute(q).fetchall()
            return [
                StandingPolicy(
                    id=r["id"],
                    fault_kind=FaultKind(r["fault_kind"]),
                    action=r["action"],
                    target_resource=r["target_resource"],
                    max_uses=r["max_uses"],
                    uses=r["uses"],
                    expires_at=r["expires_at"],
                    granted_phrase=r["granted_phrase"],
                    created_at=r["created_at"],
                    active=bool(r["active"]),
                )
                for r in rows
            ]

    def revoke_policy(self, policy_id: str) -> bool:
        with self._conn() as conn:
            cur = conn.execute("UPDATE policies SET active=0 WHERE id=?", (policy_id,))
            return cur.rowcount > 0

    def append_audit(self, entry: AuditEntry) -> None:
        with self._conn() as conn:
            conn.execute(
                """
                INSERT INTO audit_entries (
                    id, timestamp, incident_id, event_type, verdict,
                    layer, transcript, confidence, receipt_sha256
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    entry.id,
                    entry.timestamp,
                    entry.incident_id,
                    entry.event_type,
                    entry.verdict,
                    entry.layer,
                    entry.transcript,
                    entry.confidence,
                    entry.receipt_sha256,
                ),
            )

    def list_audit(self, limit: int = 100) -> List[AuditEntry]:
        with self._conn() as conn:
            rows = conn.execute(
                "SELECT * FROM audit_entries ORDER BY timestamp DESC LIMIT ?",
                (limit,),
            ).fetchall()
            return [
                AuditEntry(
                    id=r["id"],
                    timestamp=r["timestamp"],
                    incident_id=r["incident_id"],
                    event_type=r["event_type"],
                    verdict=r["verdict"],
                    layer=r["layer"],
                    transcript=r["transcript"],
                    confidence=r["confidence"],
                    receipt_sha256=r["receipt_sha256"],
                )
                for r in rows
            ]
