import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

import { expect, it } from '@effect/vitest'
import type { EmbeddedTerminalRenderable } from '@opentui/core'
import { createTestRenderer } from '@opentui/core/testing'
import { Effect, Schema } from 'effect'

import { EditorTerminal } from './EditorTerminal'

const execute = promisify(execFile)

const environment = { ...process.env, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' }

const entry = fileURLToPath(new URL('./main.tsx', import.meta.url))

const executable = process.env.DUFF_TERMINAL_BINARY ?? process.execPath

const prefix = process.env.DUFF_TERMINAL_BINARY ? [] : [entry]

class CompanionFailure extends Schema.TaggedError<CompanionFailure>()('CompanionFailure', {
  message: Schema.String,
}) {}

const fixture = Effect.acquireRelease(
  Effect.promise(async () => {
    const directory = await realpath(await mkdtemp(join(tmpdir(), 'duff-companion-')))

    const repositories = await Promise.all(
      ['alpha', 'beta'].map(async (name) => {
        const root = join(directory, name)
        await mkdir(root)

        const git = (...args: string[]) =>
          execute('git', ['-C', root, ...args], { env: environment })

        await git('init', '-b', 'main')
        await git('config', 'user.name', 'Duff Test')
        await git('config', 'user.email', 'test@example.invalid')
        await writeFile(join(root, 'code.ts'), `original-${name}\n`)
        await git('add', '.')
        await git('commit', '-m', 'base')
        await writeFile(
          join(root, 'code.ts'),
          `${name}-live\n${Array.from({ length: 70 }, (_, index) => `line ${index + 1}\n`).join('')}`,
        )

        return root
      }),
    )

    const config = join(directory, 'init.lua')
    await writeFile(
      config,
      'vim.opt.swapfile = false\nvim.opt.shadafile = "NONE"\nvim.opt.termguicolors = true\n',
    )

    return { directory, repositories, config }
  }),
  (files) => Effect.promise(() => rm(files.directory, { recursive: true, force: true })),
)

const waitFor = (terminal: EmbeddedTerminalRenderable, text: string, absent = false) =>
  Effect.callback<void>((resume) => {
    const check = () => {
      if (terminal.screen().text.includes(text) !== absent) resume(Effect.void)
    }

    terminal.onScreenChange = check
    check()

    return Effect.sync(() => {
      terminal.onScreenChange = undefined
    })
  }).pipe(
    Effect.timeout('8 seconds'),
    Effect.mapError(
      () => new CompanionFailure({ message: `Missing ${text}\n${terminal.screen().text}` }),
    ),
  )

it.live(
  'switches repositories in one compact editor, restores reading position, and badges background activity without switching focus',
  () =>
    Effect.gen(function* () {
      const files = yield* fixture

      const view = yield* Effect.acquireRelease(
        Effect.promise(() => createTestRenderer({ width: 100, height: 28, kittyKeyboard: true })),
        (view) => Effect.sync(() => view.renderer.destroy()),
      )

      const terminal = new EditorTerminal(view.renderer, { width: 100, height: 28 })
      view.renderer.root.add(terminal)
      terminal.focus()
      const alpha = files.repositories[0]
      const beta = files.repositories[1]
      expect(alpha).toBeDefined()
      expect(beta).toBeDefined()

      if (!alpha || !beta) return

      const child = yield* Effect.acquireRelease(
        Effect.sync(() => {
          const child = Bun.spawn(
            [
              executable,
              ...prefix,
              '--live',
              '--compact',
              '--repo',
              alpha,
              '--repo',
              beta,
              '--editor',
              `nvim -u "${files.config}" -i NONE`,
            ],
            {
              cwd: files.directory,
              env: {
                ...environment,
                TERM: 'xterm-256color',
                XDG_CONFIG_HOME: join(files.directory, 'config'),
                XDG_STATE_HOME: join(files.directory, 'state'),
              },
              terminal: { cols: 100, rows: 28, data: (_pty, data) => terminal.write(data) },
            },
          )

          terminal.onData = (data) => child.terminal?.write(data)

          return child
        }),
        (child) =>
          Effect.promise(async () => {
            child.kill('SIGKILL')
            await child.exited
            child.terminal?.close()
          }),
      )

      yield* waitFor(terminal, 'alpha-live')
      expect(terminal.screen().text).not.toContain('Changed files')
      yield* Effect.promise(() => view.mockInput.typeText('40Gzt'))
      yield* waitFor(terminal, 'line 39')
      yield* Effect.promise(() =>
        view.mockInput.typeText(
          ':call setline(40, "unsaved-alpha") | redraw! | echo "edited" . "-alpha"',
        ),
      )
      view.mockInput.pressEnter()
      yield* waitFor(terminal, 'edited-alpha')
      view.mockInput.pressKey('F5')
      yield* waitFor(terminal, 'Repositories')
      yield* Effect.promise(() => view.mockInput.typeText('j'))
      yield* waitFor(terminal, '> beta')
      view.mockInput.pressEnter()
      yield* waitFor(terminal, 'beta-live')
      yield* Effect.promise(() =>
        writeFile(
          join(alpha, 'code.ts'),
          `alpha-changed\n${Array.from({ length: 70 }, (_, index) => `line ${index + 1}\n`).join('')}`,
        ),
      )
      yield* waitFor(terminal, 'updated elsewhere')
      expect(terminal.screen().text).toContain('beta-live')
      view.mockInput.pressKey('F5')
      yield* waitFor(terminal, '* activity')
      yield* Effect.promise(() => view.mockInput.typeText('k'))
      yield* waitFor(terminal, '> alpha')
      view.mockInput.pressEnter()
      yield* waitFor(terminal, 'unsaved-alpha')
      yield* Effect.promise(() =>
        view.mockInput.typeText(
          ':lua print("cursor=" .. vim.fn.line(".") .. ",top=" .. vim.fn.line("w0"))',
        ),
      )
      view.mockInput.pressEnter()
      yield* waitFor(terminal, 'cursor=40,top=40')
      expect(yield* Effect.promise(() => readFile(join(alpha, 'code.ts'), 'utf8'))).not.toContain(
        'unsaved-alpha',
      )
      view.mockInput.pressKey('F4')
      yield* waitFor(terminal, 'Changed files')
      view.mockInput.pressKey('F4')
      yield* waitFor(terminal, 'Changed files', true)
      yield* Effect.promise(() => view.mockInput.typeText(':qa!'))
      view.mockInput.pressEnter()
      expect(yield* Effect.promise(() => child.exited).pipe(Effect.timeout('5 seconds'))).toBe(0)
    }),
  30000,
)

it.live(
  'starts from a non-Git home and attaches a conversation repository registered by another process',
  () =>
    Effect.gen(function* () {
      const files = yield* fixture
      const alpha = files.repositories[0]
      const beta = files.repositories[1]
      expect(alpha).toBeDefined()

      if (!alpha || !beta) return

      const view = yield* Effect.acquireRelease(
        Effect.promise(() => createTestRenderer({ width: 80, height: 24, kittyKeyboard: true })),
        (view) => Effect.sync(() => view.renderer.destroy()),
      )

      const terminal = new EditorTerminal(view.renderer, { width: 80, height: 24 })
      view.renderer.root.add(terminal)
      terminal.focus()

      const env = {
        ...environment,
        TERM: 'xterm-256color',
        XDG_CONFIG_HOME: join(files.directory, 'config'),
        XDG_STATE_HOME: join(files.directory, 'state'),
      }

      const child = yield* Effect.acquireRelease(
        Effect.sync(() => {
          const child = Bun.spawn(
            [
              executable,
              ...prefix,
              '--session',
              'conversation',
              '--editor',
              `nvim -u "${files.config}" -i NONE`,
            ],
            {
              cwd: files.directory,
              env,
              terminal: { cols: 80, rows: 24, data: (_pty, data) => terminal.write(data) },
            },
          )

          terminal.onData = (data) => child.terminal?.write(data)

          return child
        }),
        (child) =>
          Effect.promise(async () => {
            child.kill('SIGKILL')
            await child.exited
            child.terminal?.close()
          }),
      )

      yield* waitFor(terminal, 'Waiting for repositories')

      const registered = yield* Effect.promise(() =>
        execute(
          executable,
          [...prefix, '--register', '--session', 'conversation', '--repo', alpha],
          {
            cwd: files.directory,
            env,
          },
        ),
      )

      expect(registered.stdout).toContain(alpha)
      yield* waitFor(terminal, 'alpha-live')
      yield* Effect.promise(() => writeFile(join(beta, 'code.ts'), 'original-beta\n'))
      yield* Effect.promise(() =>
        execute(
          executable,
          [...prefix, '--register', '--session', 'conversation', '--repo', beta],
          { cwd: files.directory, env },
        ),
      )
      yield* waitFor(terminal, '2 repos')
      view.mockInput.pressKey('F5')
      yield* waitFor(terminal, 'Repositories')
      yield* Effect.promise(() => view.mockInput.typeText('j'))
      yield* waitFor(terminal, '> beta')
      view.mockInput.pressEnter()
      yield* waitFor(terminal, 'No changed files in this repository.')
      view.mockInput.pressKey('F5')
      yield* waitFor(terminal, 'Repositories')
      view.mockInput.pressEscape()
      yield* waitFor(terminal, 'Repositories · Enter', true)
      yield* Effect.promise(() => view.mockInput.typeText(':qa!'))
      view.mockInput.pressEnter()
      expect(yield* Effect.promise(() => child.exited).pipe(Effect.timeout('5 seconds'))).toBe(0)
    }),
  20000,
)
