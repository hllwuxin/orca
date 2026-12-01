import type { ElectronAutoUpdater } from '../electron-updater-loader'
import { getGenericUpdateFeedOptions } from '../updater-generic-feed-options'
import { isAgentNexusProductBuild } from '../../../shared/app-lifecycle/identity/app-product-identity'

/** Release feed points at Orca; AgentNexus ships no update feed. */
export function configureReleaseUpdateFeed(
  autoUpdater: Pick<ElectronAutoUpdater, 'setFeedURL'>,
  activeUpdateSource: string
): void {
  // Security: never re-add a verifyUpdateCodeSignature override — a no-op disables electron-updater's built-in Authenticode check and accepts any installer.
  if (activeUpdateSource === 'release' && !isAgentNexusProductBuild()) {
    autoUpdater.setFeedURL(
      getGenericUpdateFeedOptions('https://github.com/stablyai/orca/releases/latest/download')
    )
  }
}
