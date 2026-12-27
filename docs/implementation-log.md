# Implementation log

## 2026-10-26: Inline PR discussion integration

Scope: immutable native discussion for GitHub/Azure, PR/comparison/side-qualified snapshot URIs, adjacent Markdown draft composition, durable local SQLite recovery, explicit create/reply/resolve/reopen, default-visible toolbar toggle, and unplaced/limited/stale/uncertain states. Pending provider comments keep their publication label; Duff does not submit pending reviews. Core and extension implementation used separate Sol 6.1 tasks.

Upstream: the other agent's dashboard/statistics work is preserved in PR #22, `845d23b`, with the review-found Azure cursor fix at `eca34db`. The comments branch is based on that fix. Nothing in this entry claims either PR is merged or released.

Review: the [combined review record](inline-discussion-review.md) covers the upstream work and new core/extension code. All three proven findings were corrected and independently closed. Core checks reached 230 tests; extension checks reached 96 before the two final real-SQLite reservation regressions. All ten store tests passed after the last fix.

Native supplied-provider evidence exercised both immutable diff sides, initial resolved collapse, inert comment content, adjacent drafts, acknowledged Unicode recovery after process restart, Reply/Resolve/Reopen, creation preflight, Discard, uncertain-send retention and global inactive recovery. Reload recorded zero automatic mutation dispatches. Tests used fake providers and isolated storage, not live writes. Screenshots and reports were inspected under `/private/var/folders/pg/vp1mhynx13v3qrprvnbccpk40000gn/T/opencode/duff-inline-native/`.

Installed-artifact evidence: `bun run package` produced self-contained `duff-0.2.1.vsix`, SHA256 `ef5a2eec069a5756546d686a368bfa0c003275c786de5f80820b3e4a01814317`. The final VSIX was reinstalled into the separate test extensions/profile, and packaged/built/installed bundles matched byte-for-byte. Activation, clean reload and public immutable local diff smoke passed. All 14 discussion command IDs and menu/view contributions were present. Active-PR provider handlers and persistence were exercised by the separate fixture, not the installed production artifact. Final reports/screenshots are under `duff-inline-installed/` beside the native evidence directory. The test repository `gbfm` remained clean on its original branch/commit.

Full-stack verification passed: `bun run check`, `bun run test` (328 application tests plus rule tests), `bun run build`, and `bun run package`. Default test concurrency caused existing real-Git timeouts on both this branch and unchanged upstream `eca34db`. Thirteen workers produced six timeouts; two workers produced two; one worker passed three consecutive full application runs, with the final full test command also passing rule tests. `test:app` now uses `--maxWorkers=1`; deadlines, assertions, tests and hooks are unchanged. Runs took roughly 82-92 seconds with one worker. Exact OS contention was not profiled. The final application artifact passed installed smoke; the runner-only change does not alter that bundle.

Limits: adjacent composition is agent-selected to enable stable API autosave. Visibility persistence is workspace-backed, not independent for duplicate windows sharing one workspace. New threads are single-line; GitHub creation is current-head/right-side only, Azure creation requires an exact retained iteration. Live provider writes, Azure server offset/tracking behavior, exhaustive native editing-during-send and power-loss behavior are not qualified. No owner-profile extension installation or live provider mutation was performed. The isolated installed test window remains available for inspection.

## 2026-10-09: Local review and development workflow

Related: S01, S02, D001, D002.
Baseline: inspected local commits titled `feat(review): compare branches in native diffs` and `build(dev): start Bun watcher with F5`.

Result: Duff now has a dedicated Activity Bar entry, branch comparison, a changed-file list, native immutable diffs, and workspace-file navigation.
Effect and @effect/vitest are pinned to stable 4.0.2, confirmed against the package registry.
The local pre-commit hook runs check, test, and build.

| Check | Result | Evidence or limit |
| --- | --- | --- |
| `bun run check` | Passed | Strict TypeScript and type-aware ESLint |
| `bun run test` | Passed, 3 tests | Real Git repositories test divergence, dirty edits, unusual paths, renames, detached HEAD, empty reviews, and typed failures |
| `bun run build` | Passed | Node-targeted CommonJS extension bundle |
| Native UI | Passed for exercised flows | Isolated VS Code host: icon, compare button, picker, four file statuses, side-by-side diffs, workspace-file action |
| Dirty workspace distinction | Passed | Committed diff shows value 2; separate real-file editor shows value 99 |
| Bun watch | Initial build and rebuild observed | Background task matcher updated to Bun's actual `Bundled` output |
| Full F5 session | Not independently exercised | Launch/task wiring inspected; development host launched separately |
| Provider features | Not run | Not implemented |

