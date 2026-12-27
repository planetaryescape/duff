import { createHash } from 'node:crypto'
import { join } from 'node:path'

import { BranchReview, type FileChange } from '@duff/core/review'
import { WorkspaceReview, type WorkspaceComparison } from '@duff/core/workspace-review'
import { Effect, Layer, Match } from 'effect'

import { Neovim } from './Neovim'
import { TerminalError, TerminalReview, type TerminalState } from './TerminalReview'
import { workspaceContents } from './WorkspaceFile'

const failure = (error: { readonly message: string }) =>
  new TerminalError({ message: error.message })

const fingerprint = (contents: Uint8Array | string) =>
  createHash('sha256').update(contents).digest('hex')

export const makeLiveTerminalReviewLayer = (directory: string) =>
  Layer.effect(
    TerminalReview,
    Effect.gen(function* () {
      const workspace = yield* WorkspaceReview
      const git = yield* BranchReview
      const editor = yield* Neovim
      const base = yield* workspace.attach(directory).pipe(Effect.mapError(failure))

      let comparison: WorkspaceComparison = yield* workspace
        .scan(base)
        .pipe(Effect.mapError(failure))

      const viewed = new Map<string, string>()
      const opened = new Map<string, string>()
      let selected: string | undefined
      let notice: string | undefined

      const contents = (path: string) =>
        workspaceContents(base.root, path).pipe(
          Effect.map((value) => value.toString('utf8')),
          Effect.mapError(failure),
        )

      const baseContents = (file: FileChange) =>
        git
          .read({
            root: base.root,
            commit: base.commit,
            path: file.status === 'A' ? undefined : (file.previousPath ?? file.path),
          })
          .pipe(Effect.mapError(failure))

      const state = (): TerminalState => ({
        mode: 'live',
        review: comparison,
        viewed: new Set(viewed.keys()),
        selected,
        notice,
      })

      const synchronize = Effect.fn('LiveTerminalReview.synchronize')(function* (path: string) {
        const disk = yield* workspaceContents(base.root, path).pipe(
          Effect.map((value) => value.toString('utf8')),
          Effect.catchIf(
            (error) => error.reason === 'missing',
            () => Effect.succeed(undefined),
          ),
          Effect.mapError(failure),
        )

        if (disk === undefined) {
          notice = 'The open file was removed on disk. Its buffer has been preserved.'

          return
        }

        const outcome = yield* editor.synchronize(join(base.root, path), disk)

        notice = Match.value(outcome).pipe(
          Match.when(
            'conflict',
            () =>
              'External changes conflict with unsaved edits. Buffer preserved; resolve in Neovim.',
          ),
          Match.when('unchanged', () => undefined),
          Match.when('reloaded', () => undefined),
          Match.exhaustive,
        )
      })

      const mark = Effect.fn('LiveTerminalReview.mark')(function* (toggle: boolean) {
        const active = yield* editor.fingerprint()

        const file = comparison.files.find(
          (file) =>
            active.path === join(base.root, file.path) ||
            active.path === `duff://deleted/${join(base.root, file.path)}`,
        )

        if (!file)
          return yield* new TerminalError({
            message: 'The active buffer is not part of this review.',
          })

        if (toggle && viewed.get(file.path) === active.hash) viewed.delete(file.path)
        else viewed.set(file.path, active.hash)

        return state()
      })

      return TerminalReview.of({
        load: Effect.fn('LiveTerminalReview.load')(function* () {
          const next = yield* workspace.scan(base).pipe(Effect.mapError(failure))
          notice = undefined

          if (opened.size > 0) {
            const active = yield* editor.fingerprint()
            const path = opened.get(active.path)

            if (path !== undefined) {
              selected = path

              if (active.path === join(base.root, path)) {
                const file = next.files.find((file) => file.path === path)

                if (file?.status === 'D')
                  notice = 'The open file was removed on disk. Reopen it to review the deletion.'
                else yield* synchronize(path)
              }
            }
          }

          const valid = yield* Effect.forEach(
            next.files.filter((file) => viewed.has(file.path)),
            (file) =>
              (file.status === 'D' ? baseContents(file) : contents(file.path)).pipe(
                Effect.map((value) => ({ path: file.path, hash: fingerprint(value) })),
                Effect.result,
              ),
            { concurrency: 4 },
          )

          const retained = new Set<string>()

          for (const result of valid) {
            Match.value(result).pipe(
              Match.tag('Success', ({ success }) => {
                if (viewed.get(success.path) === success.hash) retained.add(success.path)
              }),
              Match.tag('Failure', () => {}),
              Match.exhaustive,
            )
          }

          for (const path of viewed.keys()) {
            if (!retained.has(path)) viewed.delete(path)
          }

          comparison = next

          return state()
        }),
        open: Effect.fn('LiveTerminalReview.open')(function* (input) {
          const file = comparison.files.find((candidate) => candidate.path === input.path)

          if (!file)
            return yield* new TerminalError({ message: 'This file is not in the live comparison.' })

          const original = yield* baseContents(file)

          if (original.includes('\0') || Buffer.byteLength(original) > 2 * 1024 * 1024)
            return yield* new TerminalError({
              message: 'Binary or oversized base files are not supported.',
            })

          const disk = file.status === 'D' ? undefined : yield* contents(file.path)
          yield* editor.open(join(base.root, file.path), original, file.status === 'D', disk)
          opened.set(
            file.status === 'D'
              ? `duff://deleted/${join(base.root, file.path)}`
              : join(base.root, file.path),
            file.path,
          )
          selected = file.path
          notice = undefined

          if (disk !== undefined) yield* synchronize(file.path)

          return state()
        }),
        toggleViewed: () => mark(true),
        markViewed: () => mark(false),
        saved: Effect.fn('LiveTerminalReview.saved')(function* (path, hash) {
          for (const [relative, previous] of viewed) {
            if (path === join(base.root, relative) && previous !== hash) viewed.delete(relative)
          }

          return state()
        }),
      })
    }),
  )
