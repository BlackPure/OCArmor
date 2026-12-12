// L3 OpenCode Desktop UI layer: frosted midnight theme (--v2-*), Antigravity 2.39 1:1 skin preset, Comfortaa UI font, pixel-aligned Win10 rounded corners + 8-edge resize, frosted OCArmor pill, and top-right draggable Steps widget (v2).
import { readEntry } from '../host/asar/read.mjs'

export const MARK = '/* ocarmor-ui v2 */'
export const OLD_MARKS = ['/* ocarmor-ui v1 */', MARK]
export const TEXT = 'OCArmor'
export const SOURCE = 'https://github.com/BlackPure/OCArmor'
export const TARGET_ENTRY = '/out/main/index.js'

const AG_CHEVRON_MINI_URI = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none">' +
  '<path d="M12 2.8C9.8 2.8 8.3 4.8 6.4 10.6C4.7 15.8 3.6 19.6 3.1 21.2H7.2C8.3 18 9.6 15.1 12 15.1C14.4 15.1 15.7 18 16.8 21.2H20.9C20.4 19.6 19.3 15.8 17.6 10.6C15.7 4.8 14.2 2.8 12 2.8Z" fill="#dce8ff"/>' +
  '</svg>'
)

const AG_CHEVRON_WATERMARK_URI = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none">' +
  '<defs><linearGradient id="agm" x1="16" y1="8" x2="48" y2="56" gradientUnits="userSpaceOnUse">' +
  '<stop offset="0%" stop-color="#93b7ff" stop-opacity="0.28"/><stop offset="100%" stop-color="#ae9aff" stop-opacity="0.10"/>' +
  '</linearGradient></defs>' +
  '<path d="M32 8C26.2 8 22.3 13.4 17.2 28.8C12.7 42.3 9.8 52.3 8.4 56H19.4C22.4 47.7 25.8 40 32 40C38.2 40 41.6 47.7 44.6 56H55.6C54.2 52.3 51.3 42.3 46.8 28.8C41.7 13.4 37.8 8 32 8Z" fill="url(#agm)"/>' +
  '</svg>'
)

export function badgeOptsFrom(cfg) {
  const w = cfg?.watermark || {}
  return {
    badge: cfg?.badge?.enabled !== false,
    watermark: w.enabled !== false,
    bg: typeof w.bg === 'string' && w.bg.trim() ? w.bg.trim() : '#0b1020',
    font: w.font !== false,
    rounded: w.rounded !== false,
    steps: cfg?.steps?.analogue === true,
    antigravitySkin: w.antigravitySkin !== false,
    port: Number(cfg?.divert?.port || 50200),
  }
}

export function badgeCfgSig(opts = {}) {
  const bd = opts.badge !== false ? 1 : 0
  const wm = opts.watermark !== false ? 1 : 0
  const bg = typeof opts.bg === 'string' && opts.bg.trim() ? opts.bg.trim() : '#0b1020'
  const font = opts.font !== false ? 1 : 0
  const rounded = opts.rounded !== false ? 1 : 0
  const steps = opts.steps === true ? 1 : 0
  const ag = opts.antigravitySkin !== false ? 1 : 0
  const port = Number(opts.port || 50200)
  return `/* ocarmor-ui-cfg:bd=${bd};wm=${wm};bg=${bg};font=${font};rnd=${rounded};steps=${steps};ag=${ag};port=${port} */`
}

