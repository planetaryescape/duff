# Terminal review

Status: implemented, separate from the VS Code client. Not a published binary.

## First flow

From the repository root:

```sh
bun install
bun run tui --repo /path/to/repository --base main
```

Duff reuses core's local branch comparison, including its merge-base and immutable-revision validation. It lists committed changes between that merge base and HEAD. It does not fetch or switch branches.

Select a file to open its real workspace buffer in Neovim at its first diff. Reopening returns to that first diff rather than the previous cursor position. Additions have diff highlighting; removed lines are non-editable virtual lines, never inserted into file contents. Decorations recompute after edits. Deleted files open as read-only snapshot buffers. Additions and renames use their current paths and the appropriate base snapshot.

The editor shows live workspace contents against the pinned base, not an immutable HEAD diff. Uncommitted and unsaved edits are deliberately visible. Refresh rereads the committed comparison, clears previous decorations, and opens the selected path if still available. Uncommitted-only paths are not added to the list in this slice.

Opening a file does not mark it viewed. Marking records a content fingerprint. A save with different contents, reopening a changed buffer, or resuming with different disk contents invalidates the mark. Changing the comparison's immutable revisions clears all terminal marks. Fingerprints conservatively invalidate files whose disk encoding differs from Neovim's normalized buffer text.

## Live workspace mode

```sh
bun run tui --live --repo /path/to/repository
```

This opt-in mode works directly on the current branch, including `main`. Core's `WorkspaceReview` captures the repository root and current HEAD commit once, then compares the on-disk workspace against that fixed commit. The file list includes net tracked changes, staged additions/deletions/renames reflected on disk, and untracked paths not excluded by Git's ignore rules. Intermediate index contents are not a separate diff surface. Commits made after attachment do not move the baseline or clear the review. Pre-existing dirty changes and other agents' changes are included; this does not establish conversation-specific ownership.

`LiveTerminalReview` adapts that capability to the existing terminal controller and Neovim. A scoped one-second poll requests refreshes through the same serialized action queue as user input; at most one poll is pending. There is no filesystem watcher or daemon. Git inspection uses the existing shell-free, environment-isolated process adapter. It does not fetch, switch branches, stage files, create refs, or write Git configuration. Unresolved index conflicts pause refresh with an error instead of showing an empty successful review.

When an open file changes externally, Duff reloads its clean buffer and restores the cursor and viewport rather than reopening at the first hunk. If there are unsaved edits, it leaves the buffer untouched and shows a conflict notice. Resolve through normal Neovim actions, such as `:edit!` to explicitly discard the buffer's changes and reload disk. Duff does not issue that command automatically. Removed files leave the open buffer intact with a notice; explicitly reopening a tracked deletion shows the read-only base snapshot. An untracked file that disappears is removed from the file list without destroying its open buffer.

For live reviewed buffers only, a buffer-local `FileChangedShell` handler delegates external-change decisions to Duff's synchronizer. This prevents a native reload prompt from blocking repository switching behind the picker. The picker also closes before asynchronous selection, leaving native diagnostics visible. Branch-review buffers retain their existing behavior.

Live viewed marks are in memory, invalidate when the disk fingerprint changes, and do not acquire the branch-review progress lock or write its files. Restarting clears live marks. Plain `--live` captures a new baseline on restart; a conversation registry retains its original baseline. `r` refreshes live state without resetting the reading position. Closing Neovim cancels in-flight polling before terminal teardown.

`--base` and live mode are mutually exclusive. Omitting live options keeps the existing branch-review behavior and persistent progress. The reusable Git capabilities are exposed through `@duff/core/workspace-review` and `@duff/core/companion-registry`, not a separate terminal-only Git implementation.

## Conversation companion

```sh
bun run tui --live --compact --repo /first/repo --repo /second/repo
bun run tui --session ses_CONVERSATION --compact
bun run tui --register --session ses_CONVERSATION --repo /absolute/repository
```

One process hosts one Neovim and multiple repository reviews. F5 opens the repository picker; j/k select, Enter switches, Escape closes. Switching restores that repository's selected file, cursor and viewport, sidebar list/tree choice and collapsed folders. Neovim retains buffers and unsaved edits. Activity in another repository adds a badge without changing the active repository or jumping to a file. Invalid registrations show an unavailable entry and do not prevent healthy repositories from refreshing.

F4 toggles the sidebar-free layout. F6 temporarily opens the file picker over the editor in compact mode. Terminals narrower than 90 columns use that overlay automatically. Existing custom function keys are preserved: omitted `compact` and `repositories` bindings receive unused keys, shown in the footer. `:DuffCompact` and `:DuffRepositories` offer the same actions.

`--session` implies live and compact mode and can start outside Git while waiting for registrations. `--register` is a bounded, noninteractive command; its repository argument can be an existing file or a not-yet-created path inside a repository. The core registry pins the first successful attachment's HEAD atomically across concurrent processes and later commits. Repository metadata lives under `$XDG_STATE_HOME/duff/companions/<conversation>/`, otherwise `~/.local/state/duff/companions/<conversation>/`. It contains roots and immutable commits, not copied source. The registry persists until explicitly removed; there is no automatic session-deletion cleanup.

