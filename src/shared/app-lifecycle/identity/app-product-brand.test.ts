import { describe, expect, it } from 'vitest'
import { applyProductBrandCopy, productDisplayName } from './app-product-brand'

describe('product brand copy', () => {
  it('keeps Orca builds byte-identical on branded keys', () => {
    expect(applyProductBrandCopy('Orca Bots', 'featureTips.botsTeammate.product', 'orca')).toBe(
      'Orca Bots'
    )
    expect(productDisplayName('orca')).toBe('Orca')
  })

  it('renames only the product token on AgentNexus builds', () => {
    expect(
      applyProductBrandCopy(
        'Welcome to Orca',
        'auto.components.onboarding.OnboardingFlow.1b5e182e9f',
        'agentnexus'
      )
    ).toBe('Welcome to AgentNexus')
    expect(applyProductBrandCopy('ORCA', 'auto.components.Landing.6ca6ff404e', 'agentnexus')).toBe(
      'AgentNexus'
    )
    expect(
      applyProductBrandCopy(
        "Orca's graphics process has crashed repeatedly.",
        'gpuFallback.restartPrompt.message',
        'agentnexus'
      )
    ).toBe("AgentNexus's graphics process has crashed repeatedly.")
  })

  it('leaves unlisted keys untouched so account, update and CLI copy stay factual', () => {
    const signIn = 'Sign in to Orca'
    expect(
      applyProductBrandCopy(signIn, 'auto.components.artifacts.ArtifactsPage.signIn', 'agentnexus')
    ).toBe(signIn)
    expect(
      applyProductBrandCopy('Update Orca on {{host}}', 'agentLaunch.updateServer', 'agentnexus')
    ).toBe('Update Orca on {{host}}')
  })

  it('never rewrites paths, protocols or ORCA_ identifiers', () => {
    const text = 'orca://pair open .orca/config ORCA_USER_DATA_PATH %APPDATA%\\orca'
    expect(applyProductBrandCopy(text, 'tray.openOrca', 'agentnexus')).toBe(text)
  })

  it('is idempotent', () => {
    const once = applyProductBrandCopy('About Orca', 'menu.about', 'agentnexus')
    expect(applyProductBrandCopy(once, 'menu.about', 'agentnexus')).toBe('About AgentNexus')
  })
})
