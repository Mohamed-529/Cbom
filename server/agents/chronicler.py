from __future__ import annotations

import csv
import io
import time
import uuid
from typing import List, Optional, Tuple

from ..models import AgentRole, AgentStep, AuditEntry, IncidentRecord, StepStatus
from ..storage import CbomStore, utc_now


class ChroniclerAgent:
    """Agent 4 (AUDIT_WRITER): Immutable audit trail, CSV export, and Markdown postmortem."""

    name = "ChroniclerAgent"
    label = "4. Chronicler"
    role = AgentRole.AUDIT_WRITER

    def record(
        self,
        store: CbomStore,
        *,
        incident_id: Optional[str],
        event_type: str,
        verdict: str,
        layer: str,
        transcript: str,
        confidence: float,
        receipt_sha256: Optional[str] = None,
    ) -> Tuple[AgentStep, AuditEntry]:
        t0 = time.perf_counter()
        entry = AuditEntry(
            id=f"aud-{uuid.uuid4().hex[:8]}",
            timestamp=utc_now(),
            incident_id=incident_id,
            event_type=event_type,
            verdict=verdict,  # type: ignore[arg-type]
            layer=layer,
            transcript=transcript,
            confidence=round(confidence, 3),
            receipt_sha256=receipt_sha256,
        )
        store.append_audit(entry)
        latency = round((time.perf_counter() - t0) * 1000, 2)
        step = AgentStep(
            agent=self.name,
            label=self.label,
            role=self.role,
            status=StepStatus.DONE,
            latency_ms=latency,
            handoff={"audit_id": entry.id, "verdict": entry.verdict},
        )
        return step, entry

    def export_csv(self, entries: List[AuditEntry]) -> str:
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(["id", "timestamp", "incident_id", "event_type", "verdict", "layer", "confidence", "receipt_sha256", "transcript"])
        for e in entries:
            writer.writerow([
                e.id,
                e.timestamp,
                e.incident_id or "",
                e.event_type,
                e.verdict,
                e.layer,
                e.confidence,
                e.receipt_sha256 or "",
                e.transcript,
            ])
        return buf.getvalue()

    def build_postmortem_markdown(self, incidents: List[IncidentRecord], entries: List[AuditEntry]) -> str:
        resolved = [i for i in incidents if i.status == "resolved"]
        auto_cnt = sum(1 for i in resolved if not i.woken)
        blocked_cnt = sum(1 for e in entries if e.verdict == "BLOCKED")
        lines = [
            "# Cbom Shift Postmortem",
            "",
            f"- **Incidents**: {len(incidents)} total ({len(resolved)} resolved, {auto_cnt} zero-wake auto-heal)",
            f"- **Blocked Probes**: {blocked_cnt} adversarial/unsafe turns rejected",
            "",
            "## Incident Trace Log",
            "",
            "| ID | Fault | Action | Status | Woken | Receipt |",
            "| :--- | :--- | :--- | :--- | :--- | :--- |",
        ]
        for inc in incidents[:15]:
            rcpt = f"`{inc.receipt_sha256[:12]}`" if inc.receipt_sha256 else "—"
            lines.append(
                f"| `{inc.id}` | `{inc.fault_kind.value}` | `{inc.action}` | **{inc.status.upper()}** | {'YES' if inc.woken else 'NO'} | {rcpt} |"
            )
        return "\n".join(lines) + "\n"