The owner's OpenCode integration and Rex placement are local dotfiles, not Duff runtime dependencies. The before-edit plugin registers patch/write/edit targets; shell-based changes require explicit registration before mutation. The `/code` TUI command opens or reuses a Rex companion, with `hide` and `full` presentation actions that preserve its running Neovim. It does not change the conversation's home directory. Duff currently exposes these companion operations through its CLI, not an MCP server.

## Controls

By default, F6 switches between the sidebar and editor, and F7/F8 move to the previous/next review hunk. At a buffer's last hunk, next opens the next changed file at its first diff; previous crosses to the preceding file's last hunk. Navigation stops at the review boundaries.

F9 marks the active file viewed and opens the next unviewed file at its first diff, wrapping if needed. It never toggles an already viewed file back to unread. Once everything is viewed, it stays on the current file and reports completion. Progress is saved before advancing; an unrelated Neovim buffer cannot be marked as part of the review.

F10 toggles focus mode, folding unchanged code around each hunk. F11 toggles virtual removed lines without changing buffer contents or hiding deletion signs. Deleted-file snapshots remain visible because they contain the removed file itself. F12 opens a keyboard-help panel; F12 or Escape closes it and restores the previous focus. The footer shows mark-and-next, help, viewed controls and presentation state.

All global keys are configurable and reserved. Other editor input, including Tab, Escape outside help, Ctrl-C, motions, search, completion and user mappings, goes to Neovim. Focus mode uses native folds and restores the window's folding options and saved manual fold ranges when disabled or when leaving the buffer. Range anchors track buffer edits; focus folds recompute after edits and saves.

| Sidebar | Action |
| --- | --- |
| `j` / `k`, up/down | Select a visible row |
| `h` / left | Fold a directory or select the parent |
| `l` / right | Expand a directory, enter it, or open a file |
| Home / `g`, End / `G` | Select the first / last visible row |
| Enter or click | Toggle a directory, or open a file at its first diff and focus the editor |
| Tab | Focus the editor |
| `t` | Switch list/tree for this session |
| `u` | Select the next unviewed file, wrapping at the end |
| `v` | Open selected file and toggle viewed |
| `V` | Mark selected file viewed and open the next unviewed file |
| `z` / `d` | Toggle focus mode / removed lines |
| `?` | Open keyboard help |
| `[` / `]` | Previous / next review hunk, including across files |
| `r` | Refresh the branch comparison or live workspace |
| `q` | Ask Neovim to quit, with unsaved-buffer confirmation |

Neovim commands: `:DuffFiles`, `:DuffViewed`, `:DuffViewedNext`, `:DuffFocus`, `:DuffRemoved`, `:DuffHelp`, `:DuffNextHunk`, `:DuffPreviousHunk`, `:DuffToggleView`. Changing buffers through Neovim updates the active path and sidebar selection for reviewed files. No user mappings are rewritten. Normal `:qa`, `:wqa` and explicit `:qa!` remain available.

## Configuration

Duff reads `$XDG_CONFIG_HOME/duff/config.json` when `XDG_CONFIG_HOME` is absolute, otherwise `~/.config/duff/config.json`. `--config /path/to/config.json` overrides that path. Validate without starting Neovim:

```sh
bun run tui --check-config
bun run tui --config /path/to/config.json --check-config
```

Defaults, also available in [config.example.json](../packages/terminal/config.example.json):

```json
{
  "fileView": "tree",
  "sidebarWidth": 40,
  "icons": "text",
  "focusMode": false,
  "showRemovedLines": true,
  "focusContext": 3,
  "keys": {
    "focus": "f6",
    "previousHunk": "f7",
    "nextHunk": "f8",
    "markNext": "f9",
    "focusMode": "f10",
    "removedLines": "f11",
    "help": "f12"
  }
}
```

Effect Schema validates JSON before starting the UI. Omitted fields receive defaults. `fileView` accepts `list` or `tree`; `sidebarWidth` accepts integers from 24 through 80, capped on narrow terminals. `icons` accepts `text` or `nerd`. `focusMode` and `showRemovedLines` are booleans; `focusContext` is an integer from 0 through 20. Global keys must be distinct lowercase `f1` through `f12`. Unknown fields, invalid values, malformed JSON and unreadable files fail visibly. Only an absent default file falls back to all defaults; an absent explicit `--config` file is an error.

List mode prioritizes filenames and dims their parent paths. Tree mode groups real directories with folding. Each file row shows its viewed mark, then its Git status letter, then its name. Status letters are colored: A green, M amber, D red, R and C cyan, T violet. A green check marks a viewed file, whose name is then dimmed; a directory whose changed files are all viewed is dimmed too, and the viewed count turns green with a check once everything is viewed. The default `text` icons use only single-cell, non-ambiguous-width characters and work in any font. `nerd` adds folder and file icons and needs a Nerd Font. Duff lays each icon out as one cell; if icons overlap filenames, use a Nerd Font Mono variant. Switching views and toggling presentation settings affect only this session and do not rewrite configuration.

