#!/usr/bin/env node
import { existsSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { loadConfig } from '../src/util/paths.mjs'
import { parseArgs, USAGE, EXIT, ArgError } from '../src/util/args.mjs'
import { log } from '../src/util/log.mjs'
import { collectStatus, statusLines } from '../src/report/status.mjs'
import * as rules from '../src/layers/rules.mjs'
import * as routing from '../src/layers/routing.mjs'
import * as ide from '../src/layers/ide.mjs'
import * as update from '../src/layers/update.mjs'
import { run as runDivert, stopProxy } from '../src/cli/divert.mjs'
import { IS_MAC } from '../src/util/platform.mjs'

async function main(argv) {
  const first = argv[0]
  const cmd = first && !first.startsWith('--') ? first : null
  const { flags, opts, rest } = parseArgs(cmd ? argv.slice(1) : argv)
  if (flags.version) { log.raw('ocarmor 1.0.0'); return EXIT.OK }
  if (!cmd || flags.help) { log.raw(USAGE); return EXIT.OK }

  const cfg = loadConfig({ hostRootOverride: opts.host || null })
  if (opts.port) cfg.divert.port = Number(opts.port)

  const selectedLayers = opts.layer
    ? new Set(String(opts.layer).split(',').map((s) => s.trim().toLowerCase()).filter(Boolean))
    : new Set(['rules', 'routing', 'ide', 'freeze'])

  switch (cmd) {
    case 'status':
    case 'doctor': {
      const s = collectStatus(cfg)
      if (flags.json) log.raw(JSON.stringify(s, null, 2))
      else for (const l of statusLines(s)) log.raw(l)
      return s.reds.length ? EXIT.ACTION : EXIT.OK
    }
    case 'verify': {
      const s = collectStatus(cfg)
      const critical = s.reds.filter((r) => selectedLayers.has(r.code.replace(/Pending$/, '')) || r.code === 'proxyDown' || r.code === 'host-not-found')
      if (flags.json) log.raw(JSON.stringify({ ok: critical.length === 0, reds: critical, status: s }, null, 2))
      else {
        for (const l of statusLines(s)) log.raw(l)
        log.raw(critical.length === 0 ? '\nVERIFY PASS' : '\nVERIFY ACTION NEEDED')
      }
      return critical.length === 0 ? EXIT.OK : EXIT.ACTION
    }
    case 'install': {
      const apply = Boolean(flags.apply)
      let failed = false
      if (selectedLayers.has('rules')) rules.install(cfg, { apply })
      if (selectedLayers.has('routing')) routing.install(cfg, { apply })
      if (selectedLayers.has('ide')) {
        const r = ide.install(cfg, { apply })
        if (apply && r.reason === 'locked') failed = true
        if (apply && r.reason === 'verify-failed') failed = true
      }
      if (selectedLayers.has('freeze')) {
        if (cfg.freeze?.enabled !== false) update.freeze(cfg, { apply })
        else update.unfreeze(cfg, { apply })
      }
      return failed ? EXIT.ACTION : EXIT.OK
    }
    case 'uninstall': {
      const apply = Boolean(flags.apply)
      if (!apply) {
        log.info('uninstall dry-run: pass --apply to revert rules, routing, app.asar, and app-update.yml')
        return EXIT.OK
      }
      if (selectedLayers.has('rules')) { rules.rollback(cfg); log.ok('rules: reverted') }
      if (selectedLayers.has('routing')) { routing.rollback(cfg); log.ok('routing: reverted') }
      if (selectedLayers.has('ide')) {
        const r = ide.rollback(cfg)
        if (r.restored) log.ok('ide: restored stock OpenCode app.asar')
        else log.warn('ide: ' + r.reason)
      }
      if (selectedLayers.has('freeze')) {
        const u = update.unfreeze(cfg, { apply: true })
        if (u.restored) log.ok('freeze: restored stock app-update.yml')
      }
      await stopProxy(cfg)
      return EXIT.OK
    }
    case 'divert':
      return runDivert(cfg, { flags, opts, rest })
    case 'app': {
      const exe = cfg.hostRoot ? join(cfg.hostRoot, IS_MAC ? join('MacOS', 'OpenCode') : 'OpenCode.exe') : ''
      if (!exe || !existsSync(exe)) { log.error('OpenCode executable not found'); return EXIT.ACTION }
      const c = spawn(exe, [], { detached: true, stdio: 'ignore' })
      c.unref()
      log.ok('app: launched ' + exe)
      return EXIT.OK
    }
    case 'selftest': {
      const mod = await import('../src/cli/selftest.mjs')
      const r = await mod.runSelftest(cfg)
      for (const it of r.results) log.raw(`${it.ok ? 'OK  ' : 'FAIL'} ${it.name}${it.detail ? '  ' + it.detail : ''}`)
      log.raw(r.ok ? '\nselftest PASS' : '\nselftest FAIL')
      return r.ok ? EXIT.OK : EXIT.ACTION
    }
    default:
      log.error('Unknown command: ' + cmd)
      log.raw(USAGE)
      return EXIT.FATAL
  }
}

main(process.argv.slice(2))
  .then((code) => { if (typeof code === 'number') process.exitCode = code })
  .catch((e) => {
    if (e instanceof ArgError) { log.error(e.message); log.raw(USAGE); process.exitCode = EXIT.FATAL; return }
    log.error(e?.stack || e?.message || String(e))
    process.exitCode = EXIT.FATAL
  })
