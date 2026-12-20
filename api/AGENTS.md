# Server-facing endpoints

- Verify the live endpoint contract before editing. `telemetry.js` currently returns disabled (404); do not reactivate ingestion without approved authentication, validated payloads, durable storage and rate limits.
- Do not store credentials or personal telemetry in source/logs. Keep errors minimal and cache policy appropriate. Read [hardening](../docs/HARDENING-2026-11-19.md) as a dated snapshot and run relevant root tests and context checks.
