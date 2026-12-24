# CI and repository governance

- Read [CI guide](../docs/CI.md) and [PR workflow](../docs/context/PR-WORKFLOW.md) before modifying workflows. Preserve required regressions and fail-closed context checks; do not weaken CI to save deployment minutes.
- Keep GitHub Actions testing separate from Vercel deployment. Root `vercel.json` is main-only; no automatic preview builds unless requested. CI jobs must not expose secrets or gain unnecessary permissions.
- Prefer scoped triggers with documented coverage; verify actual workflow/run status rather than interpreting check availability as success.
