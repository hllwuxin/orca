import { describe, expect, it } from 'vitest'
import { buildProductIdentity, isAgentNexusProductBuild } from './app-product-identity'

describe('build product identity', () => {
  it('defaults to Orca when nothing is injected', () => {
    expect(buildProductIdentity(undefined)).toBe('orca')
    expect(buildProductIdentity(null)).toBe('orca')
    expect(buildProductIdentity('stable')).toBe('orca')
  })

  it('selects AgentNexus only on the exact build flag', () => {
    expect(buildProductIdentity('agentnexus')).toBe('agentnexus')
    expect(isAgentNexusProductBuild('agentnexus')).toBe(true)
    expect(isAgentNexusProductBuild('orca')).toBe(false)
    expect(isAgentNexusProductBuild()).toBe(false)
  })
})
