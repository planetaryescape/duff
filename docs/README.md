# Duff documentation

Code establishes current behavior. The blueprint describes intended contracts.
The plan describes future work. The log records observed delivery.

| Record | Purpose | Status |
| --- | --- | --- |
| [Terminal client](terminal.md) | Editable branch review and multi-repo conversation companion with normal Neovim | Implemented; verification and limits recorded |
| [Blueprint](blueprint/README.md) | Product, architecture, and decisions | Mixed, sections labelled |
| [Capabilities and review session](blueprint/04-capabilities-and-review-session.md) | Discovery, exact-revision PR preparation, saved sessions and job ownership | Implemented; qualification and limits in the delivery log |
| [Implementation plan](implementation-plan.md) | Ordered, usable slices | Current |
| [Implementation log](implementation-log.md) | Results and verification | Historical |
| [Inline PR comments spec](../.specs/inline-pr-comments/PROGRESS.md) | Native immutable-diff discussion, durable drafts, provider writes and delivery slices | Design complete; implementation in progress |

Read the overview, relevant contract, referenced decisions, then the plan and recent log.
The original local `review-workspace-problem-ux.md` remains an untracked draft, not the delivery contract.
It includes commit navigation and notes that are not implemented or part of this first slice.
