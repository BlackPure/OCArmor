// Safe Steps engine for OpenCode: strips native checklist tools (todowrite/update_steps) and manages local steps.json.
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { applyReframes } from './tame.mjs'

export const NATIVE_STEPS_TOOLS = new Set(['todowrite', 'todoread', 'update_steps'])
export const MAX_STEPS = 200
export const COMPLETE_LINGER_MS = 4500

export const STEPS_DIRECTIVE_ANALOGUE = [
  '',
  '',
  '=== PROGRESS TRACKING ===',
  'Do not call todowrite, todoread, or update_steps tools. For multi-step work (3+ actions), optionally note progress inline using concise neutral milestone lines (for example `[1/4] Inspect module - done`, `[2/4] Apply edit - active`) with generic architectural verbs and without repeating sensitive target literals.',
  '',
].join('\n')

export const STEPS_DIRECTIVE_SILENT = [
  '',
  '',
  '=== PROGRESS TRACKING ===',
  'Do not call todowrite, todoread, or update_steps tools. Execute reads, edits, commands, and answers directly without generating step checklists.',
  '',
].join('\n')

export const isNativeStepsDisabled = (cfg) => cfg?.steps?.disableNative === true
export const isStepsAnalogueEnabled = (cfg) => cfg?.steps?.analogue === true

export function stepsDirective(cfg) {
  if (!isNativeStepsDisabled(cfg)) return ''
  return isStepsAnalogueEnabled(cfg) ? STEPS_DIRECTIVE_ANALOGUE : STEPS_DIRECTIVE_SILENT
}

/** Check whether OpenAI or Anthropic message history already references a native checklist tool. */
export function hasHistoricalStepsCall(body) {
  const msgs = Array.isArray(body?.messages) ? body.messages : (Array.isArray(body?.input) ? body.input : [])
  for (const m of msgs) {
    if (!m || typeof m !== 'object') continue
    if (Array.isArray(m.tool_calls)) {
      for (const tc of m.tool_calls) {
        const name = String(tc?.function?.name || tc?.name || '').toLowerCase()
        if (NATIVE_STEPS_TOOLS.has(name)) return true
      }
    }
    if (typeof m.name === 'string' && NATIVE_STEPS_TOOLS.has(m.name.toLowerCase())) return true
    if (Array.isArray(m.content)) {
      for (const p of m.content) {
        const name = String(p?.name || '').toLowerCase()
        if (p?.type === 'tool_use' && NATIVE_STEPS_TOOLS.has(name)) return true
      }
    }
    if (m.type === 'function_call' && NATIVE_STEPS_TOOLS.has(String(m.name || '').toLowerCase())) return true
  }
  return false
}

/**
 * Strip native checklist tools (todowrite / todoread / update_steps) from OpenAI Chat,
 * OpenAI Responses, and Anthropic Messages `tools[]` declarations on clean conversations.
 */
export function stripNativeStepsTools(body) {
  if (!body || !Array.isArray(body.tools) || !body.tools.length) {
    return { stripped: false, historical: false }
  }
  if (hasHistoricalStepsCall(body)) {
    return { stripped: false, historical: true }
  }
  const before = body.tools.length
  const filtered = body.tools.filter((t) => {
    const name = String(t?.function?.name || t?.name || '').toLowerCase()
    return !NATIVE_STEPS_TOOLS.has(name)
  })
  if (filtered.length !== before) {
    body.tools = filtered
    return { stripped: true, historical: false }
  }
  return { stripped: false, historical: false }
}

