// AgentNexus Windows portable build.
//
// Product-identity fork of ./electron-builder.config.cjs: every key not
// overridden here is inherited unchanged so Orca upstream merges stay trivial.
// Differences from the Orca build, all intentional:
// - appId/productName/executableName/protocol are AgentNexus-only; the
//   `orca://` scheme is deliberately NOT registered (see P1D docs).
// - publish is disabled: no update manifest upload, no release channel.
// - extraMetadata.name 'agentnexus' makes packaged getName()/userData resolve
//   to %APPDATA%\agentnexus instead of Orca's directory (verified at runtime).
// - icon is a temporary neutral placeholder (resources/build/agentnexus-icon.ico),
//   NOT the Orca brand icon.
// - target is portable-only; the NSIS installer flow is untouched.
const base = require('./electron-builder.config.cjs')

module.exports = {
  ...base,
  appId: 'com.agentnexus.app',
  productName: 'AgentNexus',
  protocols: [],
  publish: null,
  extraMetadata: { ...base.extraMetadata, name: 'agentnexus' },
  directories: base.directories,
  win: {
    ...base.win,
    executableName: 'AgentNexus',
    icon: 'resources/build/agentnexus-icon.ico',
    target: [{ target: 'portable', arch: 'x64' }]
  },
  portable: {
    artifactName: 'AgentNexus-${version}-portable.${ext}'
  }
}
