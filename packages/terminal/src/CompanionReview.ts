import { basename, join } from 'node:path'

import { BranchReview } from '@duff/core/review'
import { WorkspaceReview, type WorkspaceBase } from '@duff/core/workspace-review'
import { Effect, Layer } from 'effect'

import { makeLiveTerminalReview } from './LiveTerminalReview'
import { Neovim, type EditorError } from './Neovim'
import {
  TerminalError,
  TerminalReview,
  type RepositoryStatus,
  type TerminalState,
} from './TerminalReview'

interface Repository {
  readonly root: string
  readonly service: TerminalReview['Service']
  state: TerminalState
  unread: boolean
  error: string | undefined
}

export interface CompanionOptions {
  readonly directories: ReadonlyArray<string>
  readonly registrations?: () => Effect.Effect<ReadonlyArray<WorkspaceBase>, TerminalError>
}

export const makeCompanionReviewLayer = (options: CompanionOptions) =>
  Layer.effect(
    TerminalReview,
    Effect.gen(function* () {
      const workspace = yield* WorkspaceReview
      const git = yield* BranchReview
      const editor = yield* Neovim
      const repositories = new Map<string, Repository>()
      const unavailable = new Map<string, string>()
      let active: string | undefined

      const attach = Effect.fn('CompanionReview.attach')(function* (base: WorkspaceBase) {
        if (repositories.has(base.root)) return

        const service = yield* makeLiveTerminalReview(base.root, base).pipe(
          Effect.provideService(WorkspaceReview, workspace),
          Effect.provideService(BranchReview, git),
          Effect.provideService(Neovim, editor),
        )

        const state = yield* service.load()
        repositories.set(base.root, {
          root: base.root,
          service,
          state,
          unread: false,
          error: undefined,
        })
        unavailable.delete(base.root)
        active ??= base.root
      })

      for (const directory of options.directories) {
        const base = yield* workspace
          .attach(directory)
          .pipe(Effect.mapError((error) => new TerminalError({ message: error.message })))

        yield* attach(base)
      }

      const current = () => {
        const repository = active === undefined ? undefined : repositories.get(active)

        if (!repository)
          return Effect.fail(
            new TerminalError({
              message: 'Waiting for repositories to be registered for this conversation.',
            }),
          )

        return Effect.succeed(repository)
      }

      const update = Effect.fn('CompanionReview.update')(function* (repository: Repository) {
        const next = yield* repository.service.load()

        if (
          next.mode === 'live' &&
          repository.state.mode === 'live' &&
          next.review.activity !== repository.state.review.activity &&
          repository.root !== active
        )
          repository.unread = true
        repository.state = next
        repository.error = undefined
      })

      const delegate = Effect.fn('CompanionReview.delegate')(function* (
        run: (
          service: TerminalReview['Service'],
        ) => Effect.Effect<TerminalState, TerminalError | EditorError>,
      ) {
        const repository = yield* current()
        repository.state = yield* run(repository.service)

        return repository.state
      })

      return TerminalReview.of({
        workspace: {
          list: () =>
            Effect.sync((): ReadonlyArray<RepositoryStatus> => [
              ...Array.from(repositories.values(), (repository) => ({
                root: repository.root,
                label: basename(repository.root),
                files: repository.state.review.files.length,
                unread: repository.unread,
                error: repository.error,
              })),
              ...Array.from(unavailable, ([root, error]) => ({
                root,
                label: basename(root),
                files: 0,
                unread: false,
                error,
              })),
            ]),
          select: Effect.fn('CompanionReview.select')(function* (root) {
            const repository = repositories.get(root)

            if (!repository)
              return yield* new TerminalError({
                message: 'This repository is not attached to the companion.',
              })
            yield* editor.remember()
            yield* update(repository)
            const path = repository.state.selected
            const file = repository.state.review.files.find((file) => file.path === path)

            const target =
              file?.status === 'D'
                ? `duff://deleted/${join(root, file.path)}`
                : join(root, path ?? '')

            const restored = path !== undefined && (yield* editor.activate(root, target))

            if (!restored) {
              const first = file ?? repository.state.review.files[0]

              if (first) {
                repository.state = yield* repository.service.open(first)
                const path = join(root, first.path)
                yield* editor.activate(root, first.status === 'D' ? `duff://deleted/${path}` : path)
              } else yield* editor.activate(root, undefined)
            }

            active = root
            repository.unread = false

            return repository.state
          }),
        },
        load: Effect.fn('CompanionReview.load')(function* () {
          if (options.registrations) {
            const registered = yield* options.registrations()

            for (const base of registered)
              yield* attach(base).pipe(
                Effect.catch((error) =>
                  Effect.sync(() => {
                    unavailable.set(base.root, error.message)
                  }),
                ),
              )
          }

          yield* Effect.forEach(
            repositories.values(),
            (repository) =>
              update(repository).pipe(
                Effect.catch((error) =>
                  Effect.sync(() => {
                    repository.error = error.message
                  }),
                ),
              ),
            { concurrency: 2, discard: true },
          )
          const repository = yield* current()

          if (repository.error) return yield* new TerminalError({ message: repository.error })

          return repository.state
        }),
        open: (file) =>
          delegate((service) =>
            Effect.gen(function* () {
              const state = yield* service.open(file)
              const path = join(state.review.root, file.path)
              yield* editor.activate(
                state.review.root,
                file.status === 'D' ? `duff://deleted/${path}` : path,
              )

              return state
            }),
          ),
        toggleViewed: () => delegate((service) => service.toggleViewed()),
        markViewed: () => delegate((service) => service.markViewed()),
        saved: (path, hash) =>
          delegate((service) => service.saved(path, hash)).pipe(
            Effect.mapError((error) => new TerminalError({ message: error.message })),
          ),
      })
    }),
  )
