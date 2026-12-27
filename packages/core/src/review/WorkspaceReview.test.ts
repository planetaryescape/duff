import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

import { expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import { CompanionRegistry, makeCompanionRegistryLayer } from './CompanionRegistry'
import { makeWorkspaceReviewLayer, WorkspaceReview } from './WorkspaceReview'

const execute = promisify(execFile)

const environment = {
  PATH: process.env.PATH,
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: '/dev/null',
}

const fixture = Effect.acquireRelease(
  Effect.promise(async () => {
    const root = await realpath(await mkdtemp(join(tmpdir(), 'duff-live-git-')))
    const git = (...args: string[]) => execute('git', ['-C', root, ...args], { env: environment })
    await git('init', '-b', 'main')
    await git('config', 'user.name', 'Duff Test')
    await git('config', 'user.email', 'test@example.invalid')
    await writeFile(join(root, 'tracked.txt'), 'original\n')
    await writeFile(join(root, 'deleted.txt'), 'remove me\n')
    await writeFile(join(root, 'old name.txt'), 'rename me\n')
    await writeFile(join(root, '.gitignore'), '*.ignored\n')
    await git('add', '.')
    await git('commit', '-m', 'base')

    return { root, git }
  }),
  ({ root }) => Effect.promise(() => rm(root, { recursive: true, force: true })),
)

it.effect(
  'registers conversation repositories atomically and retains the first baseline across concurrent calls and commits',
  () =>
    Effect.gen(function* () {
      const files = yield* fixture
      const second = yield* fixture
      yield* Effect.gen(function* () {
        const registry = yield* CompanionRegistry
        expect(yield* registry.list('chat')).toEqual([])

        const attached = yield* Effect.all(
          [
            registry.register('chat', join(files.root, 'new', 'nested', 'file.ts')),
            registry.register('chat', files.root),
            registry.register('chat', second.root),
          ],
          { concurrency: 3 },
        )

        expect(attached[0]).toEqual(attached[1])
        yield* Effect.promise(async () => {
          await writeFile(join(files.root, 'tracked.txt'), 'committed later\n')
          await files.git('commit', '-am', 'later')
        })
        expect(yield* registry.register('chat', files.root)).toEqual(attached[0])
        const listed = yield* registry.list('chat')
        expect(listed.map((base) => base.root).sort()).toEqual([files.root, second.root].sort())
        expect((yield* registry.list('different-chat')).length).toBe(0)
        expect((yield* registry.register('../escape', files.root).pipe(Effect.flip))._tag).toBe(
          'CompanionRegistryError',
        )
      }).pipe(
        Effect.provide(
          makeCompanionRegistryLayer(join(files.root, 'state')).pipe(
            Layer.provide(makeWorkspaceReviewLayer(environment)),
          ),
        ),
      )
    }),
)

it.effect(
  'includes live paths on main, keeps its baseline after commits, and never writes Git state',
  () =>
    Effect.gen(function* () {
      const files = yield* fixture
      const workspace = yield* WorkspaceReview
      const nested = join(files.root, 'nested')
      yield* Effect.promise(() => mkdir(nested))
      const base = yield* workspace.attach(nested)
      expect(base.root).toBe(files.root)
      expect((yield* workspace.scan(base)).files).toEqual([])
      yield* Effect.promise(async () => {
        await writeFile(join(files.root, 'tracked.txt'), 'staged\n')
        await files.git('add', 'tracked.txt')
        await writeFile(join(files.root, 'tracked.txt'), 'unstaged after stage\n')
        await files.git('rm', 'deleted.txt')
        await files.git('mv', 'old name.txt', 'new name.txt')
        await writeFile(join(files.root, '-new\nname.txt'), 'untracked\n')
        await writeFile(join(files.root, 'hidden.ignored'), 'ignored\n')
      })
      const indexBefore = yield* Effect.promise(() => readFile(join(files.root, '.git', 'index')))
      const before = yield* Effect.promise(() => files.git('status', '--porcelain=v1', '-z'))
      const comparison = yield* workspace.scan(base)
      expect(comparison.files).toEqual([
        { path: '-new\nname.txt', status: 'A' },
        { path: 'deleted.txt', status: 'D' },
        { path: 'new name.txt', previousPath: 'old name.txt', status: 'R' },
        { path: 'tracked.txt', status: 'M' },
      ])
      expect(comparison.baseCommit).toBe(base.commit)
      expect(
        (yield* Effect.promise(() => files.git('status', '--porcelain=v1', '-z'))).stdout,
      ).toBe(before.stdout)
      expect(yield* Effect.promise(() => readFile(join(files.root, '.git', 'index')))).toEqual(
        indexBefore,
      )
      expect((yield* Effect.promise(() => files.git('rev-parse', 'HEAD'))).stdout.trim()).toBe(
        base.commit,
      )
      yield* Effect.promise(async () => {
        await files.git('add', '.')
        await files.git('commit', '-m', 'agent commit')
      })
      expect((yield* workspace.scan(base)).files).toEqual(comparison.files)
      expect((yield* workspace.attach(files.root)).commit).not.toBe(base.commit)
    }).pipe(Effect.provide(makeWorkspaceReviewLayer(environment))),
)

it.effect('refuses unresolved index conflicts instead of reporting an empty live review', () =>
  Effect.gen(function* () {
    const files = yield* fixture
    const workspace = yield* WorkspaceReview
    const base = yield* workspace.attach(files.root)
    yield* Effect.promise(async () => {
      await files.git('switch', '-c', 'other')
      await writeFile(join(files.root, 'tracked.txt'), 'other branch\n')
      await files.git('commit', '-am', 'other')
      await files.git('switch', 'main')
      await writeFile(join(files.root, 'tracked.txt'), 'main branch\n')
      await files.git('commit', '-am', 'main')

      const merged = await execute('git', ['-C', files.root, 'merge', 'other'], {
        env: environment,
      }).then(
        () => true,
        () => false,
      )

      expect(merged).toBe(false)
    })
    const error = yield* workspace.scan(base).pipe(Effect.flip)
    expect(error._tag).toBe('WorkspaceError')
    expect(error.message).toContain('unresolved conflicts')
  }).pipe(Effect.provide(makeWorkspaceReviewLayer(environment))),
)
