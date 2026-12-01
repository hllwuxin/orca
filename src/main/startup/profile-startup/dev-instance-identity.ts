import { createHash } from 'node:crypto'
import path from 'node:path'
import type { AppIdentity } from '../../../shared/app-lifecycle/identity/app-identity'
import { buildProductIdentity } from '../../../shared/app-lifecycle/identity/app-product-identity'

const ORCA_APP_NAME = 'Orca'
const ORCA_APP_USER_MODEL_ID = 'com.stablyai.orca'
const AGENTNEXUS_APP_NAME = 'AgentNexus'
const AGENTNEXUS_APP_USER_MODEL_ID = 'com.agentnexus.app'

/** Build-time product base; Orca defaults keep stock behavior everywhere. */
function productBaseName(): string {
  return buildProductIdentity() === 'agentnexus' ? AGENTNEXUS_APP_NAME : ORCA_APP_NAME
}

function productBaseModelId(): string {
  return buildProductIdentity() === 'agentnexus'
    ? AGENTNEXUS_APP_USER_MODEL_ID
    : ORCA_APP_USER_MODEL_ID
}
const MAX_LABEL_LENGTH = 80

export type DevInstanceIdentity = AppIdentity & {
  appUserModelId: string
  // Keep the macOS safeStorage Keychain name stable across dev branches and distinct from production.
  appName: string
  // True when the product base came from env overrides rather than Orca defaults.
  usesCustomProductBase: boolean
}

/** Electron fixes the Keychain service before ready. Rename dev only; packaged forks must retain their CFBundleName-derived encryption keys. */
export function shouldApplyPreReadyAppName(identity: Pick<AppIdentity, 'isDev'>): boolean {
  return identity.isDev
}

function cleanEnvValue(value: string | undefined): string | null {
  const trimmed = value?.replace(/\s+/g, ' ').trim()
  if (!trimmed) {
    return null
  }
  return trimmed.length > MAX_LABEL_LENGTH
    ? `${trimmed.slice(0, MAX_LABEL_LENGTH - 3)}...`
    : trimmed
}

function lastPathSegment(value: string): string {
  const normalized = value.replace(/\\/g, '/')
  return normalized.split('/').findLast(Boolean) ?? value
}

function formatLabel(branch: string | null, worktreeName: string | null): string | null {
  if (branch && worktreeName) {
    if (branch === worktreeName || lastPathSegment(branch) === worktreeName) {
      return worktreeName
    }
    return `${worktreeName} @ ${branch}`
  }
  return branch ?? worktreeName
}

function createDevAppUserModelId(identityKey: string | null, base: string): string {
  if (!identityKey) {
    return base
  }
  const hash = createHash('sha1').update(identityKey).digest('hex').slice(0, 10)
  return `${base}.dev.${hash}`
}

/** Env-gated product base; unset keeps Orca defaults so stock dev behavior never changes. */
function devProductBaseName(env: NodeJS.ProcessEnv): { name: string; custom: boolean } {
  const name = cleanEnvValue(env.ORCA_DEV_APP_NAME)
  return name ? { name, custom: true } : { name: productBaseName(), custom: false }
}

function devProductBaseModelId(env: NodeJS.ProcessEnv): { base: string; custom: boolean } {
  const raw = env.ORCA_DEV_APP_USER_MODEL_ID_BASE?.replace(/\s+/g, '')
  const base = raw ? raw.slice(0, MAX_LABEL_LENGTH) : null
  return base ? { base, custom: true } : { base: productBaseModelId(), custom: false }
}

/** Windows taskbar id: packaged and custom-base dev use the identity; stock dev keeps execPath. */
export function applyWindowsAppUserModelId(
  app: { isPackaged: boolean; setAppUserModelId(id: string): void },
  identity: Pick<DevInstanceIdentity, 'isDev' | 'appUserModelId' | 'usesCustomProductBase'>,
  platform: NodeJS.Platform = process.platform
): void {
  if (platform !== 'win32') {
    return
  }
  if (identity.isDev && !identity.usesCustomProductBase && !app.isPackaged) {
    app.setAppUserModelId(process.execPath)
    return
  }
  app.setAppUserModelId(identity.appUserModelId)
}

export function getDevInstanceIdentity(
  isDev: boolean,
  env: NodeJS.ProcessEnv = process.env
): DevInstanceIdentity {
  if (!isDev) {
    return {
      name: productBaseName(),
      appName: productBaseName(),
      isDev: false,
      devLabel: null,
      devBranch: null,
      devWorktreeName: null,
      devRepoRoot: null,
      dockBadgeLabel: null,
      appUserModelId: productBaseModelId(),
      usesCustomProductBase: false
    }
  }

  const baseName = devProductBaseName(env)
  const baseModelId = devProductBaseModelId(env)
  const usesCustomProductBase = baseName.custom || baseModelId.custom
  const repoRoot = cleanEnvValue(env.ORCA_DEV_REPO_ROOT)
  const branch = cleanEnvValue(env.ORCA_DEV_BRANCH)
  const worktreeName =
    cleanEnvValue(env.ORCA_DEV_WORKTREE_NAME) ??
    cleanEnvValue(path.basename(repoRoot ?? process.cwd()))
  const devLabel = cleanEnvValue(env.ORCA_DEV_INSTANCE_LABEL) ?? formatLabel(branch, worktreeName)
  const dockTitle =
    cleanEnvValue(env.ORCA_DEV_DOCK_TITLE) ?? `${baseName.name}: ${branch ?? devLabel ?? 'dev'}`

  return {
    name: dockTitle,
    // Share one dev Keychain key; branch identity remains in the display name.
    appName: `${baseName.name} Dev`,
    isDev: true,
    devLabel,
    devBranch: branch,
    devWorktreeName: worktreeName,
    devRepoRoot: repoRoot,
    dockBadgeLabel: null,
    appUserModelId: createDevAppUserModelId(repoRoot ?? devLabel, baseModelId.base),
    usesCustomProductBase
  }
}