export const badgeJs = ({
  badge = true, watermark = true, bg = '#0b1020', font = true, rounded = true, steps = true, antigravitySkin = true, port = 50200,
} = {}) => {
  const bgHex = typeof bg === 'string' && bg.trim() ? bg.trim() : '#0b1020'
  const fontPort = Number(port || 50200)

  const fontCss = font
    ? [
      `@font-face{font-family:'OCArmor Comfortaa';font-style:normal;font-weight:400;font-display:swap;src:local('Comfortaa'),url('http://127.0.0.1:${fontPort}/__ocarmor_font/Comfortaa-Regular.ttf') format('truetype')}`,
      `@font-face{font-family:'OCArmor Comfortaa';font-style:normal;font-weight:500;font-display:swap;src:local('Comfortaa Medium'),local('Comfortaa'),url('http://127.0.0.1:${fontPort}/__ocarmor_font/Comfortaa-SemiBold.ttf') format('truetype')}`,
      `@font-face{font-family:'OCArmor Comfortaa';font-style:normal;font-weight:600;font-display:swap;src:local('Comfortaa SemiBold'),local('Comfortaa'),url('http://127.0.0.1:${fontPort}/__ocarmor_font/Comfortaa-SemiBold.ttf') format('truetype')}`,
      `@font-face{font-family:'OCArmor Comfortaa';font-style:normal;font-weight:700;font-display:swap;src:local('Comfortaa Bold'),local('Comfortaa'),url('http://127.0.0.1:${fontPort}/__ocarmor_font/Comfortaa-Bold.ttf') format('truetype')}`,
      `:root,html{--v2-font-family-sans:'OCArmor Comfortaa','Comfortaa',system-ui,"Segoe UI",sans-serif!important;--font-family-sans:'OCArmor Comfortaa','Comfortaa',system-ui,"Segoe UI",sans-serif!important}`,
      `html,body,button,input,textarea,select,#ocarmor-badge,#ocarmor-steps-card{font-family:'OCArmor Comfortaa','Comfortaa',system-ui,"Segoe UI",sans-serif!important}`,
      `code,pre,kbd,samp,code *,pre *,[data-component="code"],[data-component="code"] *,[data-component="markdown-code"],[data-component="markdown-code"] *,[data-component="diff"],[data-component="diff"] *,[data-component="bash-output"],[data-component="bash-output"] *,.monaco-editor,.monaco-editor *,.xterm,.xterm *,.cm-editor,.cm-editor *,[class*="font-mono"],[class*="monospace"]{font-family:var(--v2-font-family-code,var(--font-family-mono,"Cascadia Code","JetBrains Mono",Consolas,ui-monospace,SFMono-Regular,Menlo,monospace))!important}`,
    ].join('')
    : ''

  const themeCss = watermark
    ? [
      ':root,html,[data-theme],[data-color-scheme="dark"]{',
      `--v2-background-bg-deep:#080d1a!important;--v2-background-bg-base:${bgHex}!important;`,
      '--v2-background-bg-layer-01:rgba(14,21,42,.86)!important;--v2-background-bg-layer-02:rgba(18,27,52,.78)!important;',
      '--v2-background-bg-layer-03:rgba(24,35,66,.76)!important;--v2-background-bg-layer-04:rgba(31,45,84,.72)!important;',
      '--v2-background-bg-accent:#7da6ff!important;--v2-background-bg-button-neutral:rgba(147,183,255,.12)!important;',
      '--v2-background-bg-contrast:#edf3ff!important;',
      '--v2-border-border-muted:rgba(147,183,255,.10)!important;--v2-border-border-base:rgba(147,183,255,.16)!important;',
      '--v2-border-border-strong:rgba(147,183,255,.28)!important;--v2-border-border-focus:rgba(174,154,255,.65)!important;',
      '--v2-text-text-base:#e8f0ff!important;--v2-text-text-muted:#8ea6d1!important;--v2-text-text-faint:#6379a3!important;',
      '--v2-text-text-contrast:#090e1c!important;--v2-text-text-accent:#9bc0ff!important;--v2-text-text-accent-hover:#c2d7ff!important;',
      '--v2-icon-icon-base:#d2e0fb!important;--v2-icon-icon-muted:#849bc7!important;--v2-icon-icon-accent:#93b7ff!important;',
      `--background-base:${bgHex}!important;--background-strong:#0d1326!important;--background-stronger:#080d1a!important;--background-weak:rgba(16,24,46,.82)!important;`,
      '--surface-base:rgba(14,21,42,.84)!important;--surface-base-hover:rgba(147,183,255,.10)!important;',
      '--surface-raised-base:rgba(20,30,58,.78)!important;--surface-raised-base-hover:rgba(30,44,82,.82)!important;',
      '--surface-float-base:rgba(16,24,46,.88)!important;--surface-inset-base:rgba(9,14,28,.82)!important;',
      '--surface-interactive-base:rgba(125,166,255,.22)!important;--surface-interactive-weak:rgba(125,166,255,.12)!important;',
      '--border-base:rgba(147,183,255,.18)!important;--border-weak-base:rgba(147,183,255,.12)!important;--border-weaker-base:rgba(147,183,255,.08)!important;',
      '--border-strong-base:rgba(147,183,255,.30)!important;--border-focus:rgba(174,154,255,.65)!important;',
      '--text-strong:#f0f5ff!important;--text-base:#d5e2fb!important;--text-weak:#8ea6d1!important;--text-weaker:#6177a1!important;',
      `background:${bgHex}!important;color-scheme:dark!important}`,
      `body{background:${bgHex}!important}`,
      'body::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;',
      'background:radial-gradient(640px circle at 14% 12%,rgba(125,166,255,.13),transparent 60%),',
      'radial-gradient(560px circle at 88% 82%,rgba(242,166,200,.10),transparent 62%),',
      'radial-gradient(520px circle at 58% 22%,rgba(174,154,255,.09),transparent 60%)}',
      '[data-component="dock-prompt"],[data-component="card"],[data-component="dialog-v2"],[data-component="menu-v2-content"],[data-component="context-menu-content"]{',
      'backdrop-filter:blur(16px) saturate(145%)!important;-webkit-backdrop-filter:blur(16px) saturate(145%)!important}',
    ].join('')
    : ''

  const stepsCss = steps
    ? [
      '@keyframes ocPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.45;transform:scale(.82)}}',
      '#ocarmor-steps-card{position:fixed;top:50px;right:16px;width:268px;max-width:calc(100vw - 32px);z-index:2147482999;-webkit-app-region:no-drag;',
      'border-radius:14px;background:rgba(14,21,42,.88);backdrop-filter:blur(16px) saturate(145%);-webkit-backdrop-filter:blur(16px) saturate(145%);',
      'border:1px solid rgba(147,183,255,.28);box-shadow:0 10px 28px rgba(4,8,20,.52),inset 0 1px 0 rgba(255,255,255,.12);',
      'color:#e8f0ff;font-size:11.5px;line-height:1.35;overflow:hidden;display:none}',
      '#ocarmor-steps-card.oc-show{display:block}',
      '#ocarmor-steps-card.oc-dragging{opacity:.95;border-color:rgba(174,154,255,.6);box-shadow:0 14px 36px rgba(4,8,20,.68)}',
      '#ocarmor-steps-card.oc-all-done{border-color:rgba(126,224,184,.42)}',
      '#ocarmor-steps-card.oc-all-done #ocarmor-steps-dot{background:#7ee0b8!important;box-shadow:0 0 8px rgba(126,224,184,.85)}',
      '#ocarmor-steps-head{display:flex;align-items:center;gap:7px;padding:7px 10px;cursor:grab;user-select:none;touch-action:none;',
      'border-bottom:1px solid rgba(147,183,255,.14);background:rgba(147,183,255,.06)}',
      '#ocarmor-steps-card.oc-dragging #ocarmor-steps-head{cursor:grabbing}',
      '#ocarmor-steps-card.oc-collapsed #ocarmor-steps-head{border-bottom:none}',
      '#ocarmor-steps-title{flex:1;font-weight:700;font-size:11px;letter-spacing:.25px;color:#dce8ff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#ocarmor-steps-head .oc-sbtn{background:transparent;border:none;color:#93acd8;cursor:pointer;padding:1px 5px;border-radius:6px;font-size:11px;line-height:1.2}',
      '#ocarmor-steps-head .oc-sbtn:hover{background:rgba(147,183,255,.16);color:#fff}',
      '#ocarmor-steps-list{list-style:none;margin:0;padding:6px 10px 8px;max-height:260px;overflow-y:auto;display:flex;flex-direction:column;gap:4px;scrollbar-width:thin;scrollbar-color:rgba(147,183,255,.32) transparent}',
      '#ocarmor-steps-list::-webkit-scrollbar{width:5px}',
      '#ocarmor-steps-list::-webkit-scrollbar-thumb{background:rgba(147,183,255,.3);border-radius:4px}',
      '#ocarmor-steps-card.oc-collapsed #ocarmor-steps-list{display:none}',
      '.oc-step-item{display:flex;align-items:center;gap:7px;min-height:18px}',
      '.oc-step-ic{width:13px;height:13px;flex:0 0 13px;display:inline-flex;align-items:center;justify-content:center;font-size:10px;font-weight:700}',
      '.oc-step-ic.st-done{color:#7ee0b8}',
      '.oc-step-ic.st-in_progress::before{content:"";width:7px;height:7px;border-radius:50%;background:#7da6ff;box-shadow:0 0 8px rgba(125,166,255,.95);animation:ocPulse 1.3s ease-in-out infinite}',
      '.oc-step-ic.st-pending::before{content:"";width:6px;height:6px;border-radius:50%;border:1.5px solid rgba(147,183,255,.45)}',
      '.oc-step-ic.st-failed{color:#f28ba8}',
      '.oc-step-ic.st-skipped{color:#7f93b8}',
      '.oc-step-txt{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#d6e3fc}',
      '.oc-step-item.st-done .oc-step-txt{color:#8fa6cf}',
      '.oc-step-item.st-in_progress .oc-step-txt{color:#f5f8ff;font-weight:600}',
    ].join('')
    : ''

  const agSkinCss = antigravitySkin
    ? [
      'aside#vertical-tabs-sidebar,[data-slot=vertical-tabs-mount],[data-slot=vertical-tabs-peek-surface]{background:#080d1b!important;border-right:none!important}',
      '[data-slot=navigation-new-session-row]>* ,[data-action=mobile-tabs-new-session]{border-radius:10px!important;background:rgba(147,183,255,.12)!important;',
      'border:1px solid rgba(147,183,255,.18)!important;color:#edf3ff!important;font-weight:500!important;transition:background .16s ease,border-color .16s ease!important}',
      '[data-slot=navigation-new-session-row]>*:hover,[data-action=mobile-tabs-new-session]:hover{background:rgba(147,183,255,.20)!important;border-color:rgba(147,183,255,.32)!important}',
      '[data-slot=navigation-row]{border-radius:9px!important;transition:background .14s ease!important}',
      '[data-slot=navigation-row][data-selected]{background:rgba(125,166,255,.14)!important;box-shadow:inset 2px 0 0 #93b7ff!important}',
      '[data-component=logo-mark]{width:18px!important;height:18px!important;background:center/contain no-repeat url("' + AG_CHEVRON_MINI_URI + '")!important}',
      '[data-component=logo-mark]>*{opacity:0!important;pointer-events:none!important}',
      '[data-component=logo-splash]{background:center/contain no-repeat url("' + AG_CHEVRON_WATERMARK_URI + '")!important}',
      '[data-component=logo-splash]>*{opacity:0!important;pointer-events:none!important}',
      '[data-component=new-session]{border-radius:14px!important;background:rgba(12,17,34,.92)!important;border:1px solid rgba(147,183,255,.14)!important;box-shadow:none!important}',
      '[data-component=new-session]>div:first-child{inset:0!important;top:0!important;bottom:0!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:flex-end!important;padding:24px 28px 30px!important}',
      '[data-component=new-session]>div:first-child>div{width:100%!important;max-width:780px!important;height:100%!important;display:flex!important;flex-direction:column!important;justify-content:flex-end!important}',
      '[data-component=new-session-wordmark]{margin:auto 0!important;display:flex!important;align-items:center!important;justify-content:center!important;padding-bottom:24px!important}',
      '[data-slot=wordmark-box]{width:56px!important;height:56px!important;aspect-ratio:1/1!important;margin:0 auto!important;background:center/contain no-repeat url("' + AG_CHEVRON_WATERMARK_URI + '")!important}',
      '[data-slot=wordmark-flat],[data-slot=wordmark-lodger]{opacity:0!important;pointer-events:none!important}',
      '[data-component=new-session-tip]{display:none!important}',
      '[data-slot=new-session-composer]{border-radius:18px!important;padding:2px!important;gap:0!important;overflow:hidden!important;',
      'background:linear-gradient(125deg,rgba(132,174,255,.26) 0%,rgba(174,154,255,.18) 52%,rgba(242,166,200,.24) 100%)!important;',
      'border:1px solid rgba(147,183,255,.28)!important;box-shadow:0 12px 36px rgba(4,8,20,.56),inset 0 1px 0 rgba(255,255,255,.16)!important;',
      'backdrop-filter:blur(20px) saturate(145%)!important;-webkit-backdrop-filter:blur(20px) saturate(145%)!important}',
      '[data-slot=new-session-composer]>div:first-child:not(:has(form[data-component=composer])){padding:4px 10px!important;background:transparent!important}',
      '[data-slot=new-session-composer] form[data-component=composer]{border-radius:15px!important;background:rgba(14,20,40,.92)!important;border-top:1px solid rgba(147,183,255,.18)!important;box-shadow:none!important}',
      '[data-component=session-composer-dock] form[data-component=composer]{border-radius:18px!important;',
      'background:linear-gradient(180deg,rgba(147,183,255,.11) 0%,rgba(14,20,40,.92) 22%)!important;',
      'border:1px solid rgba(147,183,255,.28)!important;box-shadow:0 10px 32px rgba(4,8,20,.52),inset 0 1px 0 rgba(255,255,255,.14)!important;',
      'backdrop-filter:blur(18px) saturate(145%)!important;-webkit-backdrop-filter:blur(18px) saturate(145%)!important}',
      '[data-action=composer-submit]{border-radius:9999px!important;width:30px!important;height:30px!important;background:#edf3ff!important;color:#090e1c!important;box-shadow:0 2px 10px rgba(147,183,255,.30)!important;transition:transform .14s ease,opacity .14s ease!important}',
      '[data-action=composer-submit]:hover:not(:disabled){transform:scale(1.04);background:#ffffff!important}',
      '[data-action=composer-submit]:disabled{opacity:.40!important;background:rgba(147,183,255,.26)!important;color:#dbe6ff!important}',
      '[data-component=user-message] [data-slot=user-message-body]{background:rgba(20,30,58,.82)!important;border:1px solid rgba(147,183,255,.22)!important;border-radius:16px!important;padding:10px 15px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.08)!important}',
      '[data-component=reasoning-part]{background:rgba(147,183,255,.05)!important;border:1px solid rgba(147,183,255,.12)!important;border-radius:12px!important;padding:4px 10px!important}',
      '[data-slot=session-chat-panel]>div:first-child{border-radius:14px!important}',
    ].join('')
    : ''

  return `(() => {
  const V = 2
  const BD = ${badge ? 'true' : 'false'}
  const RND = ${rounded ? 'true' : 'false'}
  const STEPS_ON = ${steps ? 'true' : 'false'}
  const AG_SKIN = ${antigravitySkin ? 'true' : 'false'}
  const STEPS_URL = ${JSON.stringify('http://127.0.0.1:' + fontPort + '/__ocarmor_steps')}
  const REPO_URL = ${JSON.stringify(SOURCE)}

  const ensureStyles = () => {
    try {
      let st = document.getElementById('ocarmor-ui-style')
      if (!st) {
        st = document.createElement('style')
        st.id = 'ocarmor-ui-style'
        document.documentElement.appendChild(st)
      }
      st.textContent = [
        '#ocarmor-badge{display:inline-flex;align-items:center;gap:6px;padding:3px 11px;border-radius:999px;-webkit-app-region:no-drag;',
        'background:rgba(15,23,44,.84);backdrop-filter:blur(14px) saturate(140%);-webkit-backdrop-filter:blur(14px) saturate(140%);',
        'color:#ecf2ff;border:1px solid rgba(147,183,255,.36);',
        'font:700 11px/1.4 system-ui,"Segoe UI",sans-serif;letter-spacing:.35px;cursor:pointer;user-select:none;',
        'box-shadow:0 3px 12px rgba(4,8,20,.38),inset 0 1px 0 rgba(255,255,255,.15);',
        'transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease}',
        '#ocarmor-badge:hover{transform:translateY(-1px);border-color:rgba(194,180,255,.68);box-shadow:0 4px 16px rgba(125,166,255,.28)}',
        '#ocarmor-badge .oc-dot{width:6px;height:6px;border-radius:50%;background:linear-gradient(135deg,#7da6ff,#ae9aff,#f2a6c8);box-shadow:0 0 7px rgba(147,183,255,.85)}',
        '#ocarmor-win-frame{position:fixed;inset:var(--oc-frame-top,0px) 0 0 0;pointer-events:none;z-index:2147483000;border-radius:16px;',
        'border:1px solid rgba(72,96,152,.30);box-shadow:none}',
        '#ocarmor-resize-layer{position:fixed;inset:0;pointer-events:none;z-index:2147483002}',
        '.oc-rsz{position:fixed;pointer-events:auto;background:transparent;-webkit-app-region:no-drag}',
        '.oc-rsz-n{top:var(--oc-frame-top,0px);left:12px;right:12px;height:4px;cursor:ns-resize}',
        '.oc-rsz-s{bottom:0;left:12px;right:12px;height:6px;cursor:ns-resize}',
        '.oc-rsz-w{left:0;top:12px;bottom:12px;width:6px;cursor:ew-resize}',
        '.oc-rsz-e{right:0;top:12px;bottom:12px;width:6px;cursor:ew-resize}',
        '.oc-rsz-nw{top:var(--oc-frame-top,0px);left:0;width:10px;height:10px;cursor:nwse-resize}',
        '.oc-rsz-ne{top:var(--oc-frame-top,0px);right:0;width:9px;height:9px;cursor:nesw-resize}',
        '.oc-rsz-sw{bottom:0;left:0;width:12px;height:12px;cursor:nesw-resize}',
        '.oc-rsz-se{bottom:0;right:0;width:12px;height:12px;cursor:nwse-resize}',
        ${JSON.stringify(themeCss)},
        ${JSON.stringify(agSkinCss)},
        ${JSON.stringify(fontCss)},
        ${JSON.stringify(stepsCss)}
      ].join('')
    } catch (e) {}
  }

  const ensureResizeHandles = (show) => {
    try {
      let layer = document.getElementById('ocarmor-resize-layer')
      const isWin10 = document.documentElement.dataset.ocWin10 === '1'
      if (!show || !RND || !isWin10) { if (layer) layer.remove(); return }
      if (layer) return
      layer = document.createElement('div')
      layer.id = 'ocarmor-resize-layer'
      const stopRsz = () => {
        if (!window.__ocRszActive) return
        window.__ocRszActive = false
        try { console.debug('__OCARMOR_RSZ__:stop') } catch {}
      }
      if (!window.__ocRszGlobal) {
        window.__ocRszGlobal = 1
        window.addEventListener('blur', stopRsz)
        window.addEventListener('keydown', (e) => { if (e.key === 'Escape') stopRsz() })
      }
      for (const dir of ['n', 's', 'w', 'e', 'nw', 'ne', 'sw', 'se']) {
        const h = document.createElement('div')
        h.className = 'oc-rsz oc-rsz-' + dir
        h.addEventListener('pointerdown', (e) => {
          if (e.button !== 0) return
          e.preventDefault()
          e.stopPropagation()
          try { h.setPointerCapture(e.pointerId) } catch {}
          window.__ocRszActive = true
          try { console.debug('__OCARMOR_RSZ__:start:' + dir) } catch {}
        })
        h.addEventListener('pointerup', (e) => {
          try { if (h.hasPointerCapture(e.pointerId)) h.releasePointerCapture(e.pointerId) } catch {}
          stopRsz()
        })
        h.addEventListener('pointercancel', stopRsz)
        h.addEventListener('lostpointercapture', stopRsz)
        layer.appendChild(h)
      }
      document.documentElement.appendChild(layer)
    } catch (e) {}
  }

  const ensureWinFrame = () => {
    try {
      let f = document.getElementById('ocarmor-win-frame')
      const maxed = Math.abs(window.outerWidth - screen.availWidth) <= 6 && Math.abs(window.outerHeight - screen.availHeight) <= 6
      if (!RND || maxed) {
        if (f) f.remove()
        ensureResizeHandles(false)
        return
      }
      if (!f) {
        f = document.createElement('div')
        f.id = 'ocarmor-win-frame'
        document.documentElement.appendChild(f)
      }
      ensureResizeHandles(true)
    } catch (e) {}
  }

  const clampStepsCard = (card) => {
    try {
      if (!card || !card.dataset.customPos) return
      const r = card.getBoundingClientRect()
      const w = r.width || 268
      const h = r.height || 44
      const curL = parseFloat(card.style.left)
      const curT = parseFloat(card.style.top)
      if (!Number.isFinite(curL) || !Number.isFinite(curT)) return
      const left = Math.max(8, Math.min(curL, Math.max(8, innerWidth - w - 8)))
      const top = Math.max(44, Math.min(curT, Math.max(44, innerHeight - h - 8)))
      card.style.left = Math.round(left) + 'px'
      card.style.top = Math.round(top) + 'px'
      card.style.right = 'auto'
      card.style.bottom = 'auto'
    } catch (e) {}
  }

  const ensureStepsWidget = () => {
    try {
      let card = document.getElementById('ocarmor-steps-card')
      if (!STEPS_ON) { if (card) card.remove(); return }
      if (!card) {
        card = document.createElement('div')
        card.id = 'ocarmor-steps-card'
        const head = document.createElement('div')
        head.id = 'ocarmor-steps-head'
        head.title = 'Drag to move · Double-click to reset position'
        const dot = document.createElement('span')
        dot.id = 'ocarmor-steps-dot'
        dot.className = 'oc-dot'
        dot.style.cssText = 'width:6px;height:6px;border-radius:50%;background:linear-gradient(135deg,#7da6ff,#ae9aff,#f2a6c8);flex:0 0 6px'
        const title = document.createElement('span')
        title.id = 'ocarmor-steps-title'
        title.textContent = 'Steps'
        const toggleBtn = document.createElement('button')
        toggleBtn.className = 'oc-sbtn'
        toggleBtn.type = 'button'
        toggleBtn.textContent = '▾'
        const clearBtn = document.createElement('button')
        clearBtn.className = 'oc-sbtn'
        clearBtn.type = 'button'
        clearBtn.textContent = '×'
        const list = document.createElement('ul')
        list.id = 'ocarmor-steps-list'
        head.append(dot, title, toggleBtn, clearBtn)
        card.append(head, list)

        const applySavedPos = () => {
          try {
            const raw = localStorage.getItem('ocarmor-steps-pos')
            if (!raw) return
            const p = JSON.parse(raw)
            if (p && Number.isFinite(p.left) && Number.isFinite(p.top)) {
              card.dataset.customPos = '1'
              card.style.left = Math.round(p.left) + 'px'
              card.style.top = Math.round(p.top) + 'px'
              card.style.right = 'auto'
              card.style.bottom = 'auto'
              clampStepsCard(card)
            }
          } catch {}
        }

        const toggle = () => {
          const collapsed = card.classList.toggle('oc-collapsed')
          toggleBtn.textContent = collapsed ? '▴' : '▾'
        }
        toggleBtn.onclick = (e) => { e.stopPropagation(); toggle() }
        clearBtn.onclick = (e) => {
          e.stopPropagation()
          card.dataset.dismissedAt = String(window.__ocarmorStepsLastTs || Date.now())
          card.classList.remove('oc-show')
          try { fetch(STEPS_URL + '/clear', { method: 'POST' }).catch(() => {}) } catch {}
        }
        head.ondblclick = (e) => {
          if (e.target === clearBtn || e.target === toggleBtn) return
          delete card.dataset.customPos
          card.style.left = ''
          card.style.top = ''
          card.style.right = ''
          card.style.bottom = ''
          try { localStorage.removeItem('ocarmor-steps-pos') } catch {}
        }

        let drag = null
        head.addEventListener('pointerdown', (e) => {
          if (e.button !== 0 || e.target === clearBtn || e.target === toggleBtn) return
          const r = card.getBoundingClientRect()
          drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top, moved: false }
          try { head.setPointerCapture(e.pointerId) } catch {}
        })
        head.addEventListener('pointermove', (e) => {
          if (!drag || e.pointerId !== drag.id) return
          const dx = e.clientX - drag.sx
          const dy = e.clientY - drag.sy
          if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 4) return
          drag.moved = true
          card.classList.add('oc-dragging')
          card.dataset.customPos = '1'
          const r = card.getBoundingClientRect()
          const left = Math.max(8, Math.min(drag.ox + dx, Math.max(8, innerWidth - (r.width || 268) - 8)))
          const top = Math.max(44, Math.min(drag.oy + dy, Math.max(44, innerHeight - (r.height || 44) - 8)))
          card.style.left = Math.round(left) + 'px'
          card.style.top = Math.round(top) + 'px'
          card.style.right = 'auto'
          card.style.bottom = 'auto'
        })
        const endDrag = (e) => {
          if (!drag || (e && e.pointerId !== undefined && e.pointerId !== drag.id)) return
          const wasMoved = drag.moved
          const pid = drag.id
          drag = null
          card.classList.remove('oc-dragging')
          try { if (head.hasPointerCapture(pid)) head.releasePointerCapture(pid) } catch {}
          if (wasMoved) {
            try {
              const l = parseFloat(card.style.left), t = parseFloat(card.style.top)
              if (Number.isFinite(l) && Number.isFinite(t)) localStorage.setItem('ocarmor-steps-pos', JSON.stringify({ left: Math.round(l), top: Math.round(t) }))
            } catch {}
          } else if (e && e.type === 'pointerup') {
            toggle()
          }
        }
        head.addEventListener('pointerup', endDrag)
        head.addEventListener('pointercancel', endDrag)
        head.addEventListener('lostpointercapture', endDrag)

        document.documentElement.appendChild(card)
        applySavedPos()
      }
      clampStepsCard(card)
      if (!window.__ocarmorStepsPoll) {
        window.__ocarmorStepsPoll = 1
        const renderSteps = (data) => {
          const c = document.getElementById('ocarmor-steps-card')
          if (!c) return
          const items = Array.isArray(data && data.steps) ? data.steps : []
          const ts = Number((data && data.updatedAt) || 0)
          window.__ocarmorStepsLastTs = ts
          const dismissedAt = Number(c.dataset.dismissedAt || 0)
          if (!data || data.enabled === false || !items.length) {
            c.classList.remove('oc-show', 'oc-all-done')
            c.dataset.sig = ''
            delete c.dataset.dismissedAt
            return
          }
          if (dismissedAt && ts <= dismissedAt) {
            c.classList.remove('oc-show')
            return
          }
          const sig = ts + ':' + items.length + ':' + items.map((x) => x.status).join(',')
          if (c.dataset.sig === sig) { c.classList.add('oc-show'); return }
          c.dataset.sig = sig
          const doneN = items.filter((x) => x.status === 'done').length
          const allDone = doneN === items.length && items.length > 0
          c.classList.toggle('oc-all-done', allDone)
          const ttl = document.getElementById('ocarmor-steps-title')
          if (ttl) ttl.textContent = allDone ? ('Steps · ' + doneN + '/' + items.length + ' ✓') : ('Steps · ' + doneN + '/' + items.length)
          const ul = document.getElementById('ocarmor-steps-list')
          if (ul) {
            ul.textContent = ''
            for (const it of items) {
              const li = document.createElement('li')
              const st = String(it.status || 'pending')
              li.className = 'oc-step-item st-' + st
              const ic = document.createElement('span')
              ic.className = 'oc-step-ic st-' + st
              if (st === 'done') ic.textContent = '✓'
              else if (st === 'failed') ic.textContent = '×'
              else if (st === 'skipped') ic.textContent = '–'
              const tx = document.createElement('span')
              tx.className = 'oc-step-txt'
              tx.textContent = String(it.title || '')
              tx.title = tx.textContent
              li.append(ic, tx)
              ul.appendChild(li)
            }
            ul.scrollTop = ul.scrollHeight
          }
          c.classList.add('oc-show')
        }
        const poll = () => {
          if (document.visibilityState === 'hidden') return
          try {
            fetch(STEPS_URL, { cache: 'no-store' })
              .then((r) => (r.ok ? r.json() : null))
              .then((d) => { if (d) renderSteps(d) })
              .catch(() => {})
          } catch {}
        }
        poll()
        setInterval(poll, 1500)
      }
    } catch (e) {}
  }

  ensureStyles()
  ensureWinFrame()
  ensureStepsWidget()

  const existBadge = document.getElementById('ocarmor-badge')
  if (!BD) {
    if (existBadge) existBadge.remove()
  } else if (!existBadge || window.__ocarmorUiV !== V) {
    const d = existBadge || document.createElement('div')
    d.id = 'ocarmor-badge'
    d.innerHTML = '<span class="oc-dot"></span><span>${TEXT}</span>'
    d.title = 'OCArmor Active · Frosted OpenCode Engine'
    Object.assign(d.style, { position: 'fixed', left: '14px', bottom: '12px', zIndex: '2147483001' })
    d.onclick = () => { try { window.open(REPO_URL, '_blank') } catch {} }
    if (!d.isConnected) document.documentElement.appendChild(d)
    window.__ocarmorUiV = V
  }

  const place = () => {
    ensureWinFrame()
    clampStepsCard(document.getElementById('ocarmor-steps-card'))
    if (AG_SKIN && /^opencode$/i.test(String(document.title || '').trim())) {
      try { document.title = 'Antigravity' } catch {}
    }
    const d = document.getElementById('ocarmor-badge')
    if (!d) return
    let anchor = null
    for (const el of document.querySelectorAll('button, a, [role="button"]')) {
      const t = (el.textContent || '').trim()
      if (!/^(settings|настройки)$/i.test(t)) continue
      const r = el.getBoundingClientRect()
      if (r.width >= 30 && r.height >= 18 && r.top > innerHeight * 0.55 && r.left < innerWidth * 0.45) { anchor = r; break }
    }
    const br = d.getBoundingClientRect()
    const bw = br.width || 88, bh = br.height || 24
    if (anchor) {
      const left = Math.max(8, Math.min(anchor.right + 8, innerWidth - bw - 8))
      const top = Math.max(8, Math.min(anchor.top + (anchor.height - bh) / 2, innerHeight - bh - 8))
      d.style.left = Math.round(left) + 'px'
      d.style.top = Math.round(top) + 'px'
      d.style.bottom = 'auto'
    } else {
      d.style.left = '14px'
      d.style.top = 'auto'
      d.style.bottom = '12px'
    }
  }

  place()
  requestAnimationFrame(place)
  setTimeout(place, 350)
  if (!window.__ocarmorUiWatch) {
    window.__ocarmorUiWatch = 1
    addEventListener('resize', place, { passive: true })
    setInterval(place, 1500)
  }
})()`
}

