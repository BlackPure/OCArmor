// L3 OpenCode Desktop ASAR layer: injects OCArmor frosted theme, Comfortaa font, Win10 rounded corners + 8-edge resize, and Steps widget into resources/app.asar with .armor-orig backup & 4-point verification.
import { copyFileSync, existsSync, renameSync, rmSync } from 'node:fs'
import { atomicWrite, copyAtomic } from '../util/fs.mjs'
import { log } from '../util/log.mjs'
import { openAsar, readEntry } from '../host/asar/read.mjs'
import { packAsar, assertCanPack } from '../host/asar/pack.mjs'
import { verifyPacked } from '../host/asar/verify.mjs'
import { injectBadge, MARK, TARGET_ENTRY, badgeOptsFrom, badgeCfgSig } from './badge.mjs'

export function status(cfg) {
  if (!cfg.asarPath || !existsSync(cfg.asarPath)) return { layer: 'ide', pending: 1, notes: ['asar-missing'] }
  let asar
  try { asar = openAsar(cfg.asarPath) } catch (e) { return { layer: 'ide', pending: 1, notes: ['unreadable:' + e.message] } }
  const mainText = readEntry(asar, TARGET_ENTRY)?.toString('utf8') || ''
  const opts = badgeOptsFrom(cfg)
  const wantUi = Boolean(opts.badge || opts.watermark || opts.font || opts.rounded || opts.steps || opts.antigravitySkin)
  const expectedSig = badgeCfgSig(opts)
  const applied = mainText.includes(MARK) && mainText.includes(expectedSig)
  const hasAny = mainText.includes('/* ocarmor-ui v')
  const hasOrig = existsSync(cfg.asarOrigPath)
  const notes = []
  if (wantUi && !applied) notes.push('ui-missing')
  if (!wantUi && hasAny) notes.push('ui-stale')
  if (hasAny && !hasOrig) notes.push('missing-original-backup')
  return { layer: 'ide', pending: notes.length, notes, applied, hasOrig, unpacked: asar.unpacked.length }
}

export function install(cfg, { apply = false } = {}) {
  const st = status(cfg)
  if (st.pending === 0) { log.info('ide: OpenCode app.asar already aligned (noop)'); return { changed: false } }
  if (st.notes.includes('asar-missing')) { log.error('ide: OpenCode app.asar not found'); return { changed: false, reason: 'missing' } }

  const srcPath = existsSync(cfg.asarOrigPath) ? cfg.asarOrigPath : cfg.asarPath
  const asar = openAsar(srcPath)
  assertCanPack(asar)

  const opts = badgeOptsFrom(cfg)
  const wantUi = Boolean(opts.badge || opts.watermark || opts.font || opts.rounded || opts.steps || opts.antigravitySkin)
  const overrides = new Map()
  if (wantUi) {
    const res = injectBadge(asar, TARGET_ENTRY, opts)
    if (!res.ok) { log.error('ide: UI injection failed: ' + res.why); return { changed: false, reason: res.why } }
    if (res.changed) overrides.set(res.path, res.override)
  }

  const { buf, packedCount, unpackedCount } = packAsar(asar, overrides)
  log.info(`ide: OpenCode app.asar packed=${packedCount} unpacked=${unpackedCount} size ${asar.size} -> ${buf.length}`)
  if (!apply) return { changed: false, planned: true }

  const tmp = cfg.asarPath + '.new'
  atomicWrite(tmp, buf)
  const v = verifyPacked(asar, tmp, { host: cfg.hostRoot, overrides })
  if (!v.ok) {
    log.error('ide: 4-point ASAR verification failed -- ' + v.reasons.join(', '))
    return { changed: false, reason: 'verify-failed', reasons: v.reasons }
  }
  log.ok('ide: 4-point ASAR verification passed')
  if (!existsSync(cfg.asarOrigPath)) copyAtomic(srcPath, cfg.asarOrigPath)

  try {
    renameSync(tmp, cfg.asarPath)
    log.ok('ide: wrote OpenCode app.asar (backup ' + cfg.asarOrigPath + ')')
    return { changed: true, bytes: buf.length }
  } catch {
    try {
      copyFileSync(tmp, cfg.asarPath)
      rmSync(tmp, { force: true })
      log.ok('ide: overwrote OpenCode app.asar')
      return { changed: true, bytes: buf.length, via: 'copy' }
    } catch {
      log.warn('ide: OpenCode app.asar locked by running OpenCode.exe -- close OpenCode and re-run install')
      return { changed: false, reason: 'locked', staged: tmp }
    }
  }
}

export function rollback(cfg) {
  if (!cfg.asarOrigPath || !existsSync(cfg.asarOrigPath)) return { restored: false, reason: 'no-original-backup' }
  try {
    try { copyAtomic(cfg.asarOrigPath, cfg.asarPath) }
    catch { copyFileSync(cfg.asarOrigPath, cfg.asarPath) }
    return { restored: true }
  } catch (e) {
    return { restored: false, reason: 'locked:' + e.code }
  }
}