Visual evidence is local under `.amp/in/artifacts/`, not committed or public.
Known limits: historical LSP behavior, binaries, large repositories, and automatic branch refresh are not qualified.
The fence is partial compared with rat-stack; see [architecture limits](blueprint/01-architecture.md#fence-and-limits).

Delivery: review slice and development workflow committed locally as separate commits with the titles above.
No push, merge, publication, or deployment was performed.

## 2026-10-09: Identity and provider blueprint

Related: D003–D005, S03–S06.
Result: documented the owner's required order, safe Git-context inspection, and GitHub/Azure provider-plugin boundaries.
Used the owner's `maintaining-blueprints` skill and templates from `~/dotfiles`.
Provider requirements are accepted but not implemented. Built-in plugin packaging and authentication mechanisms remain proposals.

Verification: repository-relative document links and status claims checked against current files and executed evidence.
This documentation does not establish runtime behavior for identity inspection or provider discovery.
Remaining work: implement and verify S03 before provider discovery, then settle packaging/authentication choices for S04.
Delivery at authoring: local documentation edits, pending their own atomic documentation commit. No provider code was changed.

## 2026-10-09: Editor Node-global configuration

Result: explicitly enabled Node ambient types and configured VS Code to offer the workspace TypeScript version.
The owner reported `Cannot find name 'AbortController'` in the editor. The current command-line compiler did not reproduce it.
Verification: check, all 3 tests, and build passed. Installed Node declarations include AbortController.
Remaining uncertainty: the original editor's language-server state was not inspected. The owner may need to select Workspace Version and restart TS Server.
Delivery: separate local commit titled `fix(types): declare Node globals for the editor`. No runtime cancellation code was changed.

## 2026-10-09: List and tree layouts

Result: Changed Files now switches between a flat list and expandable directory tree using its toolbar or the command palette.
The workspace remembers the layout across development-window reloads. Both layouts retain immutable diffs and workspace-file actions.
List descriptions distinguish matching filenames in different directories. Tree mode includes only changed paths, not the whole workspace.

Verification: check, 3 existing Git tests, and build passed. An isolated native VS Code host exercised list/tree switching, nested folders, duplicate filenames, diff opening, workspace-file opening, and saved tree layout after reload and a new comparison.
Inspected screenshots: `.amp/in/artifacts/file-list.png` and `.amp/in/artifacts/file-tree.png`.
Delivery: prepared as one local feature commit, with no push or publication. Git-context inspection remains the next slice.

## 2026-10-09: Local Git-context inspection

Related: S03, D003. Result: native Git Context view with explicit inspection/refresh, effective configured identity and provenance, separate author/committer, sanitized fetch remotes, safe helper declarations, and SSH-command metadata.
No credential helper is executed, no key is read, and no network authentication is attempted.
Per-remote helper selection, credential username, and `useHttpPath` remain incomplete; the UI states that helper selection is unresolved.

The first isolated tests missed Apple Git's built-in `unknown` scope. The actual development host reproduced the failure. Duff now preserves that valid scope, with a platform-config regression check alongside isolated fixtures.
The failure panel updates before awaiting notification dismissal and clears previous identity rows.

Verification: check, 7 real-Git tests, and build passed. Native inspection succeeded with the host's inherited osxkeychain helper. Injecting invalid config into the disposable UI fixture produced an explicit failure state; the fixture was restored afterward.
Inspected screenshots: `.amp/in/artifacts/git-context.png` and `.amp/in/artifacts/git-context-failure.png`.
Delivery: local feature commit; no push, publication, or provider discovery.

## 2026-10-09: Authenticated Hetzner operation telemetry

Result: named operation spans and correlated outcome logs export through the existing authenticated Planetaryescape collector to Tempo and Loki in development mode.
The launcher scopes the decrypted SOPS token to VS Code's separate development profile. Missing or invalid authentication disables export. Normal extension mode does not export.
Serialization removes private attributes and exception details; Git errors no longer expose raw command diagnostics. Exporter lifetimes belong to the managed runtime.

Verification: check, all 8 tests, build, and Fish syntax checks passed. The telemetry test verifies nested parent spans, failure status, outcome correlation, authentication headers, and removal of private payloads.
An isolated, authenticated native host exercised Git-context inspection, branch selection, comparison, and immutable diff reads. Read-only queries against Hetzner Tempo and Loki confirmed real Duff data, not just a connectivity smoke trace.
Example comparison trace: `53c79e081f07317dc7494d1066c9497f`. Branch-listing trace `e5e7e55700ecb15e6ed4f9b51d2926f2` has the same trace ID in its Loki outcome log.

Two integration issues were fixed during validation: Bun's CommonJS output needed explicit import.meta definitions for Node activation, and the composition root needed provideMerge to retain the tracer for runtime operations.
Limits: the skill prefers protobuf; this exporter uses accepted OTLP HTTP JSON for privacy projection. The collector adds tunnel pod metadata to external logs. No shared infrastructure was changed.
The exact launcher has a syntax check; native authentication was exercised with an equivalent scoped launch using an isolated profile. Automatic extension-host hot reload remains unimplemented: Bun rebuilds, then Developer: Reload Window activates the changes.
Delivery: one local observability slice, with no push, publication, or deployment.

## 2026-10-09: Open the current file from a diff

Result: the existing Open Workspace File action is available in the Duff snapshot editor toolbar and command palette, not only on changed-file rows.
The active diff's modified-side snapshot supplies the repository and path independently of the latest comparison. The real file opens in a non-preview tab; committed diff contents remain unchanged.
Snapshot inputs are decoded with the existing Schema before opening a file. Missing working-tree files retain the existing safe error handling.

Verification: check, all 8 existing tests, and build passed. An isolated native host exercised the toolbar and command palette. The committed diff showed value 2; the action opened the same file's uncommitted value 99 in a normal editor tab.
Inspected screenshots: `.amp/in/artifacts/open-current-diff.png` and `.amp/in/artifacts/open-current-file.png`.
VSCodium also exercised the deleted-file information state. A real-repository check in `~/source/oss/gbfm` matched Git's two changed files against origin/prod and opened the real render.ts from its diff toolbar. The branch and pre-existing untracked files remained unchanged.
Inspected real-repository screenshots: `.amp/in/artifacts/gbfm-current-diff.png` and `.amp/in/artifacts/gbfm-current-file.png`.
Renamed-file selection follows the modified-side path by construction but was not independently exercised in this native check.
Delivery: local feature slice; no push, publication, or deployment.

## 2026-10-09: Feature-owned Bun workspace

Related: D006. Result: two private workspace packages, headless core and VS Code extension, with explicit exports and one lockfile. Review and Git-context modules now keep schemas, errors, service contracts, Git Layers, and tests together. The proposed third Git package was discarded before committing.
The root coordinates check, test, build, watch, and packaging. F5 and the Fish launcher now use `packages/extension`. The extension supplies GitContext's environment at activation instead of core capturing it on import.
This intentionally follows OpenCode v2's runtime-capable core rather than rat-stack's strict adapter-package separation. The fence rejects core imports of VS Code and extension code; it does not prove every alias or re-export boundary.

Verification: frozen Bun install, both package typechecks, ESLint, all 8 existing tests, build, VSIX packaging, and Fish syntax passed. A negative ESLint probe rejected VS Code and relative extension imports from core.
The VSIX contains the manifest, bundled CommonJS, and icon, with no workspace symlinks, source, node_modules, or source maps. It installed successfully into the isolated VSCodium profile.
The installed artifact compared gbfm's current branch against origin/prod, showed the same two changed paths as Git, opened the render.ts committed diff, and opened its current file through the toolbar. gbfm's branch and existing untracked files were unchanged.
Inspected screenshot: `.amp/in/artifacts/workspace-installed-diff.png`. This packaging check used normal extension mode, so no telemetry exporter ran. Full F5 automation and authenticated Hetzner delivery were not rechecked in this structural slice.
Delivery: prepared as a local workspace commit. Feature command extraction is the next behavior-preserving slice. No push, publication, or deployment.

## 2026-10-09: Feature-owned extension registration

Result: review and Git-context command registration live beside their respective views. The 24-line extension entrypoint assembles Layers, coordinates the two features, and owns runtime disposal. Shared operation failure/telemetry handling and workspace-folder selection have separate editor-boundary modules, used by both features.
The workspace slice above was committed locally as `refactor: group features in a Bun workspace`. This second slice preserves command IDs, messages, saved layout, pinned diffs, cancellation handling, subscriptions, and Git-context invalidation on successful comparison or refresh.
The fence additionally rejects relative imports of core source from extension code; a negative stdin probe confirmed the restriction. Existing runtime-construction restrictions remain in place.

Verification: both typechecks, ESLint, all 8 existing tests, build, and VSIX packaging passed. A clean VSCodium development host on gbfm exercised branch selection against origin/prod, the two expected files, immutable diff rendering, current-file opening, list-to-tree switching, context inspection, and comparison refresh. DOM checks confirmed successful identity inspection and that refresh cleared identity rows while retaining the two-file tree.
Inspected screenshot: `.amp/in/artifacts/feature-owned-diff.png`. gbfm's branch and existing untracked files stayed unchanged. Obsolete test hosts were closed before replacement; one development host remains for inspection.
Limits: the pending-inspection race and full F5 launch were not independently automated in this slice. Their existing request-generation and launch wiring were preserved. No authenticated telemetry export was attempted during this refactor.
Delivery: prepared as a separate local refactor commit. No push, publication, deployment, provider integration, or infrastructure changes.

## 2026-10-10: Per-remote credential policy increment

Related: S03, D003, plugin Slice 1. Result: conventional HTTP(S) remotes now show configured helpers after resets, configured username, and `useHttpPath` with provenance. The native tree groups policy beneath each remote and keeps all helper declarations in a separate collapsed group. SSH explicitly reports that HTTP credential helpers do not apply.

Git supplies include/scope expansion, URL matching, and boolean decoding. Unique synthetic marker keys preserve every matching declaration; Duff folds them in config order rather than incorrectly selecting one most-specific helper. Temporary config goes through stdin, and subprocess input/output share the operation's cancellation signal. No credential helper, network authentication, login, fetch, or provider API was invoked.

Verification: the new public-service regression failed before implementation, then passed. Both typechecks, ESLint, all 9 tests, build, and VSIX packaging passed. Real Git fixtures cover helper accumulation, resets, path boundaries, last-matching scalar precedence, boolean defaults and implicit true, separate SSH, unresolved partial patterns, and the existing secret canary. Packaging initially failed because the temporary Bun vsce cache lacked usable dependencies; reinstalling that disposable cache fixed it without repository dependency changes.

Native verification reused one isolated VSCodium host. A disposable repository showed cache/host-only and manager/path-aware policies, a separate SSH state, an unresolved userinfo-bearing URL, and expanded safe declarations. DOM checks excluded the synthetic secret. Inspected screenshots: `.amp/in/artifacts/credential-http.png` and `.amp/in/artifacts/credential-declarations.png`. The fixture was removed, and the host returned to gbfm. gbfm's comparison against origin/prod still produced Git's two expected paths and opened the render.ts diff. Its branch and six preexisting untracked PNGs stayed unchanged.

Limits: userinfo-bearing remotes, encoded/nonstandard paths, and partial/user-qualified or unsupported credential patterns remain explicitly unresolved. This is a usable increment, not complete S03 or provider discovery. The new VSIX was packaged but not reinstalled for this increment. Authenticated telemetry export and ADO native discovery were not exercised. The approved frontend repositories remain available for the Azure slice.

Delivery: prepared as one atomic local feature commit, `feat(git-context): show per-remote credential policy`. No push, publication, merge, deployment, or shared infrastructure change. Blueprint progress now records implementation authorization; full-folder Plannotator feedback has not returned.

## 2026-10-10: Shared plugin contract and usable GitHub discovery

Result: one provider capability owns recognition, silent authentication, explicit connection, and paginated open-PR reads. The registry-driven core service preserves independent ordered outcomes, rejects ambiguous routes without I/O, validates issued cursors, and discards them on refresh. GitHub owns protocol decoding, trusted browser URLs, draft/fork normalization, session-bound pagination, and cooldowns. Native integration cancels replaced inspection/discovery work, retains partial pages, deduplicates repeated PRs, and keeps review independent. A setting disables provider reads entirely.

Native sessions and Effect HttpClient are supplied at construction. Construction does not authenticate or make requests. Connect is the only prompting operation and discloses broad permissions. HTTP requests reject redirects and have a 20-second deadline; native silent authentication has 12 seconds and Connect 120 seconds. The editor authentication promise is not cancellable underneath; generation checks prevent its late completion from publishing stale results. No credential helper runs. Named spans and truthful partial summaries retain the existing development-only export privacy projection.

Verification: workspace typechecks, ESLint, supplied-service/HTTP tests, GitHub adapter tests, existing Git regressions, and build passed. Deterministic native fixtures in one isolated VSCodium host on gbfm exercised draft/fork rows, explicit Load More, duplicate replacement across pages, completed pagination, a next-page outage that retained earlier PRs, and independent missing-authentication presentation. Inspected captures: `.amp/in/artifacts/provider-first.png`, `provider-complete.png`, `provider-partial.png`, and `provider-auth.png`. The fixture banner makes clear that these are not live provider results. The Azure fixture is part of the next adapter slice, not this commit's registry.

Limits: no real provider requests, sign-in, fetching, checkout, PR mutation, or authenticated telemetry export was used in these checks. Advanced credential patterns remain safe unresolved states; provider sessions do not depend on them. gbfm changed branch/worktree state externally during this session; Duff did not perform those changes. Opening a PR locally remains S06, not part of discovery.

Publication: at the owner's request, checked tracked history for common credential forms and unpublished artifacts, then created public `https://github.com/planetaryescape/duff` and pushed the committed baseline. Matches were synthetic canary fixtures. This is repository publication, not a package release or deployment. The feature increment is prepared as a separate atomic commit; its push follows verification.

## 2026-10-10: Azure DevOps parity and packaged verification

Result: the built-in Azure DevOps adapter is registered alongside GitHub without provider-specific host branches. It recognizes modern/legacy HTTPS and Azure v3 SSH remotes, uses a supplied Microsoft session, normalizes active PRs and forks, validates session-bound continuations, and observes retry cooldowns. Missing authentication remains a failure, not an empty result. Blueprint status now distinguishes implemented discovery from the proposed local-PR review follow-up.

Verification: both typechecks, ESLint, all 35 tests, build, and VSIX packaging passed. Azure adapter tests cover remote recognition, empty and multi-page results, drafts, forks, malformed responses, authentication failures, interruption, continuation validity, and cooldowns. Read-only GitContext inspection of the approved srx-app checkout fed the real Azure adapter and shared service with a supplied absent session: recognition succeeded, AuthenticationRequired was returned, and HTTP calls remained zero.

Native fixture captures show both providers, completed and failed pagination, and independent authentication states; see the preceding entry. Reloading the latest fixture bundle also confirmed accessible provider/PR labels include provider names, IDs, and draft state. These are supplied-service results, not authenticated account evidence.

The new VSIX contains only the manifest, bundle, and icon. It installed successfully into the isolated VSCodium profile. One normal installed-extension window replaced the fixture host on gbfm, with automatic discovery disabled. The comparison against origin/prod showed Git's 22 committed changed paths on the current feat/admin-featured-mix branch, opened the exports.ts native diff, and opened its real file through Open Workspace File. Inspected screenshot: `.amp/in/artifacts/providers-installed-review.png`. Existing dirty gbfm files were left untouched. The Azure checkout remained clean. Scratch verification code and the fixture harness were removed after checking; obsolete test windows were closed.

Limits: real provider requests and native sign-in remain unverified. No fetch, checkout, provider mutation, authenticated telemetry check, deployment, or shared infrastructure change ran. Advanced credential patterns remain explicitly unresolved. The packaged VSIX is a local artifact, not a Marketplace release. Public repository publication is authorized separately by the owner at `https://github.com/planetaryescape/duff`.

## 2026-10-10: Manual pull-request checks

The owner requested a button inside the Pull Requests pane. Automatic discovery being off now shows a native Check Pull Requests button. The button, toolbar action, and post-connection refresh perform explicit manual discovery through fresh Git-context inspection without enabling background reads or prompting for login.

Verification: check, all 35 tests, build, and packaging passed. A disposable supplied-service fixture in VSCodium on gbfm showed zero discovery reads at startup, one read after activating the button, the expected fixture PR, and no additional read after ordinary Git-context refresh. The setting remained false. Inspected screenshots: `.amp/in/artifacts/manual-pr-button.png` and `manual-pr-result.png`. No real provider requests or sign-in ran. The fixture was removed and the updated VSIX installed into the existing isolated profile.

## 2026-10-10: Discoverable Git-hosting contract

The shared GitHub/Azure DevOps contract now lives in core/plugins/GitHostingProvider.ts, separate from generic lifecycle in Plugin.ts and execution policy in ProviderDiscovery.ts. Errors and schemas remain beside their owning contract. Both adapters and callers import the explicit @duff/core/git-hosting-provider export; no compatibility barrel or additional abstraction was added.

Reference: OpenCode v2 keeps generic plugin lifecycle in packages/plugin/src/effect/plugin.ts and domain contracts in adjacent files such as vcs.ts. Its provider.ts concerns AI models, so Duff uses the more specific GitHostingProvider name. This is a behavior-preserving file-ownership change, not a copy of its plugin machinery.

Verification: both typechecks, ESLint, all 35 existing tests, build, and VSIX packaging passed. Tests changed only their import paths. No provider network requests or native sign-in ran; the existing test window was left alone.

## 2026-10-10: Core-owned pull requests and review session

Replaced generic plugin lifecycle and editor-owned discovery with job-shaped GitHostingProvider, grouped PullRequests and one Effect-owned ReviewSession. Equivalent remotes share one repository group; reads emit progressively with four-way concurrency. Continuations remain private. Same-repository refresh retains PRs as Refreshing, failure marks them Stale, and repository replacement cancels jobs and clears previous rows. Pagination deduplicates by target repository and PR ID. Rate-limit delays use the Effect clock.

Core owns GitHub/Azure DevOps recognition, protocol normalization, HTTP service, authentication contract and adapter tests. Extension commands/views consume session state and group actions only. The composition root supplies native authentication and HTTP transport through the built-in Layer export. ESLint rejects VS Code in core and provider construction in editor commands/views; negative import probes confirmed both restrictions. Generic Plugin, ProviderDiscovery and PluginLayers are removed. Blueprint D007 supersedes the historical plugin chapters without deleting their design history.

Verification: both typechecks, ESLint, all 40 tests, build and VSIX packaging passed. Tests cover grouping, ambiguity, fast-before-slow progression, retired IDs, continuation cycles/retries, cancellation, refresh retention, stale failures, cooldowns, deduplication, scope disposal, and paging a Ready group while another is still discovering. Failed connection interrupts a slow sibling and leaves retained pages explicitly Stale with pagination disabled.

A disposable supplied-provider fixture exercised real core/session code and native commands/views in VSCodium on gbfm, without API requests. Inspected captures under `.amp/in/artifacts/`: `session-ready.png`, `session-progressive.png`, `session-paged.png`, `session-refreshing.png`, `session-stale.png`, `session-error-tooltip.png`, `session-switched.png`. The full error is available on hover when native row descriptions truncate. Repository replacement with discovery disabled removes every prior group/PR and restores Check Pull Requests.

The fixture was removed, obsolete test windows closed, and the updated VSIX installed. One normal VSCodium window remains on gbfm with automatic discovery disabled. Native comparison against origin/prod showed 23 changed files, matching Git, and opened the exports.ts immutable diff and then its real workspace file. Existing dirty gbfm files were left unchanged.

Limits: real provider requests, native sign-in and the account-change path remain unverified. No fetch, checkout, provider mutation, telemetry export, deployment or infrastructure changes ran. Bitbucket, opening PRs as local reviews, polling and persistence remain deferred. This is local delivery, not a Marketplace release or remote push. The unrelated untracked review-workspace-problem-ux.md draft remains untouched.

## 2026-10-10: Provider-owned transport composition

Moved built-in provider HTTP wiring from extension.ts into core/pull-requests/Providers.ts. GitHubHttp.ts and AzureDevOpsHttp.ts now make the implementation choice visible beside their shared GitHostingProvider contract. The extension supplies native authentication only for this capability; its independent telemetry HTTP client remains unchanged.

The shared contract already exposed authentication and normalized PR-page jobs without HTTP dependencies, so no generic request transport or extra registry service was added. Core can substitute a CLI-backed implementation through makePullRequestsLayer without changing ReviewSession or editor consumers. The current blueprint records that seam, authentication/cancellation constraints and the distinction between supported contract and unimplemented CLI adapters. This follows rat-stack's job-shaped boundaries while preserving Duff's approved feature-owned runtime core.

Verification: both typechecks, ESLint, all 41 tests, build and VSIX packaging passed. The added composition test supplies fake Fetch and native-authentication seams and exercises both built-ins through PullRequests without host HTTP wiring. It verifies distinct normalized GitHub/Azure results and rejection of a redirect with manual redirect handling. No real provider requests, sign-in, telemetry export or native UI changes ran for this transport-only slice. Earlier native session verification is recorded above, not claimed as a new packaged-host smoke test.

Delivery at recording: verified local edits, awaiting atomic commit and the owner-authorized push. The two preceding local commits are also awaiting that push. No release, deployment or infrastructure changes are included. The unrelated untracked review-workspace-problem-ux.md draft remains untouched.

## 2026-10-10: Ref ownership and type-aware tooling

PullRequests now owns discovery generation through an Effect Ref. Each discovery captures its incremented value. This aligns service state with Effect ownership; no race in the preceding synchronous increment was demonstrated. This was committed separately from the tooling migration.

Type-aware Oxlint replaces ESLint. Pinned @effect/tsgo patches TypeScript 7.0.2, Oxlint 1.87.0 and its tsgolint companion during Bun install. Oxfmt and the complete vendored anti-slop package follow the sibling foldkit-mde setup. Existing application boundary rules remain enforced through native import restrictions and a small local runtime/span rule. Blueprint policy exceptions distinguish accepted function-valued services, unstable APIs, test composition and narrow framework/Schema exceptions from enforcement gaps. Application files were formatted; required lint adjustments preserve optional-property omission and decode virtual-document JSON through Schema.

Verification: frozen Bun install confirmed patched hashes; formatting, all three package typechecks and type-aware lint passed. All 41 application tests and anti-slop rule tests passed. Build and VSIX packaging passed. Disposable negative probes rejected VS Code imports in core, provider imports in editor views, runtime execution outside the entrypoint, floating Promises, unsafe JSON assignments, and an aliased floating Effect. Probe files were removed. No new native host smoke test, real provider request, sign-in or telemetry export ran for this tooling slice.

Delivery at recording: Ref slice committed locally; tooling verified and ready for its own atomic commit and the owner-authorized push. No Marketplace release, deployment or infrastructure change is included. The unrelated untracked review-workspace-problem-ux.md remains untouched.

## 2026-10-15: CLI-only Azure authentication

Azure now obtains an Azure DevOps resource token from the existing Azure CLI session. The REST adapter, wire decoding, active-only discovery and continuation policy remain in place. GitHub keeps native editor authentication. There is no Azure authentication selector, Microsoft editor fallback, login command, CLI default change or fabricated account identity. Source labels remain available on failed groups; Connect explains and rechecks the CLI session.

The core adapter owns shell-free subprocess execution outside the workspace, captured activation environment, numeric expiry decoding, redacted credentials, finite safe errors, a 12-second timeout and caller interruption. POSIX process-group cleanup covers the CLI wrapper and descendants. Known missing-login diagnostics are matched privately; unknown CLI failures remain unavailable rather than guessed. CLI command-file logging and dynamic extension installation are disabled for the child. Azure CLI still owns its own cache refresh behavior.

Verification: `bun run check`, `bun run test`, `bun run build` and `bun run package` passed, including 49 application tests and the anti-slop rule tests. Real executable fixtures cover valid credentials through Azure REST normalization, missing CLI/login, malformed and expired output, header injection, safe errors, timeout and interruption with actual descendant termination. Existing adapter tests cover same-token pagination and changed-token InvalidContinuation before a page request. Standards self-review covered parsing, typed errors, redaction, Effect lifetimes, boundaries and real test seams.

The first commit hook exposed an existing Git fixture isolation defect: inherited hook repository variables redirected temporary Git commands into Duff metadata. Recovery restored the known starting feature ref and configuration without resetting source files; generated test commits remain reachable through private recovery refs. The primary main ref stayed unchanged. BranchReview fixtures now supply an isolated environment. Both production local Git adapters remove repository-redirection variables, retaining user configuration and identity overrides. BranchReview now receives its environment at activation. A real two-repository regression verifies target comparison and context inspection while source refs and status remain unchanged under inherited redirection variables. The normal hook must pass before delivery; it is not bypassed.

The self-contained VSIX was installed in the isolated VSCodium profile and launched from its installed directory as an Extension Development Host, not from workspace source. Installed and built bundle SHA-256 hashes matched. Read-only discovery on the owner-approved Azure repository returned 12 active PRs; abandoned PR 7152 was absent. The UI showed Azure CLI and Account identity not verified. An isolated PATH without az exercised the missing-CLI state, Recheck and Cancel. Sanitized, inspected screenshots and a real 16-second interaction clip are retained locally under `.amp/in/artifacts/azure-cli-*`. The host uses custom dialogs for capture; normal profile settings and working windows were not changed.

Packaged local review on gbfm showed 49 committed changed files against fix/youtube-embed-referrer, matching Git, and opened the exports.ts side-by-side diff. Repository branch/status/config fingerprints were unchanged for both owner repositories. One useful isolated host is retained with the real CLI environment.

Grafana returned HTTP 200 for fresh Duff traces and logs. Trace 193e0afa99e2c6d711810361e27631f4 contains AzureCliAuthentication.session, ProviderAuthentication.session, AzureDevOps.listOpenPullRequests and the discovery workflow, with 41 spans, zero span attributes and zero events after privacy projection. Eighteen recent Duff log records were found. In-memory trace/log audits found no bearer/token patterns; only safe audit projections were saved. Diagnostic forwards were stopped after use.

Limits: all 12 real PRs fit one page, so real paging and natural token rotation/expiry were not exercised. Deterministic tests cover those boundaries. Windows CLI executable handling and descendant cleanup, other tenants and native GitHub sign-in remain unqualified. Normal production mode still disables telemetry export; the installed-artifact Development Host uses the existing SOPS-scoped header. No credentials or raw provider/CLI outputs were saved as evidence.

Delivery at recording: verified feature-worktree changes prepared for the owner-authorized commit, push and PR. The primary checkout remains clean on main. No merge, deployment, Marketplace publication or provider write is included.

## 2026-10-15: Explicit viewed progress

Added reversible Mark as Viewed / Mark as Unviewed actions to changed-file rows and the active immutable diff toolbar/palette. Opening a diff does not mark it. Both native layouts show hollow/checked icons, accessible viewed labels and a viewed/total count. ReviewProgress in core owns snapshot identity, changed-path membership, mark/unmark transitions, saved-state shape and exact two-sided diff targeting. The extension decodes one workspace-state record and persists only the current root/base/head comparison. Selecting the same comparison after editor reload restores marks; choosing another comparison replaces them. Provider state, Git data, navigation and development-only telemetry policy are unchanged.

Verification: `bun run check`, `bun run test`, `bun run build` and `bun run package` passed, with 52 application tests plus the existing anti-slop suite. Three new public-contract tests cover persistence round trips, exact root/base/head isolation, stale mark rejection, empty added/deleted sides, rename paths and generated mark/unmark histories. Temporary mutations that omitted base-commit identity or ignored the original diff side each caused the relevant test to fail; both were restored and the targeted suite passed again.

The packaged VSIX was installed into the existing isolated VSCodium profile, then run from its installed directory as a Development Host with third-party extensions disabled. Built and installed bundle hashes matched. A read-only gbfm smoke comparison showed 49 files and explicit marking on exports.ts; branch/status/config and working-diff fingerprints remained unchanged. A disposable real-Git fixture exercised added, modified, deleted and renamed files, both diff focus sides, row and toolbar actions, command-palette marking, unchanged refresh, list/tree switching and editor reload followed by comparison selection. A new fixture commit reset marks to 0/4; the open old diff retained its original content and offered no mark command. An ordinary workspace editor likewise offered no palette/toolbar mark target. Stale tree-item rejection and other-repository/base isolation are covered through the core contract rather than native injected objects.

Inspected, privacy-checked captures are retained in the primary workspace under `.amp/in/artifacts/`: `viewed-list-unviewed.png`, `viewed-list-viewed.png`, `viewed-tree.png`, `viewed-deleted.png`, `viewed-stale-diff.png` and `viewed-mark-unmark.mp4`. The 19.4-second clip records real host frames and genuine pointer/click events across adjacent toolbar and row controls. A yellow cursor overlay follows those pointer events; no review content or state was fabricated. Captures contain only the disposable fixture, without identity, home paths or credentials.

Standards self-review found no remaining correctness or boundary findings in the changed paths. Existing lint policy gaps remain as documented in the architecture chapter. The normal pre-commit check/test/build gate is required for delivery and is not bypassed. No provider calls, sign-in, telemetry-export validation, deployment or owner-repository mutations were needed for this slice. Binary and large-repository review remain outside the qualification.

Delivery at recording: local feature worktree ready for the authorized commit, push and PR against main. Primary main is clean and synchronized to origin/main after merged PR #2. One isolated fixture host remains available for inspection; owner windows were not used. This is not a merge, release or deployment.

## 2026-10-15: Immutable local PR review for GitHub and Azure

Selecting a discovered PR now prepares a local immutable review instead of opening a browser. Both adapters reread one selected PR behind the shared provider boundary. PullRequests binds exact source/target SHAs to independently matched repository identities, including forks. Missing source access or exact revisions fails without substituting HEAD or a synthetic merge commit. BranchReview compares the unique common ancestor of those pinned commits to source; unrelated/shallow history and criss-cross ambiguity fail explicitly.

Local objects need no permission. Missing objects pause for an explicit native consent action, then Git acquires only required revisions into two bounded Duff-owned refs. Fetch disables tags, pruning, FETCH_HEAD, remote-tracking refmaps, submodules, hooks and automatic maintenance; safe configured HTTPS/SSH remotes use existing Git credentials, never API tokens. Raw-SHA fetch can fall back to a named branch only when its resulting SHA matches the pinned revision. No source URL is invented for an unmatched fork. Git subprocesses have output/time bounds and owned POSIX process-group cancellation. The existing repository-redirection environment isolation remains in place.

PullRequestReview owns preparation fibers, the consent pause and retained accepted snapshot. Superseded work is interrupted; repository replacement clears it. Failure/cancel retain the review. Native commands expose explicit PR refresh and exit; immutable diffs and current-snapshot viewed marks are reused. A new comparison resets marks, and old tabs cannot mark it. Local comparison completions are guarded against newer preparation. Marking does not overwrite preparation/failure messages. Opening a workspace file warns about current-checkout differences. Browser opening remains a secondary row action. Telemetry export policy is unchanged.

Verification: `bun run check`, `bun run test`, `bun run build` and `bun run package` passed, with 59 application tests plus the rule suite. Public-contract tests cover both providers' fresh details and fork identity, absent Azure revisions, pinned consent, supersession/cancellation and retained accepted state. Real temporary Git repositories cover local commits independent of HEAD, asymmetric divergence, dirty index/worktree invariants, consent gating, bounded fetch mutations, moved fallback branches, shallow/unrelated history, multiple merge bases and actual transport-descendant termination. Standards self-review traced parsing, typed failures, async ownership, package boundaries and privacy through the changed workflow.

The packaged artifact was installed and its bundle hash matched the build. A new disposable VSCodium profile and extensions directory under primary `.amp/in/pr-native/`, on CDP 9444, replaced use of the existing shared profile after that profile changed repositories unexpectedly. The shared window was left untouched from then on. Installed-artifact gbfm smoke testing showed 60 committed changed files, matching Git, and opened a populated immutable CHANGELOG diff. Only Git reads and diff commands were issued against gbfm. Its broad before/after fingerprint changed during the session, so whole-session content stability cannot be certified; nothing was restored or overwritten. Disposable real-Git tests independently verify mutation invariants.

Sanitized native captures use a disposable supplied-provider harness with the actual GitHub/Azure adapters, preparation service, commands/views and real Git. This is not live-provider proof. It exercised Preparing, explicit fetch consent and acquisition, GitHub and Azure ready states, list/tree, mark/unmark, unchanged refresh, failed refresh retaining files/diff, cancellation retaining marks, explicit new-revision refresh resetting marks while the old diff kept its content and lost its mark target, and Exit PR Review clearing the PR view. The fixture checkout remained on main; no FETCH_HEAD was written. A real moving-pointer clip crosses adjacent workspace/mark controls, marks/unmarks, toggles layout, refreshes through Preparing and selects the Azure PR. Screenshots and the clip were inspected for rendered state and privacy. Final primary artifacts are named `pr-ready-list.png`, `pr-ready-tree.png`, `pr-viewed.png`, `pr-preparing.png`, `pr-consent.png`, `pr-azure-ready.png`, `pr-failure-retained.png`, `pr-refresh-stale-diff.png` and `pr-interaction.mp4` under `.amp/in/artifacts/`.

A live installed-artifact Azure read returned two active PRs and selected-detail resolution reached missing-object consent in a disposable clone. That acquisition did not complete before the shared-host ownership conflict, so it is not evidence of a completed live Azure local review. GitHub native sign-in, live fork acquisition, Windows descendant cleanup, binary rendering and large-repository qualification remain unverified. Deterministic adapter and real-Git tests cover the shared workflow, not those live environments.

Delivery at recording: one coherent feature branch based on merged PR #3, verified locally and prepared for the authorized normal-hook commit, push and PR. Primary main remains synchronized to origin/main. No merge, deployment, provider mutation, credential/default change or Marketplace release is included.

## 2026-10-15: PR snapshot labeling follow-up

Review of PR #4 identified inconsistent branch direction in the native PR header and indistinguishable old/new diff titles. PR headers now use source → target, matching the summary. Local comparison headers retain base → head. Diff titles use eight-character immutable base/head commit IDs rather than movable branch names. Preparing and missing-object messages mention a retained review only when one is actually displayed. Preparation, acquisition and snapshot contracts are unchanged; no polling or stale-tab machinery was added.

Full check, 59 application tests plus rule tests, build and package passed. The final VSIX was reinstalled into a separately named disposable extensions directory, and its bundle hash matched the build. Replacement native fixture captures show consistent GitHub/Azure context, empty Preparing without the retained-review claim, Preparing with accepted files/diff, consent, viewed tree progress and distinct old/new snapshot tabs. Explicit refresh reset marks; selecting the old SHA tab retained value 3 while the new SHA tab showed value 4, and the old editor offered no mark action. These are supplied-provider/real-Git fixtures, not completed live-provider qualification.

The original pointer clip proves layout and mark/unmark interactions, not an end-to-end PR-selection flow. Its PR evidence is replaced by a 33.7-second actual-pointer retry recording: a refused moved fixture branch is followed by fresh PR selection, Preparing, missing-object consent, Fetch Revisions and populated files. The initial refusal is a fixture-revision mismatch, not a successful preparation. The final fixture host uses `final-profile`, `final-extensions` and CDP 9446 under primary `.amp/in/pr-native/`. Reload unexpectedly changed the earlier isolated host's repository; input there stopped and a fresh directly launched host was used without reload. No owner window was closed or owner-repository writes issued.

Final primary captures use the `pr-final-` filename prefix under `.amp/in/artifacts/`; `pr-review-verification.md` lists exact paths, remaining limits and delivery state. Delivery at recording: bounded follow-up prepared for a normal-hook additive commit and push to the existing PR #4, without rewriting its first commit. Main, production telemetry policy, provider state and deployment state remain unchanged.

## 2026-10-15: Persistent PR review sessions

Addressed both remaining PR #4 review findings before merging it: reject shallow repositories before merge-base can produce a plausible but wrong ancestor, and distinguish selected-directory refresh from canonical-root replacement. Real-Git and session regressions passed with the full gate. Both review threads were answered and resolved; PR #4 merged into main. Persistent-session work then began on a new branch from that merged main.

Under D011, multiple local PR sessions now survive switching and editor restart. Selecting an existing session resumes its accepted snapshot without provider resolution; explicit Refresh prepares a replacement and transfers viewed marks only for unchanged full file comparisons. The native Resume/Forget pickers are independent of live PR discovery. Startup in the same single-folder workspace restores the active review and last diff. Exit durably clears active selection; Forget confirms deletion. Local branch comparison retains its separate prior behavior and does not require writable PR-session storage when no PR is accepted.

The extension stores parsed metadata in workspace-scoped `reviews.json`, with an exclusive lease, dead-PID recovery and atomic durable replacement. Core serializes progress and acceptance. A journal protects ordering between metadata and per-session Git retention refs; Update/Forget release obsolete owned prefixes after durable metadata change. Cleanup failures retain retryable pins, never discard progress or run Git garbage collection. No silent expiry, copied file contents, credentials, provider writes or new telemetry payloads were added. Clearing editor storage manually may orphan pins; Forget is the supported cleanup operation.

Verification: `bun run check`, `bun run test`, `bun run build` and `bun run package` passed, including 77 application tests and the policy-rule suite. Real-Git tests cover two-session restart, concurrent progress, source/base/mode changes, stale snapshots, exact namespace isolation, failed publication and cleanup recovery. Storage tests exercise corrupt-record preservation, competing writers, atomic replacement and a real subprocess killed before lease recovery. Preparation tests cover durable-before-publish ordering and cancellation during commitment.

The final self-contained VSIX was installed in an isolated Linux VSCodium profile under `/tmp/duff-native`, with no third-party user extensions. Its installed bundle SHA-256 matched the build. A disposable real-Git repository and synthetic Azure/GitHub labels were seeded through the actual session/storage services. Native checks exercised automatic exact snapshot/diff restore, mark/unmark followed by full host restart, independent viewed counts while switching sessions, and Exit followed by restart remaining inactive with both saved records retained. Native Forget removed GitHub progress and reduced owned retention refs from six to three while preserving the Azure session. A native OS confirmation required desktop input because Electron CDP cannot see that dialog; the dialog was inspected before confirming. The fixture was reseeded afterward for a useful inspection state. No owner windows or working repositories were used.

Inspected captures are retained under `.amp/in/artifacts/`: `sessions-restored.png`, `sessions-picker.png`, `sessions-inactive.png`, `sessions-forget.png` and `sessions-switch.mp4`. The 9.8-second pointer clip crosses adjacent session options and toolbar controls and switches between separate progress states. Sanitized public copies are included as PR evidence. Screenshots establish appearance; executed restart, catalog and ref checks establish behavior.

Limits: these are offline real-Git fixtures, not live-provider or macOS persistence qualification. Multi-root automatic repository selection, repository/workspace migration, multi-window concurrent editing, binary rendering, natural provider token expiry and large-repository performance remain unqualified or outside scope. Production telemetry export remains disabled. Delivery at recording: verified feature branch prepared for the owner-authorized normal-hook commit, push and new PR; not merged, released or deployed.

## 2026-10-16: Effected Git replacement candidate

The owner requested a working PR showing how effected could replace Duff's Git plumbing, accepting upstream telemetry attributes. Both hand-written Git process runners are replaced: repository-root/current-branch/shallow probes use `@effected/git@0.22.0`; unsupported or policy-specific operations use the README's recommended `@effected/commands@0.13.0` collector. One internal policy layer supplies Effect's Node spawner, the activation environment and SSH configuration provider, repository-redirection isolation, noninteractive pins and process-group cleanup. Duff still owns config provenance, Schema validation, immutable snapshots, unique merge bases, failure translation and restricted consent-gated fetches. Azure CLI subprocess handling is unchanged.

The collector's standard budget is 16 MiB per stream, not the previous review runner's combined 16 MiB. Custom commands retain a 60-second timeout; the small upstream probes use Git's own 30-second timeout and unbounded collector. These are explicit candidate tradeoffs, not claims of identical runner behavior. Upstream Git attributes are accepted for this adoption; user-facing diagnostics remain safe and production mode still has no exporter. The pre-1.0 packages are exact-pinned. Effect, platform-node and vitest move together to 4.0.5 to satisfy the Node backend's peer requirement.

The manifest now requires VS Code/VSCodium 1.123+. The [VS Code 1.123 runtime pin](https://github.com/microsoft/vscode/blob/1.123.0/.npmrc) is Electron 42.3.0, whose [release metadata](https://releases.electronjs.org/release/v42.3.0) specifies Node 24.15, above the dependencies' Node 24.11 floor. Older editors are deliberately no longer advertised as supported. The native smoke host was VSCodium 1.140.06880 with Electron 43.7.3 / Node 24.21.0; minimum-version runtime execution and Windows remain unqualified.

Verification: `bun install --frozen-lockfile`, `bun run check`, `bun run test`, `bun run build` and `bun run package` passed. All 61 application tests and the rule suite passed. Existing real-Git tests continue to cover provenance/stdin, exact revisions, fork acquisition, moved branches, shallow/unrelated/ambiguous history and transport-descendant cancellation. A public snapshot-read test checks UTF-8 content at exactly 16 MiB and safe rejection one byte above it.

The self-contained VSIX was installed into a clean disposable VSCodium profile and extension directory. Its installed bundle hash matched the build. Against a fresh clone at `~/source/oss/gbfm`, the installed extension listed 1,574 committed changes from origin/dev's merge-base to prod, matching `git diff --name-only origin/dev...HEAD`, and opened a populated two-sided immutable `.gitignore` diff. Git context inspection also completed through the replacement backend. The clone stayed on prod with a clean worktree; no checkout, fetch, configuration write or file edit was issued against it during verification. The inspected capture is `.amp/in/artifacts/effected-git-installed-smoke.png` in this thread. This is installed-artifact/local Git evidence, not live-provider or minimum-editor qualification. Prepared for PR review, not merged or released.

## 2026-10-23: Effected replacement review and snapshot correction

Fresh review of PR #6 found a snapshot-fidelity regression in the upstream command collector: `Stream.decodeText` removes a leading UTF-8 BOM and does not flush an incomplete final sequence. A real-Git `BranchReview.read` regression test over bytes `EF BB BF 61 C3` returned `a` instead of the previous decoder's `\uFEFFa\uFFFD`. A version-pinned Bun patch to `@effected/commands@0.13.0` preserves the BOM and flushes the decoder while retaining bounded streaming capture. The test failed before the patch and passed after it. Remove the patch only when an upstream release passes this public-contract regression.

`bun install --frozen-lockfile`, check, all 62 application tests plus rule tests, build and package passed. The Git review, Git context and telemetry suites also passed under Node 24.15.0 (17 tests), the runtime identified by the minimum editor's official Electron pin. The transport-descendant cancellation test passed in three additional independent runs. Production activation still supplies no exporter; development serialization strips span attributes, events and raw exception text. No further confirmed defect was found in these reviewed contracts. Windows cleanup and execution inside the full minimum-version editor remain unqualified.

The rebuilt VSIX was reinstalled into the same isolated VSCodium host; its installed bundle hash matched the build. Branch comparison again listed 1,574 changes, matching Git, and opened a populated immutable `.gitignore` diff. The inspected capture is `.amp/in/artifacts/effected-git-reviewed-smoke.png` in this thread. The gbfm clone remained clean on prod. The finding was posted to PR #6; this follow-up is prepared for an additive commit and push, with merge left to the coordinating review thread.

## 2026-10-24: Past pull requests and a quieter sidebar

The normal sidebar now shows changed files and pull requests without routine identity, authentication, host and remote rows. Git Diagnostics is hidden until explicitly opened with its command. Errors and connection actions remain available. D012 adds an Open/Merged/Closed filter to the native PR list and search, with Open as the default and Closed excluding merged PRs. Refresh, pagination and authentication retain the selection; changing it cancels old discovery and retires stale continuation IDs.

GitHub and Azure adapters normalize historical state and bind pagination to that state. GitHub separates merged and unmerged closed results while preserving continuation through empty filtered pages. Live testing also exposed GitHub's numeric repository paths in pagination links; validation now accepts only the repository ID decoded from that response and still validates the API host and query. Opening a historical PR uses the existing exact-revision immutable review and saved-session flow. It does not check out a branch or create a worktree.

Verification: `bun run check`, `bun run test` (98 application tests plus the policy-rule suite), build and package passed. Provider tests cover historical revisions, state filtering and cursor isolation. Session tests cover cancellation, refresh and stale paging after filter changes. The numeric GitHub pagination regression failed before its fix and passed afterward.

The self-contained VSIX was installed in an isolated VSCodium profile with no third-party extensions; its installed bundle hash matched the build. Against `~/source/oss/gbfm`, native checks exercised Open, Merged and Closed lists, the filter picker, search pagination and opening merged PR #390. Its eight changed paths matched the independent Git comparison, and `artwork.ts` opened a populated immutable two-sided diff. The clone remained clean on prod at the same HEAD, and its local Git configuration digest was unchanged. Normal Duff retention refs were allowed; no checkout or worktree was created. Final inspected captures are `past-pr-open.png`, `past-pr-filter.png`, `past-pr-merged.png`, `past-pr-closed.png` and `past-pr-browse-final.webm` under `.amp/in/artifacts/` in this thread.

Limits: historical Azure behavior is covered by adapter tests, not live Azure qualification. The native smoke host is Linux VSCodium, not minimum-editor or macOS qualification. Production telemetry remains disabled. Delivery at recording: verified local feature branch prepared for the owner-authorized commit, push and PR; not merged, released or deployed.

## 2026-10-25: Repository command center and isolated review windows

D013 delivers a repository-first editor dashboard, bulk remote/local onboarding, local-only watchlist entries and lazy collection suggestions from Git remotes. Core owns provider-neutral catalog, directory and managed-workspace contracts; the same GitHub/Azure adapters serve dashboard and existing discovery. Extension-owned SQLite adapters share watchlist and managed-review progress across editor profiles on the same OS user/host. This is not cloud synchronization. Short transactions merge watchlist updates; optimistic revisions reject stale progress saves instead of losing another window's work.

Open review resolves exact source/target revisions, automatically acquires missing objects into an independent managed repository and opens its complete detached source checkout in a new editor window. Original repositories stay unchanged. Reopening unchanged revisions preserves edits/untracked files; changed revisions use another directory. Atomic staging and cross-process SQLite locks cover cancellation and competing preparation. Hooks, filters and templates are isolated while trusted system/global credential settings remain available. Duff does not install dependencies, run setup scripts or initialize submodules. Editor tooling is available against real source but requires its normal SDKs, dependencies and extensions.

Verification: `bun run check`, `bun run test` (134 application tests across 21 files plus the policy-rule suite), build and self-contained VSIX packaging passed. New real-Git tests cover fork/target acquisition, complete detached files, hostile hooks/filters/templates, credential-helper availability, dirty reopen, changed revisions, cancellation, concurrent preparation and process-death lock release. Real SQLite tests cover concurrent stores, merged watchlist additions, stale-writer refusal, corrupt/newer format preservation, private files and per-checkout progress. Prepared-review restore and generated dashboard-script parsing have regression coverage. UI verification caught and fixed a broken generated script, hidden bulk footer, stale browse/scan results and picker search leaking into PR search.

The packaged VSIX was installed into the existing isolated Linux VSCodium host; the installed bundle hash matched the build. Native checks browsed the planetaryescape GitHub collection, bulk-added remote repositories, discovered local `~/source/oss/gbfm`, and retained local/remote selections across sources. The dashboard read live Open/Merged PR lists and rendered at 1440, 900 and 550 CSS pixels. Merged Duff PR #19 opened in a separate managed window at its API source SHA; 22 changed paths matched the independent merge-base comparison, and all 168 tracked paths existed. Its two-sided TypeScript diff and real workspace file opened; viewed progress survived a window reload. The original gbfm clone stayed clean on prod at the same HEAD with the same Git-configuration digest.

Inspected screenshots in this thread: `dashboard-open-final.png`, `dashboard-local-picker.png`, `dashboard-mixed-picker.png`, `dashboard-narrow.png`, `dashboard-compact.png` and `review-pinned-diff.png` under `.amp/in/artifacts/`. Pointer recordings were inspected but discarded because the recorder's overlay obscured the webview; screenshots and executed interactions are the retained evidence.

Limits: no live Azure, private HTTPS network, macOS/Windows editor or full minimum-editor qualification. Credential helpers were exercised through Git's real credential machinery in isolated fixtures, not a private remote. Sharing was exercised between windows and independent storage clients, not two editor products on the owner's machine. Managed checkouts are independent repositories with no object cache or automatic cleanup; author/CI-enriched cross-repository triage is not included. Delivery at recording: verified local feature branch prepared for commit, push and a new PR, not merged or released.

## 2026-10-25: Recover moved GitHub watchlist entries

The owner requested automatic recovery after `guidefari/gbfm` moved to `planetaryescape/gbfm`. GitHub dashboard redirects now trigger a metadata lookup, a validated same-host numeric repository redirect, and a first-page retry under the current identity. The catalog replaces the old entry atomically and merges local paths with an existing destination entry. The HTTP call site enforces manual redirects even when runtime fetch defaults request automatic following.

Verification: checks and build passed. Five focused provider, directory, and SQLite suites passed 25 tests; the final changed error-message and relocation suites passed 14 tests. A live core request starting with the old URL returned the current identity and two PRs. In the isolated macOS VSCodium host, adding the old URL automatically returned to the current repository, loaded both PRs and details, and left one canonical SQLite entry with the original local path. Screenshot: `duff-auto-move.png` in the session temporary directory.

Full-suite verification remains blocked: 15 tests in four unchanged real-Git suites timed out at their existing five-second limit. No timeout or hook bypass was added. Local development traces arrive in Tempo; Loki ingestion remains blocked by its reported 99.39% disk usage. Installed-extension telemetry remains disabled.

## 2026-10-25: Persistent dashboard ordering and session restoration

Commits `107d8d6` and `065dac3` add schema-validated dashboard preference commands, transactional host-local SQLite persistence, repository drag-and-drop and Alt+ArrowUp/Down ordering. Preferences retain repository order, focused repository and PR, state filter, search text and column widths. The webview serializer restores an open dashboard after editor reload. Existing watchlist schema version remains readable by older installations; preferences use an additional optional table.

Verification: `bun run check`, `bun run test` (174 application tests across 27 suites plus policy-rule tests), build and package passed. This full run resolves the previously recorded real-Git timeout verification blocker without changing timeout limits. Focused dashboard/storage suites passed 26 tests. Native macOS VSCodium checks exercised genuine Chromium drag-and-drop, repeated keyboard moves with focus retained, and editor reload restoring the dashboard tab, repository, selected PR and search text. Repository order was returned to its original order after testing. Storage tests cover reopening, legacy watchlists, independent writers and removal; layout tests cover durable resize messages.

The updated VSIX was installed into VS Code and its installed bundle SHA-256 matched the build. The owner's VS Code window still needs reloading to activate it. Native evidence is retained in the session temporary directory as `duff-ordering-dragged.png` and `duff-query-restored.png`. Full process exit/relaunch and simultaneous cross-editor UI edits were not separately qualified. Production telemetry remains disabled.

## 2026-10-25: Lazy PR statistics and focus refresh

D015 adds selected-only statistics, independent metadata rendering, bounded in-memory caches, and freshness checks on dashboard activation, active-window focus and repository selection/reselection. Cached navigation restores filters, query, selected PR and loaded pages. Successful list revalidation replaces stale rows and cursors; late page and selection responses cannot replace newer state. Refresh failures retain stale content with Retry, without waiting for an error notification to close.

Core owns the provider-neutral metadata/statistics seam and DashboardData cache. Identity keys exclude mutable presentation fields; invalidation affects only the relevant repository. Each of at most 20 repositories retains up to 20 metadata entries and 100 statistics entries, with three navigation filters bounded to five pages/250 rows each. This repository-scoped bound replaces the plan's proposed single 100-comparison cache and avoids unrelated invalidation. Completed statistics are reusable by exact revisions; unavailable results remain retryable. Automatic reads share the 60-second policy and honor Retry-After; explicit refresh bypasses local freshness.

Live Azure qualification confirmed the read-only `fileDiffs` POST route, `7.1-preview.1`, ten-file batches, lowercase block types and add/delete path conventions. A trailing empty segment made raw Azure block counts overstate an added file by one. The final adapter uses bounded, in-memory pinned-content reads for ambiguous add/delete/EOF cases, with path/commit/blob-hash validation and `diff@9.0.0` for EOF edits. Content is not persisted or cached. Limits include 20 content reads, 512 KiB JSON per read, 256 KiB decoded per side, 2 MiB decoded per comparison, and line/diff-work bounds. Binary, unsupported encodings, fork and over-budget comparisons remain explicitly unavailable.

The live thirteen-file PR returned **158 additions and 176 deletions**, independently checked against pinned file contents with stable revisions. Runtime fallback needed one additional content read; a repeated cached comparison needed no additional content reads or diff POSTs. Live deletion/EOF qualification is narrower than fixture coverage. [Sanitized endpoint evidence](../goals/azure-pr-statistics/endpoint-evidence.md) records the exact limits.

Verification: `bun run check`, `bun run test` (270 application tests across 36 files plus policy-rule tests), and `bun run build` passed after integration. Tests cover transport status/redirect/size/timeout/cancellation behavior, Azure schemas and count semantics, controlled-clock cache freshness, concurrent request joining, scoped invalidation, navigation and selection races, and GitHub regressions.

An isolated VSCodium host with a private in-memory catalog exercised loading, cached A/B/A navigation, retained pages/cursors, query/filter/PR restoration, removed/empty refreshes, rejected late pages, selection cancellation, revision-change clearing, binary placeholders and stale state while an error toast stays open. Screenshots and preserved fixture bundles are listed in the [native evidence](../goals/azure-pr-statistics/native-verification.md). The `gbfm` fingerprint stayed unchanged. Independent OS-window focus remains unqualified in native automation; callback behavior has supplied-seam tests. The final live Azure adapter and native fixture were verified separately, not as one installed-artifact end-to-end flow.

Delivery state: local changes only. No commit, owner-profile installation or release. The isolated synthetic test host remains available for inspection.

## 2026-10-28: Azure pinned statistics and managed Git transport recovery

The reported Azure failure had two independent causes. Statistics rejected a pinned target that had advanced beyond the latest iteration; managed review acquisition constructed HTTPS destinations even where the owner's existing Git access worked over SSH. Linking a local repository did not change managed acquisition. API authentication remains separate from Git authentication.

[AzureStatistics](../packages/core/src/pull-requests/azure-devops/AzureStatistics.ts) now uses the exact pinned target/source diff and its returned common commit when the iteration target differs. It validates identities across pages and excludes folders from file totals while including them in pagination offsets. Live Azure probes confirmed nonterminal pages omit `allChangesIncluded`, whereas terminal pages explicitly return true; the decoder accepts omission as nonterminal. Source changes, inconsistent comparison identities, stalled pages and existing work limits remain explicit failures, never complete cached totals.

[ReviewWorkspaces](../packages/core/src/dashboard/ReviewWorkspaces.ts) injects an Azure-only destination policy into the generic Git review adapter. Only after both HTTPS SHA and branch acquisition fail does a managed workspace retry the same validated Azure repository over SSH. The pinned-commit check still rejects a moved branch, and acquisition failures retain the existing safe Git error. No owner configuration, stored remote, snapshot schema or API credential forwarding changes. Ordinary local review retains its existing transport policy.

Verification at recording: `bun run check`, all 333 application tests across 50 suites plus policy-rule tests, build and self-contained VSIX packaging passed. The omitted-pagination-flag regression failed before its decoder correction and passed after. Real-Git acquisition tests cover HTTPS denial followed by SSH success, canonical identity preservation, malformed/non-Azure rejection and moved-branch refusal. Independent review found no confirmed blockers. Live Azure probes qualified exact endpoint identities, tree entries and terminal/nonterminal pagination; combined installed-artifact macOS acquisition/statistics verification is still in progress. Windows transport remains unqualified.

Delivery at recording: PR #25 is open as a draft; statistics changes are pushed and the combined fix is locally verified, pending its follow-up push, final Mac evidence and merge. No release or deployment was triggered. Private provider screenshots are not published as PR evidence. Later delivery evidence will be appended rather than rewriting this entry.

### 2026-10-28: Combined live Mac qualification

The combined fix is pushed to PR #25 and its GitHub Check passed. A no-mock run on the owner's Mac exercised `RepositoryDirectory.resolve`, selected statistics and managed `ReviewWorkspaces.prepare/load` against the affected Azure PR. Its source had advanced again; the resulting detached HEAD matched the newly pinned source, and the merge base matched the statistics identity. Statistics reported 35 files, agreeing with the managed review and independent immutable Git numstat. Saved-workspace load succeeded. The evidence is retained privately in this thread as `azure-fix-live-result.json`.

Line totals for that live comparison remain explicitly unavailable with `work-limit-exceeded`; independent Git measured +4,198/−21, not a returned API total. This preserves the existing content-work budget rather than presenting partial totals as complete. The exact-diff pagination probes and regression tests qualify the target-advancement correction independently of that budget.

Native installed-artifact interaction remains unverified: the isolated macOS VSCodium host exposed no CDP renderer and display capture was unavailable. Other editor windows were preserved. This is live core/macOS qualification, not a claimed native dashboard click-through. PR review found no confirmed blockers; merge and post-merge artifact verification are the remaining delivery steps at recording. No release or deployment was manually triggered.

## 2026-11-15: Editable terminal review first flow

Scope: an optional OpenTUI/React client with real, normally configured Neovim; committed branch file discovery through existing core exports; editable workspace buffers against the pinned merge base; virtual removed lines, hunk movement, viewed progress and restart recovery. Existing core and VS Code runtime source are unchanged. [D017](blueprint/02-decision-log.md#d017-editable-neovim-terminal-client) records the owner's direction; [terminal.md](terminal.md) records behavior and limits.

Real-PTY verification on Linux used Bun 1.3.13 and Neovim 0.12.4, temporary Git repositories and an isolated config with a custom mapping. The full CLI passed click-to-focus and F6 switching, real editing/saving, progress restoration across process restart, invalidation after save, resizing, cancelling an unsaved-buffer quit prompt and clean exit. Service checks passed virtual-line rendering without file mutation, undo, repeated read-only deleted-buffer opening, binary/symlink refusal, nested repository roots, concurrent-writer refusal and corrupt-progress preservation. Reversing save invalidation made its regression fail; restoring it passed.

Integration uncovered two OpenTUI seams: parser key codes need normalization before embedded-terminal encoding, and `createRoot().render()` must be called once, with subsequent state delivered through a subscribed store. Repeated root rendering retained stale keyboard handlers. Resize explicitly synchronizes Neovim dimensions and requests redraw. These fixes are exercised by the real CLI test, not module mocks.

Verification: `bun run check`; 333 existing application tests plus four terminal integration tests and policy-rule tests; `bun run build`; and `bun run package` passed. A separate run drove the same CLI flow against `packages/terminal/dist/main.js`. A local text screen capture is retained at `~/.cache/duff-terminal-review.txt`; no screenshot or private artifact was uploaded. Nested PTY tests emit native cursor/resize warnings without failing.

Limits: no macOS execution, owner-plugin/LSP-stack qualification, Windows, clipboard-provider check or large-diff stress result is claimed. Extension packaging still contains only its existing files; this work did not install the VSIX into an owner editor or change extension packaging rules. Owner repositories and Git configuration remained unchanged.

Delivery at recording: local implementation on `feat/terminal-neovim-review`, pending commit and PR publication. No release or deployment was triggered.

## 2026-12-27: Single-repository live terminal review

Scope: S13 adds opt-in `--live` for following local agent work without moving a home-directory OpenCode conversation. `WorkspaceReview` in core captures HEAD and reads net working-tree changes plus untracked paths through the existing isolated Git process layer. The terminal supplies process-local viewed marks, one-second serialized polling, safe clean-buffer reload, cursor/viewport restoration, and unsaved-buffer conflict notices. Existing branch-review persistence, immutable extension contracts, provider behavior and telemetry routing remain unchanged.

The first implementation slice deliberately keeps one repository per Duff process. The baseline is the committed HEAD at launch, not a copied dirty-workspace snapshot or a claim of chat-specific ownership. Existing dirty edits are included. Agent commits do not move the baseline. There are no new Git refs, review database writes, dependencies, daemon, MCP surface, OpenCode source changes, Rex integration or dotfiles edits.

Verification: `bun run check`, `bun run test` and `bun run build` passed on Linux, including 335 core/extension tests, 16 terminal tests and the policy-rule tests. Real temporary Git tests cover direct-on-main edits, staged and unstaged changes, untracked/ignored/unusual paths, rename/deletion handling, fixed baselines after commits, unresolved index conflict refusal, and unchanged index/status/HEAD after inspection. Real-Neovim and full-CLI tests cover automatic discovery/removal, clean external reload without cursor/viewport jumps, viewed invalidation, unsaved-edit preservation, explicit reload resolution, returning to a previously opened buffer through Neovim, tracked/untracked removals, and clean shutdown.

The initial full-CLI test exposed a shutdown race: polling could await an editor RPC after Neovim exited. The entrypoint now races the owned action loop against the editor's exit notification and cancels polling during teardown. The regression failed before that correction and passes afterward. Manual review also corrected polling to follow the actual active reviewed buffer and to avoid reopening the first file after the reader navigates elsewhere.

Automated Traits review was attempted but blocked because its MCP server is anchored to the non-Git home directory. No automated trait review or preference save is claimed. Applicable installed traits and changed paths were reviewed manually; the OpenCode session was not moved.

Limits: polling is not an atomic Git/filesystem snapshot. Live marks and the attachment baseline do not survive restart. Large-repository responsiveness, live-mode macOS execution, the owner's full Neovim plugin/LSP stack, and native compiled/installed-artifact behavior for this slice remain unqualified. Repo switching, compact companion navigation, conversation registration and Rex placement remain future slices.

Delivery at recording: verified local changes prepared for a normal-hook atomic commit and direct push to origin's verified default branch, `main`. No owner binary installation, release, provider mutation or infrastructure deployment was performed. The pre-existing untracked `.agents/traits/` directory is preserved outside the feature commit.

## 2026-12-27: Multi-repository home-chat companion

Scope: S14 extends the live foundation with one shared Neovim, repository selection, independent reading/sidebar state, background activity badges, compact overlays and the reusable core conversation registry. Atomic first-writer registration preserves each repository's original HEAD across concurrent registration, commits and process restarts. The owner's separate dotfiles plugin registers write targets from home; its `/code` command invokes an existing-SDK Rex adapter that reuses a companion and preserves Neovim while hiding or zooming it. No OpenCode or Rex source, provider grant, extension contract or infrastructure changed.

Verification on Linux: `bun run check`, `bun run test`, `bun run build` and `bun run compile:terminal` passed. The suite includes 336 core/extension tests, 18 terminal tests and policy-rule tests. The compiled executable separately passed both complete companion flows. Real Git and Neovim cover external session registration from non-Git home, concurrent immutable registration, compact layout, activity without focus changes, cursor/viewport restoration, unsaved-buffer preservation after external disk edits, empty repositories and normal shutdown.

The new unsaved cross-repository regression failed before the fix: Neovim could wait on its native external-file prompt behind the repository picker. Live buffers now delegate that event to the safe synchronizer, and the picker closes before async selection. The same regression passes in source and compiled runs. The existing narrow-terminal test now expects the full-width editor because narrow layouts intentionally use an overlay.

The Traits launcher was fixed in the separate dotfiles change and refreshed on its existing stdio connection. Real assessments ran from home against explicit and inferred repository roots, without moving this conversation. Automated findings were inspected against complete files; inapplicable telemetry, non-Effect adapter and composition-root suggestions were not blindly applied. This was a scoped review, not a repository-wide compliance claim or trait save. Dotfiles router typechecks and all four real-process integration tests passed, including cross-repository rejection. The installed OpenCode plugin advertises both server and TUI parts, and its `/code status` server command succeeds. A real isolated Rex fixture passed split, reuse, focus, full/hide/restore and cleaned itself up.

Limits: no live-mode macOS, full owner plugin/LSP-stack or large-repository stress qualification is claimed. Activity is metadata-based and repository-wide, not an attribution of edits to a conversation. Registry metadata has explicit lifetime with no automatic session-deletion cleanup. A crashed local Rex launch can leave a lock or uncertain pane creation and requires inspection before retry. Duff has CLI/core companion capabilities, not a new MCP server. The launcher intentionally uses the checked-out source so the owner's command does not depend on a stale installed binary; the compiled artifact was independently verified.

Delivery at recording: scoped changes prepared for atomic commits, with Duff destined for origin's verified `main`. Dotfiles has three unrelated local commits, so those changes are committed locally only, not pushed. Existing unrelated work and Duff's pre-existing untracked `.agents/traits/` are preserved.
