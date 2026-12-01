import { describe, expect, it } from 'vitest'
import { createGlobalSettingsFixture } from '../../settings/global-settings-test-fixture'
import { resolveAgentPermission } from './tui-agent-permission-choice'
import { newChatPermissionModeForSettings } from './agent-chat-permission-mode'
import { projectAgentLaunchProfile } from '../choices/agent-launch-profile'
import { migrateAgentPermissionChoice } from './tui-agent-permission-lift'

const fresh = () => createGlobalSettingsFixture()

describe('fresh installs ask for approval', () => {
  it('seeds ask as the global and legacy chat default', () => {
    expect(fresh().agentPermissionDefault).toBe('ask')
    expect(fresh().nativeChatPermissionMode).toBe('ask')
  })

  it.each(['codex', 'claude', 'antigravity', 'opencode'] as const)(
    'resolves %s terminals and chats to ask',
    (agent) => {
      expect(resolveAgentPermission(agent, fresh())).toEqual({ choice: 'ask', source: 'all' })
      expect(newChatPermissionModeForSettings(agent, fresh())).toBe('ask')
    }
  )

  it('emits ask flags and no bypass flags on fresh terminal launches', () => {
    const codex = projectAgentLaunchProfile('codex', fresh(), {
      target: 'terminal',
      shell: 'posix'
    })
    expect(codex.args).toContain('-a')
    expect(codex.args).toContain('on-request')
    expect(codex.args).not.toContain('dangerously-bypass')

    const claude = projectAgentLaunchProfile('claude', fresh(), {
      target: 'terminal',
      shell: 'posix'
    })
    expect(claude.args).toContain('--permission-mode')
    expect(claude.args).not.toContain('dangerously-skip-permissions')

    const antigravity = projectAgentLaunchProfile('antigravity', fresh(), {
      target: 'terminal',
      shell: 'posix'
    })
    expect(antigravity.args).not.toContain('dangerously-skip-permissions')
  })

  it('still honors an explicit user full-access choice', () => {
    const settings = { ...fresh(), agentPermissionDefault: 'full-access' as const }
    const codex = projectAgentLaunchProfile('codex', settings, {
      target: 'terminal',
      shell: 'posix'
    })
    expect(codex.args).toContain('--dangerously-bypass-approvals-and-sandbox')
  })

  it('keeps legacy bypass text on full-access instead of rewriting history', () => {
    const migrated = migrateAgentPermissionChoice(
      {
        agentDefaultArgs: {
          codex: '--dangerously-bypass-approvals-and-sandbox',
          claude: '--dangerously-skip-permissions'
        },
        agentDefaultEnv: {},
        agentLaunchChoices: undefined,
        agentPermissionDefault: undefined,
        agentPermissionOverrides: undefined
      },
      'win32'
    )
    expect(migrated.agentPermissionOverrides).toMatchObject({
      codex: 'full-access',
      claude: 'full-access'
    })
    const codex = projectAgentLaunchProfile('codex', migrated, {
      target: 'terminal',
      shell: 'posix'
    })
    expect(codex.args).toContain('--dangerously-bypass-approvals-and-sandbox')
  })
})
