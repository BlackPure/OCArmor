// Status and diagnostics collector for OCArmor.
import { asarVersion } from '../util/paths.mjs'
import * as rules from '../layers/rules.mjs'
import * as routing from '../layers/routing.mjs'
import * as ide from '../layers/ide.mjs'
import * as update from '../layers/update.mjs'
import { listening, processRunning } from '../probe/alive.mjs'

export function collectStatus(cfg) {
  const reds = []
  const red = (code, detail = '') => reds.push({ code, detail })
  const version = cfg.asarPath ? asarVersion(cfg.asarPath) : null
  const out = {
    host: { root: cfg.hostRoot, version, cli: cfg.cliPath },
    proxy: { port: Number(cfg.divert?.port || 50200), ...listening(cfg.divert?.port || 50200) },
    processes: { app: processRunning('OpenCode.exe').running },
    steps: { disableNative: Boolean(cfg.steps?.disableNative), analogue: Boolean(cfg.steps?.analogue) },
    layers: {},
    reds,
  }

  if (!cfg.hostRoot) red('host-not-found', 'OpenCode Desktop installation not found')
  out.layers.rules = rules.status(cfg)
  out.layers.routing = routing.status(cfg)
  out.layers.ide = ide.status(cfg)
  out.layers.freeze = update.status(cfg)

  if (out.layers.rules.pending) red('rulesPending', out.layers.rules.notes.join(','))
  if (out.layers.routing.pending) red('routingPending', out.layers.routing.notes.join(','))
  if (out.layers.ide.pending) red('idePending', out.layers.ide.notes.join(','))
  if (out.layers.freeze.pending) red('freezePending', out.layers.freeze.notes.join(','))
  if (out.layers.routing.routed > 0 && !out.proxy.listening) {
    red('proxyDown', 'OpenCode providers routed to 127.0.0.1:' + out.proxy.port + ' but OCArmor proxy is not listening')
  }
  return out
}

export function statusLines(s) {
  const L = []
  L.push(`host      ${s.host.root || '(not found)'}  version=${s.host.version || '?'}`)
  L.push(`cli       ${s.host.cli || '(not found)'}`)
  L.push(`proxy     127.0.0.1:${s.proxy.port}  ${s.proxy.listening ? 'LIVE' : 'stopped'}`)
  L.push(`ui(asar)  ${s.layers.ide.applied ? 'PATCHED' : 'stock'}  orig=${s.layers.ide.hasOrig ? 'yes' : 'no'}  unpacked=${s.layers.ide.unpacked ?? '?'}`)
  L.push(`routing   ${s.layers.routing.routed}/${s.layers.routing.total} providers -> local proxy`)
  L.push(`rules     ${s.layers.rules.pending ? 'pending ' + s.layers.rules.notes.join(',') : 'aligned ' + (s.layers.rules.bytes ?? '') + 'B'}`)
  L.push(`steps     native=${s.steps.disableNative ? 'disabled' : 'enabled'}  analogue=${s.steps.analogue ? 'on' : 'off'}`)
  L.push(`updater   ${s.layers.freeze.frozen ? 'frozen' : 'unfrozen'}${s.layers.freeze.hasPristine ? ' (pristine saved)' : ''}`)
  L.push(`process   OpenCode.exe=${s.processes.app ? 'running' : 'stopped'}`)
  if (s.reds.length) {
    L.push('')
    for (const r of s.reds) L.push(`WARN ${r.code}${r.detail ? '  [' + r.detail + ']' : ''}`)
  } else {
    L.push('\nALL GREEN')
  }
  return L
}
