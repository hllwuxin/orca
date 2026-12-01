import { describe, expect, it, vi } from 'vitest'
import { applyWindowsAppUserModelId, getDevInstanceIdentity } from './dev-instance-identity'

const repoEnv = (root: string) => ({ ORCA_DEV_REPO_ROOT: root })

describe('AgentNexus dev product identity', () => {
  it('keeps packaged Orca identity even when overrides are set', () => {
    const identity = getDevInstanceIdentity(false, {
      ORCA_DEV_APP_NAME: 'AgentNexus',
      ORCA_DEV_APP_USER_MODEL_ID_BASE: 'com.agentnexus.app'
    })
    expect(identity.appName).toBe('Orca')
    expect(identity.appUserModelId).toBe('com.stablyai.orca')
    expect(identity.usesCustomProductBase).toBe(false)
  })

  it('uses the AgentNexus packaged identity for agentnexus builds', () => {
    // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: test-only temporary injection of the build flag on globalThis, restored in finally.
    const holder = globalThis as { ORCA_PRODUCT_IDENTITY?: unknown }
    const previous = holder.ORCA_PRODUCT_IDENTITY
    holder.ORCA_PRODUCT_IDENTITY = 'agentnexus'
    try {
      const identity = getDevInstanceIdentity(false, {})
      expect(identity.name).toBe('AgentNexus')
      expect(identity.appName).toBe('AgentNexus')
      expect(identity.appUserModelId).toBe('com.agentnexus.app')
      expect(identity.usesCustomProductBase).toBe(false)
    } finally {
      if (previous === undefined) {
        delete holder.ORCA_PRODUCT_IDENTITY
      } else {
        holder.ORCA_PRODUCT_IDENTITY = previous
      }
    }
  })

  it('keeps stock Orca dev identity when no overrides are set', () => {
    const identity = getDevInstanceIdentity(true, repoEnv('F:/ws/orca'))
    expect(identity.appName).toBe('Orca Dev')
    expect(identity.appUserModelId).toMatch(/^com\.stablyai\.orca\.dev\.[0-9a-f]{10}$/)
    expect(identity.usesCustomProductBase).toBe(false)
  })

  it('issues a distinct AgentNexus identity for the same checkout', () => {
    const orca = getDevInstanceIdentity(true, repoEnv('F:/ws/orca'))
    const nexus = getDevInstanceIdentity(true, {
      ...repoEnv('F:/ws/orca'),
      ORCA_DEV_APP_NAME: 'AgentNexus',
      ORCA_DEV_APP_USER_MODEL_ID_BASE: 'com.agentnexus.app'
    })
    expect(nexus.appName).toBe('AgentNexus Dev')
    expect(nexus.appUserModelId).toMatch(/^com\.agentnexus\.app\.dev\.[0-9a-f]{10}$/)
    expect(nexus.appUserModelId).not.toBe(orca.appUserModelId)
    expect(nexus.name).toContain('AgentNexus')
    expect(nexus.usesCustomProductBase).toBe(true)
  })

  it('keeps the identity stable per checkout and distinct across checkouts', () => {
    const env = {
      ORCA_DEV_APP_NAME: 'AgentNexus',
      ORCA_DEV_APP_USER_MODEL_ID_BASE: 'com.agentnexus.app'
    }
    const first = getDevInstanceIdentity(true, { ...env, ORCA_DEV_REPO_ROOT: 'F:/a' })
    const again = getDevInstanceIdentity(true, { ...env, ORCA_DEV_REPO_ROOT: 'F:/a' })
    const other = getDevInstanceIdentity(true, { ...env, ORCA_DEV_REPO_ROOT: 'F:/b' })
    expect(again.appUserModelId).toBe(first.appUserModelId)
    expect(other.appUserModelId).not.toBe(first.appUserModelId)
  })

  it('applies the Windows taskbar id without changing stock dev grouping', () => {
    const app = (isPackaged: boolean) => ({
      isPackaged,
      setAppUserModelId: vi.fn()
    })
    const packaged = getDevInstanceIdentity(false, {})
    const stockApp = app(false)
    applyWindowsAppUserModelId(stockApp, packaged, 'win32')
    expect(stockApp.setAppUserModelId).toHaveBeenCalledWith('com.stablyai.orca')
    const stock = getDevInstanceIdentity(true, repoEnv('F:/ws/orca'))
    const stockDevApp = app(false)
    applyWindowsAppUserModelId(stockDevApp, stock, 'win32')
    expect(stockDevApp.setAppUserModelId).toHaveBeenCalledWith(process.execPath)
    const nexus = getDevInstanceIdentity(true, {
      ...repoEnv('F:/ws/orca'),
      ORCA_DEV_APP_USER_MODEL_ID_BASE: 'com.agentnexus.app'
    })
    const nexusApp = app(false)
    applyWindowsAppUserModelId(nexusApp, nexus, 'win32')
    expect(nexusApp.setAppUserModelId).toHaveBeenCalledWith(nexus.appUserModelId)
    const macApp = app(false)
    applyWindowsAppUserModelId(macApp, nexus, 'darwin')
    expect(macApp.setAppUserModelId).not.toHaveBeenCalled()
  })
})
