import { createHash } from 'node:crypto'
import { lstat } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import { Run } from '@effected/commands'
import { Git } from '@effected/git'
import { Context, Effect, Layer, Schema } from 'effect'
import { ChildProcessSpawner } from 'effect/process'

import { gitCommand, makeGitProcessLayer } from '../git-context/GitProcess'
import { Commit, FileChange, GitPath } from './BranchReview'

export const WorkspaceBase = Schema.Struct({
  root: Schema.String.check(Schema.isPattern(/^\//)),
  commit: Commit,
})

export interface WorkspaceBase extends Schema.Schema.Type<typeof WorkspaceBase> {}

export const WorkspaceComparison = Schema.Struct({
  root: Schema.String,
  baseCommit: Commit,
  files: Schema.Array(FileChange),
  activity: Schema.String,
})

export interface WorkspaceComparison extends Schema.Schema.Type<typeof WorkspaceComparison> {}

export class WorkspaceError extends Schema.TaggedError<WorkspaceError>()('WorkspaceError', {
  message: Schema.String,
}) {}

export class WorkspaceReview extends Context.Service<
  WorkspaceReview,
  {
    readonly attach: (directory: string) => Effect.Effect<WorkspaceBase, WorkspaceError>
    readonly scan: (base: WorkspaceBase) => Effect.Effect<WorkspaceComparison, WorkspaceError>
  }
>()('duff/WorkspaceReview') {}

const failure = () =>
  new WorkspaceError({
    message: 'Could not inspect the live workspace. Check Git and the repository, then refresh.',
  })

async function existingDirectory(candidate: string): Promise<string> {
  try {
    const stat = await lstat(candidate)

    return stat.isDirectory() ? candidate : dirname(candidate)
  } catch (error) {
    if (!Schema.is(Schema.Struct({ code: Schema.Literal('ENOENT') }))(error)) throw error
    const parent = dirname(candidate)

    if (parent === candidate) throw error

    return existingDirectory(parent)
  }
}

export const makeWorkspaceReviewLayer = (environment: NodeJS.ProcessEnv) =>
  Layer.effect(
    WorkspaceReview,
    Effect.gen(function* () {
      const upstream = yield* Git
      const spawner = yield* ChildProcessSpawner.ChildProcessSpawner

      const git = Effect.fn('WorkspaceReview.git')(function* (
        root: string,
        args: ReadonlyArray<string>,
      ) {
        const result = yield* Run.collect(gitCommand(root, args), {
          timeout: '10 seconds',
        }).pipe(
          Effect.provideService(ChildProcessSpawner.ChildProcessSpawner, spawner),
          Effect.mapError(failure),
        )

        if (!result.succeeded) return yield* failure()

        return result.stdout
      })

      return WorkspaceReview.of({
        attach: Effect.fn('WorkspaceReview.attach')(function* (directory) {
          const existing = yield* Effect.tryPromise({
            try: () => existingDirectory(directory),
            catch: failure,
          })

          const root = yield* upstream.repoRoot(existing).pipe(Effect.mapError(failure))

          const output = yield* git(root, [
            'rev-parse',
            '--verify',
            '--end-of-options',
            'HEAD^{commit}',
          ])

          const commit = yield* Schema.decodeUnknownEffect(Commit)(output.trim()).pipe(
            Effect.mapError(
              () => new WorkspaceError({ message: 'Live review requires a committed HEAD.' }),
            ),
          )

          return WorkspaceBase.make({ root, commit })
        }),
        scan: Effect.fn('WorkspaceReview.scan')(function* (base) {
          const unmerged = yield* git(base.root, ['ls-files', '--unmerged', '-z'])

          if (unmerged)
            return yield* new WorkspaceError({
              message: 'Live review is paused while the Git index contains unresolved conflicts.',
            })

          const [tracked, untracked] = yield* Effect.all(
            [
              git(base.root, [
                'diff',
                '--no-ext-diff',
                '--no-textconv',
                '--name-status',
                '-z',
                '--find-renames',
                base.commit,
                '--',
              ]),
              git(base.root, ['ls-files', '--others', '--exclude-standard', '-z']),
            ],
            { concurrency: 2 },
          )

          const changes = new Map<string, FileChange>()
          const tokens = tracked.split('\0')

          for (let index = 0; index < tokens.length - 1;) {
            const rawStatus = tokens[index++]
            const renamed = rawStatus?.startsWith('R') || rawStatus?.startsWith('C')
            const firstPath = tokens[index++]
            const path = renamed ? tokens[index++] : firstPath
            const status = rawStatus?.charAt(0)
            const input = renamed ? { status, path, previousPath: firstPath } : { status, path }

            const change = yield* Schema.decodeUnknownEffect(FileChange)(input).pipe(
              Effect.mapError(failure),
            )

            changes.set(change.path, change)
          }

          for (const token of untracked.split('\0').slice(0, -1)) {
            const path = yield* Schema.decodeUnknownEffect(GitPath)(token).pipe(
              Effect.mapError(failure),
            )

            const previous = changes.get(path)
            changes.set(
              path,
              FileChange.make({ path, status: previous?.status === 'D' ? 'M' : 'A' }),
            )
          }

          const files = Array.from(changes.values()).sort((left, right) =>
            left.path.localeCompare(right.path),
          )

          const metadata = yield* Effect.forEach(
            files,
            (file) =>
              Effect.tryPromise({
                try: async () => {
                  try {
                    const stat = await lstat(join(base.root, file.path))

                    return [file, stat.size, stat.mtimeMs, stat.ctimeMs]
                  } catch (error) {
                    if (Schema.is(Schema.Struct({ code: Schema.Literal('ENOENT') }))(error))
                      return [file, 'missing']
                    throw error
                  }
                },
                catch: failure,
              }),
            { concurrency: 4 },
          )

          return WorkspaceComparison.make({
            root: base.root,
            baseCommit: base.commit,
            files,
            activity: createHash('sha256').update(JSON.stringify(metadata)).digest('hex'),
          })
        }),
      })
    }),
  ).pipe(Layer.provide(makeGitProcessLayer(environment)))
