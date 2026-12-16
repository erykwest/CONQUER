# CONQUER — Spec Kit pilot

## Scope and ownership

Pilot integration of the official GitHub Spec Kit v1.5.1 for Codex. The Context Pyramid remains the product source of truth; feature artifacts describe only an approved delta and link its canonical backlog/decision IDs. No retroactive specification of the game; no gameplay, dependencies at runtime, automated branch creation, deployment, or change to merge policy.

## Setup (feature branch, clean checkout)

Requires Node 22, Git, uv and network access to the pinned upstream release. From the repository root:

```sh
node tools/spec-kit-bootstrap.cjs
```

The installer stages official initialization and the local preset in a temporary directory, validates the Codex skills, then copies only .specify and the upstream speckit-* skill directories. It does not install Git extensions or copy Codex event hooks. Existing conflicting files cause a failure before copying. Review the generated diff; do not commit machine-local feature pointers, credentials or caches. Generated files may be reviewed and versioned separately; do not regenerate an existing initialized checkout. For an already initialized project, review the official upgrade procedure rather than overwriting it.

Restart Codex after installing. The checked-in $conquer-sdd skill is the entry point; upstream skills are available after successful setup. The preset source is docs/context/spec-kit-preset/; it appends project-specific sections to the upstream templates without replacing the upstream workflow.

## Feature workflow

| Step | Gate |
|---|---|
| Specify | Backlog/issue ID, target SHA, approved outcome, acceptance criteria, explicit exclusions |
| Clarify | No blocking product ambiguity; register approved new decisions in DECISIONS |
| Plan | Existing subsystem owners and interfaces; save/migration, determinism, performance, UI/Lab impact |
| Tasks | Each requirement links to an executable check or observable acceptance test |
| Analyze | Read-only cross-check of spec/plan/tasks against code, canonical decisions and concurrent PRs; resolve critical/high/blocking findings before implementation |
| Implement | Existing AGENTS.md workflow and QA; preserve one deployment per completed iteration |
| Converge | Requirement-by-requirement evidence (PASS/FAIL/NOT RUN, command, SHA); rework gaps before declaring done |

In Codex, invoke $speckit-specify, $speckit-clarify, $speckit-plan, $speckit-tasks, $speckit-analyze, $speckit-implement and $speckit-converge. Use a single approved feature branch; do not install the optional Git extension. Keep temporary feature artifacts scoped to the current PR and link the canonical documents. Once reviewed, retain the accepted spec/plan/tasks as historical delta evidence, not as a second live roadmap; reconcile enduring requirements and decisions into their existing owners. No speculative state change or parallel backlog.

Minor isolated bug fixes keep the existing workflow; full SDD is appropriate for new mechanics, cross-system changes, migrations, architectural changes or new public contracts. The pilot is evaluated after one such approved change; no automatic mandate for every PR yet.

## Verification

Run `node --test qa/spec-kit-bootstrap.test.cjs` for offline installer checks; the path-scoped Spec Kit smoke workflow installs the pinned release and checks the actual CLI, generated skills and resolved preset. The semantic review remains an agent/human responsibility; existing Context sync checks filenames, not correctness. Do not claim real upstream execution if only offline checks passed.

Official references: https://github.com/github/spec-kit/releases/tag/v1.5.1 ; https://github.github.io/spec-kit/how-to/existing-projects.html ; https://github.github.io/spec-kit/integrations/codex.html ; https://github.github.io/spec-kit/presets/developing.html .
