import { createHash, randomUUID } from 'node:crypto'
import { link, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import { Context, Effect, Layer, Schema } from 'effect'

import { WorkspaceBase, WorkspaceReview, type WorkspaceError } from './WorkspaceReview'

export const CompanionId = Schema.String.check(Schema.isPattern(/^[A-Za-z0-9_-]{1,160}$/))

export class CompanionRegistryError extends Schema.TaggedError<CompanionRegistryError>()(
  'CompanionRegistryError',
  { message: Schema.String },
) {}

export class CompanionRegistry extends Context.Service<
  CompanionRegistry,
  {
    readonly register: (
      session: string,
      directory: string,
    ) => Effect.Effect<WorkspaceBase, CompanionRegistryError | WorkspaceError>
    readonly list: (
      session: string,
    ) => Effect.Effect<ReadonlyArray<WorkspaceBase>, CompanionRegistryError>
  }
>()('duff/CompanionRegistry') {}

const failure = () =>
  new CompanionRegistryError({
    message: 'Could not read or update this conversation’s Duff repository registry.',
  })

export const makeCompanionRegistryLayer = (stateDirectory: string) =>
  Layer.effect(
    CompanionRegistry,
    Effect.gen(function* () {
      const workspace = yield* WorkspaceReview

      const directory = Effect.fn('CompanionRegistry.directory')(function* (input: string) {
        const session = yield* Schema.decodeUnknownEffect(CompanionId)(input).pipe(
          Effect.mapError(failure),
        )

        return join(stateDirectory, session)
      })

      const read = (path: string) =>
        Effect.tryPromise({ try: () => readFile(path, 'utf8'), catch: failure }).pipe(
          Effect.flatMap(Schema.decodeUnknownEffect(Schema.fromJsonString(WorkspaceBase))),
          Effect.mapError(failure),
        )

      return CompanionRegistry.of({
        list: Effect.fn('CompanionRegistry.list')(function* (session) {
          const root = yield* directory(session)

          const names = yield* Effect.tryPromise({
            try: async () => {
              try {
                return await readdir(root)
              } catch (error) {
                if (Schema.is(Schema.Struct({ code: Schema.Literal('ENOENT') }))(error)) return []
                throw error
              }
            },
            catch: failure,
          })

          return yield* Effect.forEach(
            names.filter((name) => /^[a-f0-9]{64}\.json$/.test(name)).sort(),
            (name) => read(join(root, name)),
            { concurrency: 4 },
          )
        }),
        register: Effect.fn('CompanionRegistry.register')(function* (session, path) {
          const root = yield* directory(session)
          const base = yield* workspace.attach(path)
          const name = `${createHash('sha256').update(base.root).digest('hex')}.json`
          const target = join(root, name)
          yield* Effect.tryPromise({
            try: async () => {
              await mkdir(root, { recursive: true, mode: 0o700 })
              const temporary = join(root, `.${randomUUID()}.tmp`)

              try {
                await writeFile(temporary, JSON.stringify(base), { mode: 0o600, flag: 'wx' })

                try {
                  await link(temporary, target)
                } catch (error) {
                  if (!Schema.is(Schema.Struct({ code: Schema.Literal('EEXIST') }))(error))
                    throw error
                }
              } finally {
                await rm(temporary, { force: true })
              }
            },
            catch: failure,
          })

          return yield* read(target)
        }),
      })
    }),
  )
