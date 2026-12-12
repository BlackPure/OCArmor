// Strict CLI argument parser for OCArmor.
export const EXIT = { OK: 0, ACTION: 1, FATAL: 2 }

export const USAGE = [
  'OCArmor 1.0.0 — Frosted-Glass Theme, Proxy, Rules & Safe Steps Engine for OpenCode Desktop',
  '',
  'Usage:',
  '  ocarmor <command> [flags]',
  '',
  'Commands:',
  '  status              Show live status of OpenCode, UI patch, routing, rules, freeze, and proxy',
  '  verify              Verify applied layers and proxy health',
  '  doctor              Run full diagnostics and environment checks',
  '  install [--apply]   Apply rules, provider routing, UI theme/badge/steps, and update freeze',
  '  uninstall [--apply] Roll back all OCArmor modifications cleanly',
  '  divert <run|status> Run or inspect local shaping & asset proxy (default :50200)',
  '  selftest            Run isolated zero-mutation self-test',
  '',
  'Flags:',
  '  --apply             Execute mutating changes (otherwise dry-run plan)',
  '  --force             Force reapply / overwrite drifted files',
  '  --json              Emit machine-readable JSON output',
  '  --layer=<list>      Comma-separated layers: rules,routing,ide,freeze',
  '  --port=<n>          Override local proxy port',
  '  --host=<path>       Override OpenCode installation directory',
  '  --version, -v       Show version',
  '  --help, -h          Show this help',
].join('\n')

export class ArgError extends Error {}

const KNOWN_FLAGS = new Set(['apply', 'force', 'json', 'help', 'version', 'h', 'v'])
const KNOWN_OPTS = new Set(['layer', 'port', 'host', 'mode'])

export function parseArgs(argv) {
  const flags = {}
  const opts = {}
  const rest = []
  for (let i = 0; i < argv.length; i++) {
    const a = String(argv[i] || '')
    if (!a.startsWith('-')) { rest.push(a); continue }
    if (a === '-h' || a === '--help') { flags.help = true; continue }
    if (a === '-v' || a === '--version') { flags.version = true; continue }
    if (a.startsWith('--')) {
      const body = a.slice(2)
      const eq = body.indexOf('=')
      if (eq >= 0) {
        const k = body.slice(0, eq)
        const v = body.slice(eq + 1)
        if (!KNOWN_OPTS.has(k)) throw new ArgError('Unknown option: --' + k)
        opts[k] = v
      } else if (KNOWN_FLAGS.has(body)) {
        flags[body] = true
      } else if (KNOWN_OPTS.has(body)) {
        if (i + 1 >= argv.length) throw new ArgError('Missing value for --' + body)
        opts[body] = argv[++i]
      } else {
        throw new ArgError('Unknown flag: --' + body)
      }
      continue
    }
    throw new ArgError('Unknown flag: ' + a)
  }
  return { flags, opts, rest }
}
