/** Packaged product selected at build time; dev and test builds always read `orca`. */
export type PackagedProductIdentity = 'orca' | 'agentnexus'

/**
 * Build-injected product; unset (dev, tests, plain Orca builds) resolves to Orca.
 * The ambient declaration lives in src/types/build-constants.d.ts, which every
 * typecheck project includes; bundlers substitute the bare identifier at build time.
 */
export function buildProductIdentity(
  injected: unknown = typeof ORCA_PRODUCT_IDENTITY !== 'undefined'
    ? ORCA_PRODUCT_IDENTITY
    : // oxlint-disable-next-line typescript/consistent-type-assertions -- SAFETY: globalThis has no product field in its lib type; the cast only reads an optional build-injected value.
      (globalThis as { ORCA_PRODUCT_IDENTITY?: unknown }).ORCA_PRODUCT_IDENTITY
): PackagedProductIdentity {
  return injected === 'agentnexus' ? 'agentnexus' : 'orca'
}

/** True only in AgentNexus packaged builds; never true from env vars at runtime. */
export function isAgentNexusProductBuild(
  product: PackagedProductIdentity = buildProductIdentity()
): boolean {
  return product === 'agentnexus'
}