On the owner's Mac and desktop, the source is `~/dotfiles/duff/.config/duff/config.json`, linked from `~/.config/duff`. Both use tree mode, width 44 and F6/F7/F8. GNU Stow can create this link with `stow --dir="$HOME/dotfiles" --target="$HOME" duff`.

## Editor and runtime

Linux and macOS only. Requires Bun 1.3.5+ and Neovim 0.10+. The tested local runtime is Bun 1.3.13 and Neovim 0.12.4. CI provisions Neovim 0.11.5.

Editor selection: `--editor`, `DUFF_NVIM`, `VISUAL`, `EDITOR`, then `nvim` on PATH. The command must launch Neovim and accept `--listen`. Quoted arguments and executable wrapper scripts are supported. Shell operators, shell functions and aliases are not evaluated; point Duff at the underlying executable or a wrapper instead. An arbitrary `$EDITOR` is not an embedded-Neovim substitute.

OpenTUI hosts the real terminal process. A private, temporary RPC socket connects Duff to Neovim for opening buffers, diff decorations and save notifications. Scope cleanup closes the socket, child process and UI. Normal quit waits for Neovim's decision; it does not kill an editor containing unsaved changes.

Neovim owns syntax, plugins, completion, language servers, navigation and undo. Duff does not install project dependencies or configure an LSP. Those require the same setup as opening the repository directly in your editor.

Duff's sidebar, footer and help use a light or dark palette based on Neovim's `background` setting. Changes to that setting or to the colorscheme update Duff without restarting, while Neovim still controls the editor colors.

The terminal adapter normalizes OpenTUI parser key codes before native terminal encoding, including Kitty Escape and function keys. Resize updates both PTY dimensions and Neovim dimensions, then requests a full redraw.

While Duff owns the interactive screen, native diagnostics cannot write to the same terminal and overwrite rendered cells. Startup and exit errors still use standard error. Redirect standard error to a file before launch to capture native diagnostics during a review.

## Storage and safety

Terminal progress is separate from extension sessions and databases:

The following persistence rules apply to branch review. Live marks are process-local, as described above.

```text
$XDG_STATE_HOME/duff/terminal/<repository-and-base-hash>.json
```

Without an absolute `XDG_STATE_HOME`, use `~/.local/state/duff/terminal`. JSON stores commit IDs, relative paths and viewed fingerprints, never file contents. Writes use a same-directory temporary file and rename. One exclusive `.lock` file prevents concurrent writers for the same repository/base. A crash can leave this lock: after verifying no reviewer is still using that comparison, remove only its `.lock` file to resume. Invalid progress fails visibly rather than being overwritten.

Only regular, existing text files up to 2 MiB whose resolved paths remain inside the repository are opened for editing. Symlinks, special files and NUL-containing files are refused. These checks are not a sandbox against a concurrently hostile filesystem; Neovim and its user plugins have normal editor privileges.

## Verification and limits

Run `bun run check`, `bun run test`, and `bun run build`. `bun run test:terminal` runs Effect-aware tests under Bun, with real temporary Git repositories, real Neovim processes and the native embedded-terminal renderer.

The complete CLI is driven through a PTY: focus switching, custom config mapping, readable deep filenames, list/tree switching and folding, first-diff reopening, cross-file hunk movement, Neovim buffer synchronization, real editing and saving, virtual deletions, viewed-state restart recovery and invalidation, resize, unsaved-buffer quit cancellation, and clean exit. The review-actions flow checks mark-and-next through completion, repeated marking, unrelated-buffer refusal, native focus folds and manual-fold restoration, recomputation after edits/saves, removed-line toggling, and help at 120 × 30 and 80 × 24. Separate checks cover configuration defaults/rejection, read-only deleted buffers and symlink/binary refusal.

The original 13 terminal tests passed on Linux and in an isolated macOS preview using Bun 1.4.4 and Neovim 0.12.5. The current Linux suite passes 16 terminal tests. New live-mode checks use real temporary Git repositories and Neovim: initial empty state, automatic path discovery/removal, commit-stable baseline, external reload, viewport preservation, unsaved-edit conflict, returning to a buffer through Neovim, and clean shutdown. Live-mode macOS execution and the owner's full plugins are not qualified. Set `DUFF_TERMINAL_EVIDENCE_DIR=/absolute/output/path` during the navigation regression to save native rendered frames as JSON and text. These frames use synthetic source, not private project files.

Not qualified: the owner's full plugin/LSP configuration for this iteration, Windows, clipboard-provider integration, large-diff responsiveness or atomicity across concurrent Git/filesystem changes. Comments, provider PR discovery, split diffs and unchanged-code folding are outside this first flow. Hunk informs the minimal navigation/layout, but its read-only renderer is not used because Neovim owns the code surface.