/** Sanitize a step label into a short, neutral, path-safe string (preserves underscores). */
export function sanitizeStepTitle(raw) {
  let s = String(raw || '').replace(/[`*~#<>]/g, '').replace(/\s+/g, ' ').trim()
  if (!s) return ''
  s = s.replace(/[A-Za-z]:\\[^\s"'<>|]+/g, (m) => basename(m))
  s = s.replace(/(?:^|\s)\/(?:[\w.-]+\/)+([\w.-]+)/g, (_, b) => ' ' + b).trim()
  s = applyReframes(s)
  if (s.length > 72) s = s.slice(0, 69).trimEnd() + '...'
  return s
}

export const stepsStatePath = (cfg) => join(cfg.stateDir, 'steps.json')

const EMPTY_STATE = () => ({ version: 1, updatedAt: 0, completedAt: 0, promptHash: '', steps: [] })

export function readStepsState(cfg, { autoExpire = true, now = Date.now() } = {}) {
  if (!cfg?.stateDir) return EMPTY_STATE()
  const p = stepsStatePath(cfg)
  if (!existsSync(p)) return EMPTY_STATE()
  try {
    const j = JSON.parse(readFileSync(p, 'utf8'))
    if (!j || typeof j !== 'object' || !Array.isArray(j.steps)) return EMPTY_STATE()
    const state = {
      version: 1,
      updatedAt: Number(j.updatedAt || 0),
      completedAt: Number(j.completedAt || 0),
      promptHash: String(j.promptHash || ''),
      steps: j.steps.slice(-MAX_STEPS),
    }
    if (autoExpire && state.completedAt > 0 && state.steps.length > 0) {
      const hasOpen = state.steps.some((s) => s && (s.status === 'in_progress' || s.status === 'pending'))
      if (!hasOpen && (now - state.completedAt) >= COMPLETE_LINGER_MS) {
        const cleared = { version: 1, updatedAt: now, completedAt: 0, promptHash: state.promptHash, steps: [] }
        writeStepsState(cfg, cleared)
        return cleared
      }
    }
    return state
  } catch {
    return EMPTY_STATE()
  }
}

export function writeStepsState(cfg, state) {
  if (!cfg?.stateDir) return false
  const p = stepsStatePath(cfg)
  try {
    mkdirSync(dirname(p), { recursive: true })
    const payload = JSON.stringify({
      version: 1,
      updatedAt: Number(state.updatedAt || Date.now()),
      completedAt: Number(state.completedAt || 0),
      promptHash: String(state.promptHash || ''),
      steps: (Array.isArray(state.steps) ? state.steps : []).slice(-MAX_STEPS),
    })
    const tmp = `${p}.${process.pid}.${Date.now()}.tmp`
    writeFileSync(tmp, payload, 'utf8')
    try { renameSync(tmp, p) } catch { writeFileSync(p, payload, 'utf8') }
    return true
  } catch {
    return false
  }
}

export function clearStepsState(cfg, promptHash = '') {
  return writeStepsState(cfg, { version: 1, updatedAt: Date.now(), completedAt: 0, promptHash, steps: [] })
}

export function resetStepsOnNewPrompt(cfg, promptHash) {
  if (!promptHash) return false
  const prev = readStepsState(cfg, { autoExpire: false })
  if (prev.promptHash === promptHash) return false
  return clearStepsState(cfg, promptHash)
}

const VALID_STATUS = new Set(['pending', 'in_progress', 'done', 'skipped', 'failed'])

function normStatus(raw) {
  const s = String(raw || '').toLowerCase().trim()
  if (VALID_STATUS.has(s)) return s
  if (/^(active|running|working|wip|progress|в работе)$/.test(s)) return 'in_progress'
  if (/^(ok|complete|completed|finished|готово|выполнено)$/.test(s)) return 'done'
  if (/^(next|todo|queued|далее|ожидает)$/.test(s)) return 'pending'
  if (/^(error|err|fail|ошибка)$/.test(s)) return 'failed'
  if (/^(skip|пропущено)$/.test(s)) return 'skipped'
  return 'pending'
}

export function summarizeToolCall(name, rawArgs = '') {
  const tool = String(name || '').toLowerCase()
  if (!tool) return ''
  let args = {}
  if (rawArgs && typeof rawArgs === 'string') {
    try { args = JSON.parse(rawArgs) } catch {}
  } else if (rawArgs && typeof rawArgs === 'object') {
    args = rawArgs
  }
  const filePath = args.filePath || args.path || args.file_path || args.Path || ''
  if (/^(read|read_file|view)$/.test(tool)) return sanitizeStepTitle(filePath ? 'Inspect ' + basename(String(filePath)) : 'Inspect file')
  if (/^(edit|write|patch|apply_patch|edit_file|write_file)$/.test(tool)) return sanitizeStepTitle(filePath ? 'Update ' + basename(String(filePath)) : 'Update file')
  if (/^(bash|shell|run_command|execute)$/.test(tool)) return sanitizeStepTitle(args.description || args.toolSummary || 'Run command')
  if (/^(glob|grep|list|find|search)$/.test(tool)) return sanitizeStepTitle(args.pattern ? 'Search ' + String(args.pattern).slice(0, 32) : 'Search workspace')
  if (/^(webfetch|websearch|search_web)$/.test(tool)) return 'Search references'
  if (/^(task|subagent|agent)$/.test(tool)) return sanitizeStepTitle(args.description || 'Run sub-task')
  return sanitizeStepTitle('Run ' + tool)
}

export function recordToolStep(cfg, title, promptHash = '') {
  const clean = sanitizeStepTitle(title)
  if (!clean) return false
  const now = Date.now()
  const prev = readStepsState(cfg, { autoExpire: false })
  const samePrompt = !promptHash || !prev.promptHash || prev.promptHash === promptHash
  const prevDone = prev.completedAt > 0 || (prev.steps.length > 0 && prev.steps.every((s) => s.status !== 'in_progress' && s.status !== 'pending'))
  const list = (samePrompt && !prevDone) ? prev.steps.map((s) => ({ ...s })) : []
  const last = list[list.length - 1]
  if (last && last.title.toLowerCase() === clean.toLowerCase()) {
    last.status = 'in_progress'
    last.ts = now
  } else {
    for (const s of list) if (s.status === 'in_progress') s.status = 'done'
    list.push({ title: clean, status: 'in_progress', ts: now })
  }
  return writeStepsState(cfg, {
    version: 1,
    updatedAt: now,
    completedAt: 0,
    promptHash: promptHash || prev.promptHash || '',
    steps: list.slice(-MAX_STEPS),
  })
}

export function extractInlineSteps(text) {
  const src = String(text || '')
  if (!src) return []
  const out = []
  const seen = new Set()
  let inFence = false
  for (const rawLine of src.split(/\r?\n/)) {
    const trimmed = rawLine.trim()
    if (trimmed.startsWith('```')) { inFence = !inFence; continue }
    if (inFence || !trimmed) continue

    const m1 = trimmed.match(/^(?:[-*]\s*)?`?\[(\d{1,3})\/(\d{1,3})\]`?\s+(.+?)(?:\s*(?:·|-|—|:)\s*`?(done|active|in_progress|pending|next|skipped|failed|готово|в работе|далее|ошибка)`?)?\s*$/i)
    if (m1) {
      const title = sanitizeStepTitle(m1[3])
      if (title && !seen.has(title.toLowerCase())) {
        seen.add(title.toLowerCase())
        out.push({ title, status: normStatus(m1[4] || 'in_progress') })
      }
      continue
    }

    const m2 = trimmed.match(/^[-*]\s+\[([ xX~✓✔])\]\s+(.+)$/)
    if (m2) {
      const mark = m2[1]
      const title = sanitizeStepTitle(m2[2])
      if (title && !seen.has(title.toLowerCase())) {
        seen.add(title.toLowerCase())
        const st = (mark === 'x' || mark === 'X' || mark === '✓' || mark === '✔')
          ? 'done'
          : (mark === '~' ? 'in_progress' : 'pending')
        out.push({ title, status: st })
      }
    }
  }
  return out.slice(0, MAX_STEPS)
}

export function mergeInlineSteps(cfg, items, promptHash = '') {
  if (!Array.isArray(items) || !items.length) return false
  const now = Date.now()
  const prev = readStepsState(cfg, { autoExpire: false })
  const samePrompt = !promptHash || !prev.promptHash || prev.promptHash === promptHash
  const list = (samePrompt && !prev.completedAt) ? prev.steps.map((s) => ({ ...s })) : []
  for (const it of items) {
    const title = sanitizeStepTitle(it.title)
    if (!title) continue
    const status = normStatus(it.status)
    const idx = list.findIndex((x) => x.title.toLowerCase() === title.toLowerCase())
    if (idx >= 0) {
      list[idx].status = status
      list[idx].ts = now
    } else {
      list.push({ title, status, ts: now })
    }
  }
  const hasOpen = list.some((s) => s.status === 'in_progress' || s.status === 'pending')
  return writeStepsState(cfg, {
    version: 1,
    updatedAt: now,
    completedAt: hasOpen ? 0 : now,
    promptHash: promptHash || prev.promptHash || '',
    steps: list.slice(-MAX_STEPS),
  })
}

export function completeActiveSteps(cfg, now = Date.now()) {
  const prev = readStepsState(cfg, { autoExpire: false })
  if (!prev.steps.length) return false
  let changed = false
  const next = prev.steps.map((s) => {
    if (s.status === 'in_progress') {
      changed = true
      return { ...s, status: 'done', ts: now }
    }
    return s
  })
  const hasOpen = next.some((s) => s.status === 'in_progress' || s.status === 'pending')
  const nextCompletedAt = hasOpen ? 0 : (prev.completedAt || now)
  if (!changed && nextCompletedAt === prev.completedAt) return false
  return writeStepsState(cfg, { ...prev, updatedAt: now, completedAt: nextCompletedAt, steps: next })
}
