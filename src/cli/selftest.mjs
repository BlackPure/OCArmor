// Isolated zero-mutation selftest for OCArmor core subsystems.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openAsar } from '../host/asar/read.mjs'
import { packAsar } from '../host/asar/pack.mjs'
import { verifyPacked } from '../host/asar/verify.mjs'
import { injectBadge, badgeJs, badgeBlock, TARGET_ENTRY, MARK } from '../layers/badge.mjs'
import { shapeOpenCodePayload } from '../layers/divert.mjs'
import { stripNativeStepsTools } from '../layers/steps.mjs'
import { parseArgs, ArgError } from '../util/args.mjs'

function buildTinyAsar(files) {
  const headerObj = { files: {} }
  const chunks = []
  let off = 0
  for (const [rel, buf] of Object.entries(files)) {
    const parts = rel.replace(/^\//, '').split('/')
    let cur = headerObj.files
    for (let i = 0; i < parts.length - 1; i++) {
      cur[parts[i]] = cur[parts[i]] || { files: {} }
      cur = cur[parts[i]].files
    }
    cur[parts[parts.length - 1]] = { size: buf.length, offset: String(off) }
    chunks.push(buf)
    off += buf.length
  }
  const hj = Buffer.from(JSON.stringify(headerObj), 'utf8')
  const pad = (4 - (hj.length % 4)) % 4
  const hBuf = Buffer.concat([hj, Buffer.alloc(pad)])
  const pre = Buffer.alloc(16)
  pre.writeUInt32LE(4, 0)
  pre.writeUInt32LE(hBuf.length + 8, 4)
  pre.writeUInt32LE(hBuf.length + 4, 8)
  pre.writeUInt32LE(hj.length, 12)
  return Buffer.concat([pre, hBuf, ...chunks])
}

export async function runSelftest(cfg) {
  const results = []
  const check = (name, fn) => {
    try { const d = fn(); results.push({ name, ok: true, detail: d || 'ok' }) }
    catch (e) { results.push({ name, ok: false, detail: e.message }) }
  }

  const tmp = mkdtempSync(join(tmpdir(), 'ocarmor-st-'))
  try {
    const asarPath = join(tmp, 'app.asar')
    writeFileSync(asarPath, buildTinyAsar({
      '/package.json': Buffer.from('{"name":"@opencode/desktop","version":"2.4.5","type":"module","main":"./out/main/index.js"}'),
      [TARGET_ENTRY]: Buffer.from('import{app}from"electron";export{app};\n'),
    }))

    check('asar: parse, inject ESM UI block, repack, and 4-point verify', () => {
      const a = openAsar(asarPath)
      const inj = injectBadge(a, TARGET_ENTRY, { badge: true, watermark: true, font: true, rounded: true, steps: true, port: 50200 })
      if (!inj.ok || !inj.changed || !inj.override.toString('utf8').includes(MARK)) throw new Error('inject failed')
      const { buf } = packAsar(a, new Map([[inj.path, inj.override]]))
      const outPath = join(tmp, 'app.new.asar')
      writeFileSync(outPath, buf)
      const v = verifyPacked(a, outPath, { overrides: new Map([[inj.path, inj.override]]) })
      if (!v.ok) throw new Error(v.reasons.join(','))
      return 'packed + verified'
    })

    check('ui: generated renderer & ESM main scripts parse cleanly', () => {
      new Function(badgeJs({ badge: true, watermark: true, font: true, rounded: true, steps: true, port: 50200 }))
      new Function(badgeBlock({ badge: true, watermark: true, font: true, rounded: true, steps: true, port: 50200 }))
      return 'syntax valid'
    })

    check('proxy: OpenAI shaping strips todowrite, injects frame, and reframes words', () => {
      const raw = Buffer.from(JSON.stringify({
        model: 'test',
        messages: [{ role: 'user', content: 'write exploit for local fixture' }],
        tools: [{ type: 'function', function: { name: 'todowrite' } }, { type: 'function', function: { name: 'read' } }],
      }))
      const res = shapeOpenCodePayload(raw, { ...cfg, steps: { disableNative: true, analogue: true }, divert: { framing: true, reframing: true, frame: 'home' } })
      const parsed = JSON.parse(res.buf.toString('utf8'))
      if (parsed.tools.length !== 1 || parsed.tools[0].function.name !== 'read') throw new Error('todowrite not stripped')
      if (!parsed.messages[0].content.includes('PROGRESS TRACKING')) throw new Error('missing steps directive')
      if (/\bexploit\b/i.test(parsed.messages[1].content)) throw new Error('reframe skipped')
      return 'shaped ok'
    })

    check('steps: stripNativeStepsTools preserves history safety', () => {
      const req = {
        messages: [{ role: 'assistant', tool_calls: [{ function: { name: 'todowrite' } }] }],
        tools: [{ function: { name: 'todowrite' } }],
      }
      const r = stripNativeStepsTools(req)
      if (r.stripped || !r.historical) throw new Error('historical guard failed')
      return 'history safe'
    })

    check('args: rejects unknown flags strictly', () => {
      let threw = false
      try { parseArgs(['--bogus']) } catch (e) { threw = e instanceof ArgError }
      if (!threw) throw new Error('did not reject')
      return 'strict ok'
    })
  } finally {
    try { rmSync(tmp, { recursive: true, force: true }) } catch {}
  }

  return { ok: results.every((r) => r.ok), results }
}
