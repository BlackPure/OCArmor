// CLI divert subcommand: run, start, stop, restart, status with PID tracking and /__ocarmor_alive verification.
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { join } from 'node:path'
import { ensureDir } from '../util/fs.mjs'
import { log } from '../util/log.mjs'
import { EXIT } from '../util/args.mjs'
import { startDivert } from '../layers/divert.mjs'
import { listening } from '../probe/alive.mjs'

const pidPath = (cfg) => join(cfg.stateDir, 'divert.pid')

function readPid(cfg) {
  try {
    const n = Number(readFileSync(pidPath(cfg), 'utf8').trim())
    return Number.isFinite(n) && n > 0 ? n : 0
  } catch { return 0 }
}

function killPid(pid) {
  if (!pid) return false
  try { process.kill(pid, 'SIGTERM'); return true } catch { return false }
}

async function waitAlive(port, timeoutMs = 6000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/__ocarmor_alive`, { signal: AbortSignal.timeout(700) })
      if (r.ok) return true
    } catch {}
    await new Promise((r) => setTimeout(r, 180))
  }
  return false
}

export async function stopProxy(cfg) {
  const pid = readPid(cfg)
  if (pid) killPid(pid)
  try { rmSync(pidPath(cfg), { force: true }) } catch {}
  await new Promise((r) => setTimeout(r, 350))
  return { stopped: true, pid }
}

export async function startDetachedProxy(cfg, opts = {}) {
  const port = Number(opts.port ?? cfg.divert?.port ?? 50200)
  if (await waitAlive(port, 400)) {
    log.info(`divert: already running on 127.0.0.1:${port}`)
    return { ok: true, already: true, port }
  }
  ensureDir(cfg.stateDir)
  const cli = join(cfg.rootDir, 'bin', 'ocarmor.mjs')
  const child = spawn(process.execPath, [cli, 'divert', 'run', `--port=${port}`], {
    cwd: cfg.rootDir,
    detached: true,
    windowsHide: true,
    stdio: 'ignore',
  })
  child.unref()
  try { writeFileSync(pidPath(cfg), String(child.pid || ''), 'utf8') } catch {}
  const ok = await waitAlive(port, 6000)
  if (ok) log.ok(`divert: listening on 127.0.0.1:${port} (pid ${child.pid})`)
  else log.error(`divert: failed to come up on 127.0.0.1:${port}`)
  return { ok, pid: child.pid, port }
}

export async function run(cfg, { flags = {}, opts = {}, rest = [] } = {}) {
  const sub = rest[0] || 'status'
  const port = Number(opts.port ?? cfg.divert?.port ?? 50200)
  if (sub === 'run') {
    ensureDir(cfg.stateDir)
    try { writeFileSync(pidPath(cfg), String(process.pid), 'utf8') } catch {}
    startDivert(cfg, { port, mode: opts.mode || cfg.divert?.mode })
    return new Promise(() => {})
  }
  if (sub === 'stop') {
    await stopProxy(cfg)
    log.ok('divert: stopped')
    return EXIT.OK
  }
  if (sub === 'start') {
    const r = await startDetachedProxy(cfg, { port })
    return r.ok ? EXIT.OK : EXIT.ACTION
  }
  if (sub === 'restart') {
    await stopProxy(cfg)
    const r = await startDetachedProxy(cfg, { port })
    return r.ok ? EXIT.OK : EXIT.ACTION
  }
  const st = listening(port)
  const alive = st.listening ? await waitAlive(port, 800) : false
  if (flags.json) log.raw(JSON.stringify({ port, listening: st.listening, alive }))
  else log.raw(`proxy 127.0.0.1:${port} ${alive ? 'LIVE' : (st.listening ? 'PORT_BUSY' : 'STOPPED')}`)
  return alive ? EXIT.OK : EXIT.ACTION
}
