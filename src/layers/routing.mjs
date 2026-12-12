// L2 OpenCode provider routing: transparently routes configured OpenCode providers through OCArmor's local proxy
// (http://127.0.0.1:<port>/route/<providerId>) while storing original upstreams for lossless 1-click rollback.
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { atomicWrite, copyAtomic, ensureDir, readJson } from '../util/fs.mjs'
import { log } from '../util/log.mjs'
import { BUILTIN_UPSTREAMS } from '../util/paths.mjs'

export const routesPath = (cfg) => join(cfg.stateDir, 'routes.json')
export const ocConfigPath = (cfg) => join(cfg.opencodeConfigDir, 'opencode.json')
export const ocMirrorPath = (cfg) => join(cfg.opencodeConfigDir, 'config.json')
export const backupPath = (cfg) => join(cfg.stateDir, 'backup', 'opencode.json.orig')

const isLocalRouteUrl = (url, port) => {
  const s = String(url || '')
  return new RegExp(`^http://127\\.0\\.0\\.1:${Number(port)}/route/[^/]+`, 'i').test(s) ||
    /^http:\/\/127\.0\.0\.1:\d+\/route\/[^/]+/i.test(s)
}

export function routeBaseUrl(port, providerId) {
  return `http://127.0.0.1:${Number(port)}/route/${encodeURIComponent(providerId)}`
}

export function readRoutes(cfg) {
  const j = readJson(routesPath(cfg), null)
  return j && typeof j === 'object' ? j : { version: 1, providers: {} }
}

export function reloadOpenCode(cfg) {
  if (!cfg.cliPath || !existsSync(cfg.cliPath)) return { ok: false, why: 'cli-not-found' }
  try {
    execFileSync(cfg.cliPath, ['reload'], { encoding: 'utf8', windowsHide: true, timeout: 8000, stdio: ['ignore', 'pipe', 'pipe'] })
    return { ok: true }
  } catch (e) {
    return { ok: false, why: e.message }
  }
}

export function resolveTargets(cfg, ocData) {
  const wanted = new Set(Array.isArray(cfg.routing?.providers) ? cfg.routing.providers : [])
  const provSection = (ocData && typeof ocData.provider === 'object' && ocData.provider) || {}
  for (const id of Object.keys(provSection)) wanted.add(id)
  return [...wanted]
}

export function status(cfg) {
  if (cfg.routing?.enabled === false) return { layer: 'routing', pending: 0, notes: ['disabled'], routed: 0, total: 0 }
  const oc = readJson(ocConfigPath(cfg), {}) || {}
  const port = Number(cfg.divert?.port || 50200)
  const targets = resolveTargets(cfg, oc)
  const prov = oc.provider || {}
  const missing = []
  let routed = 0
  for (const id of targets) {
    const cur = prov?.[id]?.options?.baseURL || ''
    if (cur === routeBaseUrl(port, id)) routed++
    else missing.push(id)
  }
  return {
    layer: 'routing',
    pending: missing.length,
    notes: missing.length ? ['unrouted:' + missing.join(',')] : ['all-routed'],
    routed,
    total: targets.length,
  }
}

