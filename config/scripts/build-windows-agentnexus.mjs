#!/usr/bin/env node

// Builds the AgentNexus Windows x64 portable EXE without touching the Orca
// packaging config. ORCA_PRODUCT_IDENTITY=agentnexus flows into every step
// (desktop assets build, Electron runtime rebuild, packager) so the packaged
// app carries the AgentNexus identity; Orca builds leave it unset.
// Version comes from ORCA_LOCAL_BUILD_VERSION (default 0.1.0).
import { spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { forwardSynchronousChildFailure } from './synchronous-child-process-result.mjs'

if (process.platform !== 'win32') {
  throw new Error('The AgentNexus Windows portable package must be built on a Windows host.')
}

// Run from the repo root regardless of the caller's working directory.
process.chdir(import.meta.dirname ? resolve(import.meta.dirname, '..', '..') : process.cwd())

const env = {
  ...process.env,
  // Build-time product switch consumed by electron.vite.config.ts; Orca builds leave it unset.
  ORCA_PRODUCT_IDENTITY: 'agentnexus',
  ORCA_LOCAL_BUILD_VERSION: process.env.ORCA_LOCAL_BUILD_VERSION || '0.1.0',
  // AgentNexus builds on dev machines whose own daemons keep native modules
  // loaded (unlink would EPERM). The preceding ensure:electron-runtime step
  // already validated/rebuilt the Electron runtime, so reuse it here instead
  // of forcing a clean rebuild. Upstream `build:win` keeps the default.
  ORCA_REUSE_PREPARED_NATIVE_RUNTIME: '1'
}

const pnpm = `pnpm${process.platform === 'win32' ? '.cmd' : ''}`
for (const args of [
  ['run', 'build:desktop'],
  ['run', 'ensure:electron-runtime']
]) {
  forwardSynchronousChildFailure(
    spawnSync(pnpm, args, { stdio: 'inherit', env, shell: process.platform === 'win32' })
  )
}

const electronBuilderCli = resolve('node_modules', 'electron-builder', 'cli.js')
forwardSynchronousChildFailure(
  spawnSync(
    process.execPath,
    [
      electronBuilderCli,
      '--config',
      'config/electron-builder.agentnexus.cjs',
      '--win',
      '--x64',
      '--publish',
      'never'
    ],
    { stdio: 'inherit', env }
  )
)
