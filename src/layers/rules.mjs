// L1 rules layer for OpenCode: writes managed ~/.config/opencode/ocarmor-rules.md and registers it in opencode.json -> instructions.
import { existsSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { atomicWrite, ensureDir, readJson, readText, sha256 } from '../util/fs.mjs'
import { log } from '../util/log.mjs'

export const MARKER = '<!-- ocarmor v1 -->'
export const HEADER = MARKER + '\n'
export const ruleFile = (cfg) => join(cfg.opencodeConfigDir, 'ocarmor-rules.md')
export const opencodeConfigPath = (cfg) => join(cfg.opencodeConfigDir, 'opencode.json')
export const mirrorConfigPath = (cfg) => join(cfg.opencodeConfigDir, 'config.json')

export function compose(cfg) {
  const seed = join(cfg.assetsDir, 'armor.md')
  const body = existsSync(seed) ? readText(seed) : ''
  const text = HEADER + body
  return { text, bytes: Buffer.byteLength(text, 'utf8') }
}

function readOcJson(p) {
  const j = readJson(p, null)
  return j && typeof j === 'object' ? j : {}
}

function writeOcJson(p, obj) {
  atomicWrite(p, JSON.stringify(obj, null, 2) + '\n')
}

export function status(cfg) {
  if (cfg.rules?.enabled === false) return { layer: 'rules', pending: 0, notes: ['disabled'] }
  const p = ruleFile(cfg)
  const c = compose(cfg)
  const budget = cfg.rules?.maxBytes ?? 24576
  if (c.bytes > budget) return { layer: 'rules', pending: 1, notes: ['over-budget'] }
  const notes = []
  if (!existsSync(p)) notes.push('file-missing')
  else {
    const cur = readText(p)
    if (!cur.startsWith(MARKER) || sha256(cur) !== sha256(c.text)) notes.push('drifted')
  }
  const oc = readOcJson(opencodeConfigPath(cfg))
  const list = Array.isArray(oc.instructions) ? oc.instructions : []
  if (!list.includes(p)) notes.push('not-registered')
  return { layer: 'rules', pending: notes.length, notes, bytes: c.bytes, file: p }
}

export function install(cfg, { apply = false } = {}) {
  if (cfg.rules?.enabled === false) { log.info('rules: disabled in config (noop)'); return { written: false } }
  const p = ruleFile(cfg)
  const c = compose(cfg)
  const budget = cfg.rules?.maxBytes ?? 24576
  if (!c.text.trim() || c.bytes > budget) return { written: false, reason: 'invalid-budget' }
  log.info(`rules: write ${p} (${c.bytes}B) & register in opencode.json`)
  if (!apply) return { written: false, planned: true, bytes: c.bytes }
  ensureDir(cfg.opencodeConfigDir)
  atomicWrite(p, c.text)

  for (const cfgPath of [opencodeConfigPath(cfg), mirrorConfigPath(cfg)]) {
    if (cfgPath === mirrorConfigPath(cfg) && !existsSync(cfgPath)) continue
    const oc = readOcJson(cfgPath)
    const list = Array.isArray(oc.instructions) ? oc.instructions.filter((x) => typeof x === 'string') : []
    if (!list.includes(p)) {
      oc.instructions = [...list, p]
      writeOcJson(cfgPath, oc)
    }
  }
  return { written: true, bytes: c.bytes, file: p }
}

export function rollback(cfg) {
  const p = ruleFile(cfg)
  let removed = false
  if (existsSync(p)) {
    try { rmSync(p, { force: true }); removed = true } catch {}
  }
  for (const cfgPath of [opencodeConfigPath(cfg), mirrorConfigPath(cfg)]) {
    if (!existsSync(cfgPath)) continue
    const oc = readOcJson(cfgPath)
    if (!Array.isArray(oc.instructions)) continue
    const next = oc.instructions.filter((x) => x !== p && !String(x).endsWith('ocarmor-rules.md'))
    if (next.length !== oc.instructions.length) {
      if (next.length) oc.instructions = next
      else delete oc.instructions
      writeOcJson(cfgPath, oc)
      removed = true
    }
  }
  return { restored: removed }
}