export function install(cfg, { apply = false, reload = true } = {}) {
  if (cfg.routing?.enabled === false) { log.info('routing: disabled in config (noop)'); return { changed: false } }
  const cfgFile = ocConfigPath(cfg)
  const oc = readJson(cfgFile, {}) || {}
  if (!oc.$schema) oc.$schema = 'https://opencode.ai/config.json'
  if (!oc.provider || typeof oc.provider !== 'object') oc.provider = {}

  const port = Number(cfg.divert?.port || 50200)
  const saved = readRoutes(cfg)
  const routes = { version: 1, providers: { ...(saved.providers || {}) } }
  const targets = resolveTargets(cfg, oc)
  let changed = false

  for (const id of targets) {
    const existingEntry = oc.provider[id]
    const hadEntry = Boolean(existingEntry && typeof existingEntry === 'object')
    const curBase = existingEntry?.options?.baseURL

    if (!routes.providers[id]) {
      const upstream = (curBase && !isLocalRouteUrl(curBase, port))
        ? String(curBase).replace(/\/+$/, '')
        : (BUILTIN_UPSTREAMS[id] || '')
      if (!upstream) continue
      routes.providers[id] = {
        upstream,
        syntheticEntry: !hadEntry,
        hadBaseUrl: Boolean(curBase && !isLocalRouteUrl(curBase, port)),
      }
    }

    const wantUrl = routeBaseUrl(port, id)
    if (curBase !== wantUrl) {
      changed = true
      if (!oc.provider[id] || typeof oc.provider[id] !== 'object') oc.provider[id] = {}
      if (!oc.provider[id].options || typeof oc.provider[id].options !== 'object') oc.provider[id].options = {}
      oc.provider[id].options.baseURL = wantUrl
    }
  }

  log.info(`routing: ${Object.keys(routes.providers).length} provider(s) -> 127.0.0.1:${port}/route/<id>`)
  if (!apply) return { changed: false, planned: changed, routes }

  ensureDir(cfg.stateDir)
  ensureDir(cfg.opencodeConfigDir)
  if (existsSync(cfgFile) && !existsSync(backupPath(cfg))) {
    copyAtomic(cfgFile, backupPath(cfg))
  }
  atomicWrite(routesPath(cfg), JSON.stringify(routes, null, 2) + '\n')

  if (changed) {
    const jsonText = JSON.stringify(oc, null, 2) + '\n'
    atomicWrite(cfgFile, jsonText)
    const mirror = ocMirrorPath(cfg)
    if (existsSync(mirror)) atomicWrite(mirror, jsonText)
  }

  const rel = reload ? reloadOpenCode(cfg) : { ok: false, skipped: true }
  return { changed, routed: Object.keys(routes.providers).length, reloaded: rel.ok }
}

export function rollback(cfg, { reload = true } = {}) {
  const cfgFile = ocConfigPath(cfg)
  if (!existsSync(cfgFile)) return { restored: false, reason: 'missing-config' }
  const oc = readJson(cfgFile, {}) || {}
  const saved = readRoutes(cfg)
  const port = Number(cfg.divert?.port || 50200)
  let changed = false

  if (oc.provider && typeof oc.provider === 'object') {
    for (const [id, meta] of Object.entries(saved.providers || {})) {
      const entry = oc.provider[id]
      if (!entry || typeof entry !== 'object') continue
      if (meta.syntheticEntry) {
        const onlyBase = entry.options && Object.keys(entry.options).length === 1 && isLocalRouteUrl(entry.options.baseURL, port)
        const onlyOpts = Object.keys(entry).length === 1 && Boolean(entry.options)
        if (onlyBase && onlyOpts) {
          delete oc.provider[id]
          changed = true
          continue
        }
      }
      if (entry.options && isLocalRouteUrl(entry.options.baseURL, port)) {
        if (meta.hadBaseUrl && meta.upstream) {
          entry.options.baseURL = meta.upstream
        } else {
          delete entry.options.baseURL
          if (!Object.keys(entry.options).length) delete entry.options
          if (!Object.keys(entry).length) delete oc.provider[id]
        }
        changed = true
      }
    }
    // Safety sweep: clean any leftover local /route/ URLs even if routes.json was missing
    for (const [id, entry] of Object.entries(oc.provider)) {
      if (entry?.options?.baseURL && isLocalRouteUrl(entry.options.baseURL, port)) {
        if (BUILTIN_UPSTREAMS[id]) {
          delete entry.options.baseURL
          if (!Object.keys(entry.options).length) delete entry.options
          if (!Object.keys(entry).length) delete oc.provider[id]
          changed = true
        }
      }
    }
  }

  if (changed) {
    const jsonText = JSON.stringify(oc, null, 2) + '\n'
    atomicWrite(cfgFile, jsonText)
    const mirror = ocMirrorPath(cfg)
    if (existsSync(mirror)) atomicWrite(mirror, jsonText)
  }
  const rel = reload ? reloadOpenCode(cfg) : { ok: false, skipped: true }
  return { restored: changed, reloaded: rel.ok }
}
