import { buildProductIdentity, type PackagedProductIdentity } from './app-product-identity'

/**
 * User-visible product brand. Orca builds keep `Orca`; AgentNexus builds use
 * `AgentNexus`. Dev builds follow the packaged product of the checkout.
 */
export function productDisplayName(
  product: PackagedProductIdentity = buildProductIdentity()
): string {
  return product === 'agentnexus' ? 'AgentNexus' : 'Orca'
}

/**
 * i18n keys whose copy names the product itself (titles, labels, menu items,
 * dialog headers, branded feature names). Everything else — account/auth,
 * updates, CLI/server names, protocols, licenses, internal copy — keeps the
 * Orca wording so the text stays factually correct.
 */
const PRODUCT_BRANDED_I18N_KEYS: ReadonlySet<string> = new Set([
  'featureTips.botsTeammate.product',
  'auto.components.onboarding.OnboardingFlow.1b5e182e9f',
  'auto.components.onboarding.OnboardingFlow.a249f81538',
  'auto.components.onboarding.OnboardingFlow.277ba45540',
  'auto.components.Landing.6ca6ff404e',
  'components.onboarding.theme.looks.orcaDark',
  'components.onboarding.theme.looks.orcaLight',
  'menu.exploreOrca',
  'menu.gettingStarted',
  'menu.about',
  'menu.hide',
  'tray.openOrca',
  'tray.activityWaiting',
  'tray.minimizeNotice.body',
  'settings.uninstall.title',
  'settings.uninstall.quit',
  'settings.uninstall.next.macApp',
  'settings.uninstall.next.appImage',
  'settings.uninstall.next.windows',
  'settings.uninstall.next.unknown',
  'settings.uninstall.next.homebrew',
  'settings.uninstall.summary.loading',
  'settings.uninstall.summary.stillInUse',
  'settings.uninstall.path.appData',
  'settings.uninstall.stepFailed',
  'quitAndStopAllSessions.message',
  'quitAndStopAllSessions.detail',
  'quitAndStopAllSessions.failed',
  'quitAndStopAllSessions.unavailableDetail',
  'quitAndStopAllSessions.unavailableMessage',
  'menu.quitAndStopAllSessionsTooltip',
  'profileState.startupRecovery.quitDetail',
  'app.recoverableError.rootTitle',
  'app.recoverableError.rootDescription',
  'app.recoverableError.webTitle',
  'dashboardPopout.recoverableError.title',
  'native.dialog.dashboardTitle',
  'native.dialog.spaceTitle',
  'gpuFallback.restartPrompt.title',
  'gpuFallback.restartPrompt.message',
  'gpuFallback.restartPrompt.detail',
  'gpuFallback.recoveredLaunch.message',
  'rendererRecovery.title',
  'rendererRecovery.crashLoopDetail',
  'rendererRecovery.genericDetail',
  'rendererRecovery.launchFailedDetail',
  'rendererRecovery.launchFailedGenericDetail',
  'rendererRecovery.launchFailedMessage',
  'rendererRecovery.lowCommitAdvice',
  'rendererRecovery.stalledDetail',
  'auto.components.crash.report.CrashReportDialogSurface.closedTitle',
  'auto.components.crash.report.CrashReportDialogSurface.uiErrorTitle'
])

/** Standalone brand token; excludes paths, identifiers, protocols and `ORCA_*`. */
const BRAND_TOKEN_PATTERN = /(?<![\w./:\\-])Orca(?![\w-])|(?<![\w./:\\-])ORCA(?![\w-])/g

/**
 * Rewrites the product brand in user-visible copy for AgentNexus builds.
 * Unlisted keys pass through untouched, so account, update, CLI, server and
 * third-party copy keeps the Orca wording. Orca builds are byte-identical.
 */
export function applyProductBrandCopy(
  text: string,
  key?: string,
  product: PackagedProductIdentity = buildProductIdentity()
): string {
  if (!key || !PRODUCT_BRANDED_I18N_KEYS.has(key) || product !== 'agentnexus') {
    return text
  }
  return text.replace(BRAND_TOKEN_PATTERN, 'AgentNexus')
}
