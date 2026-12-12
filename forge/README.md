# AegisOps — Codegeist 2026
Working name. Native Jira incident evidence and decision review.
## Prize strategy
Software Teams + Rovo Agents / MCP; Graph and Marketplace contingent on verified eligibility and access.
## Milestone 1
Read Jira issue as invoking user, collect evidence, return cited hypotheses, evaluate allowlisted recommendations. No infrastructure writes. Treat issue content as untrusted data.
## Current state
Policy prototype only. Run node --test forge/tests/policy.test.mjs from repository root. Forge registration, manifest, real Jira integration and deployment pending. Evidence identifiers are syntactically checked only; provenance must be verified server-side.
## References
https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-mcp/
https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/
