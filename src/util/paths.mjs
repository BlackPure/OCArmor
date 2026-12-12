// OCArmor configuration loader and OpenCode Desktop / CLI path discovery.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readJson } from './fs.mjs'
import { IS_MAC, HOME } from './platform.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT = resolve(HERE, '..', '..')

export const BUILTIN_UPSTREAMS = {
  openrouter: 'https://openrouter.ai/api/v1',
  deepseek: 'https://api.deepseek.com',
  opencode: 'https://opencode.ai/inference/openai/v1',
  nvidia: 'https://integrate.api.nvidia.com/v1',
  'google-ai-plan': 'https://generativelanguage.googleapis.com/v1beta',
  google: 'https://generativelanguage.googleapis.com/v1beta',
}

export const DEFAULTS = {
  host: IS_MAC
    ? {
        roots: ['/Applications/OpenCode.app/Contents', join(HOME, 'Applications', 'OpenCode.app', 'Contents')],
        asar: 'Resources/app.asar',
        updateYml: 'Resources/app-update.yml',
      }
    : {
        roots: [
          join(process.env.LOCALAPPDATA || '', 'Programs', 'ai.opencode.desktop'),
          join(process.env.LOCALAPPDATA || '', 'Programs', 'OpenCode'),
        ],
        asar: 'resources/app.asar',
        updateYml: 'resources/app-update.yml',
      },
  opencodeConfigDir: join(homedir(), '.config', 'opencode'),
  divert: {
    port: 50200,
    mode: 'inject',
    frame: 'home',
    proxy: '',
    framing: true,
    reframing: true,
    escalate: true,
    maxAttempts: 3,
    attemptTimeoutMs: 180000,
  },
  routing: {
    enabled: true,
    providers: ['openrouter', 'deepseek', 'ghostly', '100milionseek', 'opencode', 'nvidia', 'google-ai-plan'],
  },
  rules: {
    enabled: true,
    maxBytes: 24576,
  },
  badge: { enabled: true },
  watermark: { enabled: true, bg: '#0b1020', font: true, rounded: true, antigravitySkin: true },
  steps: { disableNative: true, analogue: true },
  freeze: { enabled: true },
}

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

export function mergeDeep(base, over) {
  if (!isPlainObject(over)) return base
  const out = { ...base }
  for (const [k, v] of Object.entries(over)) {
    out[k] = isPlainObject(v) && isPlainObject(base?.[k]) ? mergeDeep(base[k], v) : v
  }
  return out
}

export function detectOpenCodeHost(explicit = null) {
  if (explicit) return existsSync(explicit) ? explicit : null
  const marker = IS_MAC ? join('MacOS', 'OpenCode') : 'OpenCode.exe'
  for (const r of DEFAULTS.host.roots) {
    if (r && existsSync(join(r, marker))) return r
  }
  return null
}

export function detectOpenCodeCli(hostRoot = null) {
  if (IS_MAC) {
    const p = hostRoot ? join(hostRoot, 'Resources', 'opencode-cli') : ''
    return p && existsSync(p) ? p : null
  }
  if (hostRoot) {
    const bundled = join(hostRoot, 'resources', 'opencode-cli.exe')
    if (existsSync(bundled)) return bundled
  }
  const appDataCli = join(process.env.APPDATA || '', 'ai.opencode.desktop', 'cli')
  if (existsSync(appDataCli)) {
    try {
      const dirs = readdirSync(appDataCli).sort().reverse()
      for (const d of dirs) {
        const cand = join(appDataCli, d, 'opencode-cli.exe')
        if (existsSync(cand)) return cand
      }
    } catch {}
  }
  return null
}

export function asarVersion(asarPath) {
  try {
    const buf = readFileSync(asarPath)
    if (buf.readUInt32LE(0) !== 4) return null
    const jsonLen = buf.readUInt32LE(12)
    const header = JSON.parse(buf.subarray(16, 16 + jsonLen).toString('utf8'))
    const node = header.files['package.json']
    if (!node || node.unpacked) return null
    const start = 8 + buf.readUInt32LE(4) + Number(node.offset)
    return JSON.parse(buf.subarray(start, start + Number(node.size)).toString('utf8')).version ?? null
  } catch { return null }
}

export function loadConfig(overrides = {}) {
  const cfgPath = overrides.configPath || join(ROOT, 'ocarmor.config.json')
  const user = readJson(cfgPath, {}) || {}
  const cfg = mergeDeep(DEFAULTS, user)
  cfg.rootDir = overrides.rootDirOverride || ROOT
  cfg.stateDir = overrides.stateDirOverride || join(cfg.rootDir, 'state')
  cfg.logDir = overrides.logDirOverride || join(cfg.rootDir, 'logs')
  cfg.assetsDir = overrides.assetsDirOverride || join(cfg.rootDir, 'assets')
  cfg.opencodeConfigDir = overrides.opencodeConfigDirOverride || cfg.opencodeConfigDir
  cfg.hostRoot = detectOpenCodeHost(overrides.hostRootOverride || process.env.OCARMOR_HOST_ROOT || null)
  cfg.asarPath = cfg.hostRoot ? join(cfg.hostRoot, cfg.host.asar) : null
  cfg.asarOrigPath = cfg.asarPath ? cfg.asarPath + '.armor-orig' : null
  cfg.updateYmlPath = cfg.hostRoot ? join(cfg.hostRoot, cfg.host.updateYml) : null
  cfg.cliPath = overrides.cliPathOverride || detectOpenCodeCli(cfg.hostRoot)
  return cfg
}
