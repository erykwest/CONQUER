---
name: conquer-sdd
description: Guide a CONQUER feature or cross-system change through Spec Kit and the canonical Context Pyramid; clarify, analyze and converge before integration.
---

# CONQUER SDD

1. Read AGENTS.md and docs/context/README.md, then follow PROTOCOL.md. Verify target HEAD, open PRs, backlog ID, owning subsystem and existing tests.
2. Follow docs/context/SPEC-KIT.md. For a substantial feature use installed $speckit-specify, $speckit-clarify, $speckit-plan, $speckit-tasks, $speckit-analyze, $speckit-implement and $speckit-converge in that order. Invoke the named skills separately when the agent supports it. If the official skills are missing, report that explicitly; bootstrap using the documented command only on a clean feature branch. Do not represent a manual review as an upstream Spec Kit run.
3. Before implementation, ask only material product questions. Stop on unresolved blocking decisions; record answers in the canonical decision register where required. Map every acceptance requirement to a test/task and flag scope, dependency, save, performance, UI and architecture conflicts.
4. Implement only the approved delta on the feature branch. Reuse existing QA and Asset Lab. Do not change branches automatically, merge prematurely, alter CI/deploy policy or invent a new system.
5. Converge: compare each requirement with source and executed evidence, not just ticked tasks. Record PASS/FAIL/NOT RUN and blockers; no merge with unresolved acceptance failures. Update STATUS/BACKLOG/CHANGELOG in the same operational PR, and DECISIONS/ROADMAP if affected.
6. Small fixes use the existing lightweight regression workflow (repro, fix, relevant QA, context and PR); no mandatory full spec for a typo or isolated repair.
