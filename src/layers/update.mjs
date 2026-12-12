// L5 OpenCode Desktop auto-update freeze: redirects resources/app-update.yml to localhost with pristine snapshot and rollback.
import { existsSync, rmSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { atomicWrite, copyAtomic, ensureDir, readText } from '../util/fs.mjs'
import { log } from '../util/log.mjs'
import { IS_WIN } from '../util/platform.mjs'

export const FROZEN_URL = 'http://127.0.0.1:1/manifest/'
export const pristinePath = (cfg) => join(cfg.stateDir, 'update-freeze-PRISTINE', 'app-update.yml.orig')

function setReadonly(filePath, ro) {
  if (!IS_WIN) return
  try {
    execFileSync('attrib', [ro ? '+R' : '-R', filePath], { windowsHide: true, stdio: 'ignore', timeout: 5000 })
  } catch {}
}

function clearLegacyAclDeny(filePath) {
  if (!IS_WIN) return
  try {
    execFileSync('icacls', [filePath, '/remove:d', '*S-1-1-0'], { windowsHide: true, stdio: 'ignore', timeout: 5000 })
  } catch {}
}

function safeReadYml(filePath) {
  try {
    return readText(filePath)
  } catch {
    // Auto-heal legacy icacls /deny *S-1-1-0:(W) which blocked SYNCHRONIZE on Windows readFileSync
    clearLegacyAclDeny(filePath)
    setReadonly(filePath, false)
    return readText(filePath)
  }
}

export function status(cfg) {
  const yml = cfg.updateYmlPath
  if (!yml || !existsSync(yml)) return { layer: 'freeze', pending: 0, frozen: false, hasPristine: existsSync(pristinePath(cfg)), notes: ['yml-missing'] }
  const txt = safeReadYml(yml)
  const frozen = txt.includes(FROZEN_URL)
  const hasPristine = existsSync(pristinePath(cfg))
  const want = cfg.freeze?.enabled !== false
  const notes = []
  if (want && !frozen) notes.push('should-freeze')
  if (!want && frozen) notes.push('should-unfreeze')
  if (frozen && !hasPristine) notes.push('missing-pristine')
  return { layer: 'freeze', pending: notes.length, frozen, hasPristine, notes }
}

export function freeze(cfg, { apply = false } = {}) {
  const yml = cfg.updateYmlPath
  if (!yml || !existsSync(yml)) return { changed: false, reason: 'yml-missing' }
  clearLegacyAclDeny(yml)
  const cur = safeReadYml(yml)
  if (cur.includes(FROZEN_URL)) {
    if (apply) setReadonly(yml, true)
    log.info('freeze: OpenCode app-update.yml already frozen')
    return { changed: false }
  }
  log.info('freeze: lock OpenCode app-update.yml -> ' + FROZEN_URL)
  if (!apply) return { changed: false, planned: true }

  const pris = pristinePath(cfg)
  if (!existsSync(pris)) {
    ensureDir(join(cfg.stateDir, 'update-freeze-PRISTINE'))
    copyAtomic(yml, pris)
  }
  const next = cur.replace(/^url:\s*.*$/m, `url: "${FROZEN_URL}"`)
  setReadonly(yml, false)
  atomicWrite(yml, next.includes(FROZEN_URL) ? next : (cur.trimEnd() + `\nurl: "${FROZEN_URL}"\n`))
  setReadonly(yml, true)
  return { changed: true }
}

export function unfreeze(cfg, { apply = true } = {}) {
  const yml = cfg.updateYmlPath
  const pris = pristinePath(cfg)
  if (!yml || !existsSync(yml)) return { restored: false, reason: 'yml-missing' }
  if (!existsSync(pris)) return { restored: false, reason: 'no-pristine' }
  if (!apply) return { restored: false, planned: true }
  clearLegacyAclDeny(yml)
  setReadonly(yml, false)
  copyAtomic(pris, yml)
  try { rmSync(pris, { force: true }) } catch {}
  return { restored: true }
}