/** Generate ESM-safe Electron main-process bootstrap appended to OpenCode's /out/main/index.js. */
export function badgeBlock(opts = {}) {
  const js = JSON.stringify(badgeJs(opts))
  const fontOrigin = 'http://127.0.0.1:' + Number(opts.port || 50200)
  const allowFont = opts.font !== false
  const allowRounded = opts.rounded !== false
  const allowSteps = opts.steps === true
  const bgHex = typeof opts.bg === 'string' && opts.bg.trim() ? opts.bg.trim() : '#0b1020'
  const needCspPatch = allowFont || allowSteps

  return [
    MARK,
    badgeCfgSig(opts),
    'Promise.all([import("electron"), import("node:os"), import("node:child_process")]).then(([_ocEl, _ocOs, _ocCp]) => {',
    '  try {',
    '    const _ocApp = _ocEl.app || (_ocEl.default && _ocEl.default.app)',
    '    const _ocWcApi = _ocEl.webContents || (_ocEl.default && _ocEl.default.webContents)',
    '    const _ocSession = _ocEl.session || (_ocEl.default && _ocEl.default.session)',
    '    const _ocScreen = _ocEl.screen || (_ocEl.default && _ocEl.default.screen)',
    '    const _ocBw = _ocEl.BrowserWindow || (_ocEl.default && _ocEl.default.BrowserWindow)',
    '    if (!_ocApp || !_ocWcApi) return',
    '    const _ocIsWin10 = process.platform === "win32" && Number(String((_ocOs.release ? _ocOs.release() : "") || "0").split(".")[2] || 0) < 22000',
    '    const _ocBgHex = ' + JSON.stringify(bgHex),
    allowRounded
      ? [
        '    const _ocWinSeen = new WeakSet()',
        '    const _ocFrameX = (() => {',
        '      if (!_ocIsWin10) return 0',
        '      try {',
        '        const out = _ocCp.execFileSync("reg.exe", ["query", "HKCU\\\\Control Panel\\\\Desktop\\\\WindowMetrics"], { encoding: "utf8", windowsHide: true, timeout: 1500 })',
        '        const mb = out.match(/\\bBorderWidth\\s+REG_SZ\\s+(-?\\d+)/i)',
        '        const mp = out.match(/\\bPaddedBorderWidth\\s+REG_SZ\\s+(-?\\d+)/i)',
        '        const bw = mb ? Math.max(1, Math.round(Math.abs(Number(mb[1])) / 15)) : 1',
        '        const pb = mp ? Math.round(Math.abs(Number(mp[1])) / 15) : 4',
        '        return bw + 3 + pb',
        '      } catch (e) { return 4 }',
        '    })()',
        '    const _ocApplyRound = (_w) => {',
        '      try {',
        '        if (!_ocIsWin10 || !_w || (_w.isDestroyed && _w.isDestroyed()) || typeof _w.setShape !== "function") return',
        '        if (typeof _w.setBackgroundColor === "function") { try { _w.setBackgroundColor(_ocBgHex) } catch (e) {} }',
        '        const sz = _w.getSize && _w.getSize()',
        '        const cs = _w.getContentSize && _w.getContentSize()',
        '        const wb = _w.getBounds && _w.getBounds()',
        '        const cb = _w.getContentBounds && _w.getContentBounds()',
        '        const cw = (cs && cs[0]) || (cb && cb.width) || (sz && sz[0]) || 0',
        '        const ch = (cs && cs[1]) || (cb && cb.height) || (sz && sz[1]) || 0',
        '        if (cw < 420 || ch < 260) return',
        '        if ((_w.isMaximized && _w.isMaximized()) || (_w.isFullScreen && _w.isFullScreen())) { _w.setShape([]); return }',
        '        const measuredOx = (wb && cb) ? Math.max(0, Math.round(cb.x - wb.x)) : 0',
        '        const ox = measuredOx > 0 ? measuredOx : _ocFrameX',
        '        const measuredOy = (wb && cb) ? Math.max(0, Math.round(cb.y - wb.y)) : 0',
        '        const topClip = Math.max(measuredOy, 1)',
        '        const bodyH = Math.max(1, ch - (topClip - measuredOy))',
        '        const r = Math.min(16, Math.floor(Math.min(cw, bodyH) / 6))',
        '        const rects = []',
        '        for (let y = 0; y < r; y++) {',
        '          const dy = r - y - 0.5',
        '          const dx = Math.max(0, Math.ceil(r - Math.sqrt(Math.max(0, r * r - dy * dy))))',
        '          rects.push({ x: ox + dx, y: topClip + y, width: Math.max(1, cw - dx * 2), height: 1 })',
        '        }',
        '        rects.push({ x: ox, y: topClip + r, width: cw, height: Math.max(1, bodyH - r * 2) })',
        '        for (let y = 0; y < r; y++) {',
        '          const dy = y + 0.5',
        '          const dx = Math.max(0, Math.ceil(r - Math.sqrt(Math.max(0, r * r - dy * dy))))',
        '          rects.push({ x: ox + dx, y: topClip + bodyH - r + y, width: Math.max(1, cw - dx * 2), height: 1 })',
        '        }',
        '        _w.setShape(rects)',
        '      } catch (e) {}',
        '    }',
        '    let _ocRsz = null',
        '    const _ocStopResize = () => {',
        '      if (!_ocRsz) return',
        '      clearInterval(_ocRsz.timer)',
        '      const w = _ocRsz.win',
        '      _ocRsz = null',
        '      if (w && !w.isDestroyed()) _ocApplyRound(w)',
        '    }',
        '    const _ocStartResize = (_w, dir) => {',
        '      try {',
        '        _ocStopResize()',
        '        if (!_ocIsWin10 || !_ocScreen || !_w || _w.isDestroyed()) return',
        '        if ((_w.isMaximized && _w.isMaximized()) || (_w.isFullScreen && _w.isFullScreen())) return',
        '        const startPt = _ocScreen.getCursorScreenPoint()',
        '        const startB = _w.getBounds()',
        '        const minSz = (_w.getMinimumSize && _w.getMinimumSize()) || [640, 420]',
        '        const minW = Math.max(480, minSz[0] || 640)',
        '        const minH = Math.max(320, minSz[1] || 420)',
        '        let lastX = startPt.x, lastY = startPt.y',
        '        const timer = setInterval(() => {',
        '          try {',
        '            if (!_ocRsz || !_w || _w.isDestroyed() || (_w.isMaximized && _w.isMaximized())) { _ocStopResize(); return }',
        '            const pt = _ocScreen.getCursorScreenPoint()',
        '            if (pt.x === lastX && pt.y === lastY) return',
        '            lastX = pt.x; lastY = pt.y',
        '            const dx = pt.x - startPt.x, dy = pt.y - startPt.y',
        '            let x = startB.x, y = startB.y, width = startB.width, height = startB.height',
        '            if (dir.indexOf("e") >= 0) width = Math.max(minW, startB.width + dx)',
        '            if (dir.indexOf("s") >= 0) height = Math.max(minH, startB.height + dy)',
        '            if (dir.indexOf("w") >= 0) { width = Math.max(minW, startB.width - dx); x = startB.x + (startB.width - width) }',
        '            if (dir.indexOf("n") >= 0) { height = Math.max(minH, startB.height - dy); y = startB.y + (startB.height - height) }',
        '            _w.setBounds({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) })',
        '            _ocApplyRound(_w)',
        '          } catch (e) { _ocStopResize() }',
        '        }, 16)',
        '        _ocRsz = { win: _w, timer }',
        '        _w.once && _w.once("blur", _ocStopResize)',
        '        _w.once && _w.once("closed", _ocStopResize)',
        '      } catch (e) { _ocStopResize() }',
        '    }',
        '    const _ocBindResize = (_wc) => {',
        '      try {',
        '        if (!_ocIsWin10 || !_wc || _wc.__ocResizeBound) return',
        '        _wc.__ocResizeBound = true',
        '        _wc.on("console-message", (ev, a1, a2) => {',
        '          const msg = typeof a2 === "string" ? a2 : (typeof a1 === "string" ? a1 : (ev && typeof ev.message === "string" ? ev.message : ""))',
        '          if (!msg || msg.indexOf("__OCARMOR_RSZ__:") !== 0) return',
        '          if (msg === "__OCARMOR_RSZ__:stop") { _ocStopResize(); return }',
        '          const m = msg.match(/^__OCARMOR_RSZ__:start:(n|s|e|w|ne|nw|se|sw)$/)',
        '          if (!m) return',
        '          const owner = (_ocBw && _ocBw.fromWebContents && _ocBw.fromWebContents(_wc)) || (_ocBw && _ocBw.getFocusedWindow && _ocBw.getFocusedWindow()) || (_ocBw && _ocBw.getAllWindows && _ocBw.getAllWindows()[0])',
        '          if (owner) _ocStartResize(owner, m[1])',
        '        })',
        '      } catch (e) {}',
        '    }',
        '    const _ocWatchWin = (_w) => {',
        '      try {',
        '        if (!_ocIsWin10 || !_w || _ocWinSeen.has(_w) || (_w.isDestroyed && _w.isDestroyed())) return',
        '        _ocWinSeen.add(_w)',
        '        for (const ev of ["ready-to-show", "show", "resize", "resized", "maximize", "unmaximize", "restore", "enter-full-screen", "leave-full-screen"]) {',
        '          _w.on && _w.on(ev, () => _ocApplyRound(_w))',
        '        }',
        '        _ocApplyRound(_w)',
        '      } catch (e) {}',
        '    }',
        '    const _ocScanWins = () => { try { if (_ocBw && _ocBw.getAllWindows) for (const w of _ocBw.getAllWindows()) _ocWatchWin(w) } catch (e) {} }',
      ].join('\n')
      : '',
    '    const _ocPut = (_wc) => {',
    '      if (!_wc || (_wc.isDestroyed && _wc.isDestroyed())) return',
    allowRounded ? '      _ocScanWins(); _ocBindResize(_wc)' : '',
    '      const u = (_wc.getURL && _wc.getURL()) || ""',
    '      if (!/^(?:oc:\\/\\/|https?:\\/\\/(?:127\\.0\\.0\\.1|localhost))/i.test(u)) return',
    '      const run = () => { try { _wc.executeJavaScript(' + (allowRounded ? '(_ocIsWin10 ? "document.documentElement.dataset.ocWin10=\'1\';document.documentElement.style.setProperty(\'--oc-frame-top\',\'1px\');" : "") + ' : '') + js + ').catch(() => {}) } catch (e) {} }',
    '      run()',
    '      let n = 0; const t = setInterval(() => { n++; run(); if (n >= 5) clearInterval(t) }, 1500); t.unref && t.unref()',
    '    }',
    '    _ocApp.on("web-contents-created", (_e, _wc) => {',
    allowRounded ? '      _ocScanWins()' : '',
    '      for (const ev of ["dom-ready", "did-finish-load", "did-navigate", "did-frame-finish-load"]) _wc.on(ev, () => _ocPut(_wc))',
    '    })',
    allowRounded ? '    _ocApp.on("browser-window-created", (_e, _w) => _ocWatchWin(_w))' : '',
    '    _ocApp.whenReady().then(() => {',
    allowRounded ? '      _ocScanWins()' : '',
    needCspPatch
      ? '      try { if (_ocSession && _ocSession.defaultSession && !globalThis.__ocarmorCsp) { globalThis.__ocarmorCsp = true; _ocSession.defaultSession.webRequest.onHeadersReceived((d, cb) => { try { const h = d.responseHeaders || {}; for (const k of Object.keys(h)) { if (k.toLowerCase() === "content-security-policy") { h[k] = [].concat(h[k]).map((v) => { let s = String(v || ""); ' +
        (allowFont ? 's = /font-src/i.test(s) ? s.replace(/font-src([^;]*)/i, "font-src$1 ' + fontOrigin + '") : (s + "; font-src \'self\' data: ' + fontOrigin + '"); ' : '') +
        (allowSteps ? 's = /connect-src/i.test(s) ? s.replace(/connect-src([^;]*)/i, "connect-src$1 ' + fontOrigin + '") : (s + "; connect-src \'self\' ' + fontOrigin + '"); ' : '') +
        'return s; }); } } cb({ responseHeaders: h }); } catch { cb({ cancel: false }); } }); } } catch (e) {}'
      : '',
    '      for (const wc of _ocWcApi.getAllWebContents()) _ocPut(wc)',
    '    }).catch(() => {})',
    '  } catch (e) { console.error("[ocarmor-ui]", e && e.message) }',
    '}).catch(() => {})',
    '',
  ].filter((line) => line !== '').join('\n')
}

export function injectBadge(asar, mainPath = TARGET_ENTRY, opts = {}) {
  const src = readEntry(asar, mainPath)
  if (!src) return { ok: false, why: 'main-missing' }
  const text = src.toString('utf8')
  const sig = badgeCfgSig(opts)
  if (text.includes(MARK) && text.includes(sig)) return { ok: true, changed: false, path: mainPath }

  let base = text
  for (const old of OLD_MARKS) {
    const i = base.lastIndexOf(old)
    if (i >= 0) { base = base.slice(0, i).replace(/\s+$/, '') + '\n'; break }
  }
  return { ok: true, changed: true, path: mainPath, upgraded: base !== text, override: Buffer.from(base + '\n' + badgeBlock(opts), 'utf8') }
}
