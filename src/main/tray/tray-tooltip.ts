import { productDisplayName } from '../../shared/app-lifecycle/identity/app-product-brand'

/** Per-worktree tooltips distinguish concurrent dev instances. */
export function trayTooltip(devIndicator: { label: string | null } | null): string {
  const product = productDisplayName()
  return devIndicator
    ? `${product} DEV${devIndicator.label ? ` (${devIndicator.label})` : ''}`
    : product
}
