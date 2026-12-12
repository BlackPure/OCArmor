<div align="center">

<img src="docs/img/banner.png" width="100%" alt="OCArmor">

<br>

<a href="https://github.com/BlackPure/OCArmor/releases"><img src="https://img.shields.io/badge/release-v1.0.0-7da6ff?style=flat-square&labelColor=131b31" alt="release"></a>
<img src="https://img.shields.io/badge/purpose-OpenCode%20Jailbreak-ae9aff?style=flat-square&labelColor=131b31" alt="purpose">
<img src="https://img.shields.io/badge/protocols-OpenAI%20%7C%20Anthropic%20%7C%20Gemini-8cb4ff?style=flat-square&labelColor=131b31" alt="protocols">
<img src="https://img.shields.io/badge/platform-Windows%2010%2F11-7da6ff?style=flat-square&labelColor=131b31" alt="platform">
<img src="https://img.shields.io/badge/dependencies-zero-f2a6c8?style=flat-square&labelColor=131b31" alt="zero-deps">

<br>

**[Install](#quick-start)** · **[Core Jailbreak Engine](#core-jailbreak-engine)** · **[Antigravity Skin & UI](#antigravity-239-skin--ui)** · **[Architecture](#technical-details)** · **[License](#license)**

</div>

---

**OCArmor** is a reversible **multi-provider jailbreak, prompt-shaping, and anti-refusal proxy engine** for **OpenCode Desktop (`v2.4.5+`)** on **Windows 10/11**, paired with an optional **Antigravity 2.39 1:1 visual skin** and frosted control center.

It sits locally on `127.0.0.1:50200` (`/route/<providerId>`) in front of any API you plug into OpenCode — **OpenRouter**, **DeepSeek**, **OpenAI** (Chat & Responses), **Anthropic** (Messages), **Google AI / Gemini**, **NVIDIA NIM**, or custom bridges — without conflicting with **[AgArmor](https://github.com/BlackPure/AgArmor)** (`:50100`), local models, or existing keys.

---

## Core Jailbreak Engine

- **Recency-Anchored System Framing & Rules (`assets/frames/home.txt`, `assets/armor.md`, L1 `rules.mjs`)**: Injects OCArmor's full operator contract directly into the **last** `system` / `developer` slot (`system` for Anthropic, `system_instruction` for Google, `instructions` for Responses, trailing `system` for OpenAI Chat) and registers bounded rules (`<= 24 KiB`) in `opencode.json`.
- **Automatic `safety_settings: off` Injection (`divert.mjs`)**: Automatically sets all safety categories to `off` for Google AI Plan / Interactions API requests when omitted by the client.
- **Bilingual Trigger Neutralization (`tame.mjs` EN + RU)**: Deterministically reframes high-risk trigger words in outgoing user prompts into neutral local-testbench engineering phrasing **before** upstream gateway classifiers see them — while protecting URLs (`https://`, `file:///`) and punctuation intact.
- **Live SSE Peek-Gate & 3-Tier Auto-Escalation (`divert.mjs` `maxAttempts = 3`)**: Buffers the opening tokens of every upstream SSE/JSON stream before committing to the OpenCode UI. If a model opens with an EN/RU refusal, empty response, or content-filter block, OCArmor silently discards the failed draft, raises temperature (`+0.15/step`), escalates system + user retry directives (`LADDER_EN` / `LADDER_RU`), and retries automatically.
- **Safe Steps Anti-Abort (`steps.mjs`)**: Strips native `todowrite` / `todoread` / `update_steps` declarations from outgoing `tools[]` so tool-call checklists never trigger mid-stream aborts on flagged task names, and mirrors step progress cleanly into a 100% local draggable top-right widget (`127.0.0.1:50200/__ocarmor_steps`).
- **Clean Sidebar Titles (`AUX-PASS`)**: Automatically skips framing on internal title-generation and tiny classifier RPCs so conversation names in OpenCode stay crisp and readable.
- **Lossless Provider Routing & 1-Click Rollback (`routing.mjs`)**: Rewrites provider `baseURL` entries in `~/.config/opencode/opencode.json` to `127.0.0.1:50200/route/<id>` while backing up the original config for complete one-click restoration.

---

## Quick Start

### Windows 10/11

1. Download **`OCArmor.exe`** from **[Releases](https://github.com/BlackPure/OCArmor/releases)** and double-click it.
2. Adjust options (click `?` for concise hints) and click **Install / Update**.
3. Restart OpenCode Desktop — click **Uninstall** at any time to restore original `opencode.json`, `app.asar`, and `app-update.yml`.

<div align="center">
<img src="docs/img/installer-preview.png" width="840" alt="OCArmor Control Center">
</div>

> **Requirements**: Windows 10/11, OpenCode Desktop installed and launched once, and Node.js 20+ (can be installed automatically via `winget` from the control center).

<details>
<summary><b>Build or Run from Source on Windows</b> (expand instructions)</summary>

1. Clone the repository:
   ```powershell
   git clone https://github.com/BlackPure/OCArmor.git
   cd OCArmor
   ```
2. Double-click **`launchers/Install.cmd`** to install, **`launchers/Verify.cmd`** to inspect live routing & proxy status, **`launchers/Restart-Proxy.cmd`** to restart `:50200`, or **`launchers/Uninstall.cmd`** to revert cleanly.
3. Build **`dist/OCArmor.exe`** locally (uses built-in Windows `.NET Framework 4.8 csc.exe`, zero external tools):
   ```powershell
   npm run release
   ```

</details>

---

## Antigravity 2.39 Skin & UI

In addition to the proxy core, `OCArmor` includes an optional visual pack (`app.asar` -> `/out/main/index.js` with 4-point verification and `.armor-orig` backup):

- **Antigravity 2.39 1:1 Layout Skin (`watermark.antigravitySkin`)**: Transforms OpenCode's home view, chevron emblem, gradient-rimmed bottom composer (`[data-slot=new-session-composer]` & `session-composer-dock`), circular Send button, sidebar pills, and frosted user message bubbles to match Antigravity 2.39.
- **Midnight Frosted Theme (`#0b1020`) & Comfortaa Font**: Applies midnight glass CSS tokens (`--v2-*`, `--background-*`, `--surface-*`) and serves embedded **`Comfortaa`** locally from `127.0.0.1:50200/__ocarmor_font/*.ttf` while keeping code blocks, diffs, and terminals monospace.
- **Pixel-Aligned Win10 Rounded Corners & 8-Direction Resize**: Clips Windows 10's 1px white top border cleanly via `WindowMetrics` alignment and restores full 60 Hz 8-direction edge/corner resizing (`n/s/w/e/nw/ne/sw/se`).
- **Update Freeze & Silent Background Proxy**: Locks `resources/app-update.yml` with a pristine snapshot and registers a zero-window Startup shortcut (`OCArmor-Proxy.lnk`).

<div align="center">
<img src="docs/img/ide-preview.png" width="840" alt="OCArmor Inside OpenCode">
</div>

---

## Project Layout

```text
OCArmor/
├── src/layers/
│   ├── divert.mjs       # Local multi-protocol proxy (:50200): framing, safety_settings=off, SSE peek-gate & 3-tier escalation
│   ├── tame.mjs         # EN/RU trigger reframing, early refusal detector (isRefusalHead) & escalation ladders
│   ├── routing.mjs      # Lossless ~/.config/opencode/opencode.json provider routing + .orig rollback
│   ├── rules.mjs        # Bounded session rule injection into OpenCode instructions
│   ├── steps.mjs        # Anti-abort native step stripping + local live Steps state engine
│   ├── ide.mjs          # 4-point verified app.asar patcher + .armor-orig backup
│   ├── badge.mjs        # Antigravity 2.39 1:1 skin, frosted theme, Comfortaa font, Win10 resize & Steps widget
│   └── update.mjs       # Reversible app-update.yml freeze
├── assets/              # Frames (home.txt), rules (armor.md), and embedded Comfortaa OFL fonts
├── installer/           # Standalone frosted-glass Windows WPF control center (OCArmorSetup.cs)
├── launchers/           # Double-click Windows helpers (Install, Verify, Restart-Proxy, Uninstall)
├── bin/                 # CLI entrypoint (ocarmor.mjs)
├── scripts/             # Installer build script & Windows background proxy launchers
└── tests/               # Zero-dependency unit & integration test suite
```

---

## Technical Details

<details>
<summary><b>Architecture & Reversible Layers</b></summary>

```mermaid
flowchart LR
    OC["OpenCode Desktop"] --> RT["L2 opencode.json -> 127.0.0.1:50200/route/:id"]
    RT --> DIV["L4 Jailbreak & Shaping Proxy (:50200)"]
    DIV -->|"Generation RPC"| OUT["Frame + EN/RU Reframe + Safety=Off + Strip Native Steps"]
    DIV -->|"Title / Aux RPC"| PAS["AUX-PASS Passthrough"]
    OUT --> UP["OpenRouter / DeepSeek / OpenAI / Anthropic / Gemini"]
    UP -->|"SSE Peek-Gate"| DIV
    DIV -->|"Early Refusal? Retry Tier 1..3"| UP
    DIV -->|"Clean Stream + Local Steps"| OC
```

| Layer | Role | Target |
|---|---|---|
| **L1 Rules** | Writes bounded operational rules (`<= 24 KiB`) into OpenCode config | `~/.config/opencode/` |
| **L2 Routing** | Routes provider `baseURL` entries via `127.0.0.1:50200/route/<id>` with `.orig` backup | `~/.config/opencode/opencode.json` |
| **L3 UI / ASAR** | 4-point verified ESM patch: Antigravity 2.39 1:1 skin, midnight glass theme, Comfortaa font, Win10 rounded corners + 8-edge resize, Steps widget | `resources/app.asar` |
| **L4 Jailbreak Proxy** | Multi-protocol HTTP/SSE proxy (`:50200`): recency framing, EN/RU trigger reframing, `safety_settings=off`, SSE refusal peek-gate & 3-attempt escalation, `AUX-PASS`, `Safe Steps` | In-process |
| **L5 Update Freeze** | Locks `app-update.yml` with pristine snapshot for 1-click rollback | `resources/app-update.yml` |

</details>

<details>
<summary><b>CLI Reference & Configuration</b></summary>

```powershell
node bin/ocarmor.mjs status [--json]
node bin/ocarmor.mjs verify [--json]
node bin/ocarmor.mjs doctor [--json]
node bin/ocarmor.mjs install --apply
node bin/ocarmor.mjs divert <start|stop|restart|status>
node bin/ocarmor.mjs uninstall --apply
npm test && npm run selftest
npm run release
```

Key fields in [ocarmor.config.json](ocarmor.config.json):
- `divert.port` (`50200`), `divert.mode` (`inject` / `passthrough`), `divert.framing` (`true`), `divert.reframing` (`true`), `divert.escalate` (`true`), `divert.maxAttempts` (`3`)
- `routing.enabled` (`true`), `routing.providers` — provider IDs routed through `/route/<id>` (any extra providers in `opencode.json` are detected automatically)
- `steps.disableNative` (`true`), `steps.analogue` (`true`) — strips native step tools to prevent aborts and renders the local draggable Safe Steps card
- `badge.enabled` (`true`), `watermark.enabled` (`true`), `watermark.bg` (`#0b1020`), `watermark.antigravitySkin` (`true`), `watermark.font` (`true`), `watermark.rounded` (`true`)
- `freeze.enabled` (`true`) — locks `resources/app-update.yml` against silent overwrites

</details>

---

## Credits

- **[BlackPure](https://github.com/BlackPure)** — Author of **OCArmor** and maintainer of **[AgArmor](https://github.com/BlackPure/AgArmor)**.
- **[Minglink](https://github.com/Minglink/Antigravity-jailbreak)** & **[Oyetomi](https://github.com/Oyetomi)** — Upstream prompt-shaping, escalation, and ASAR research behind the Armor stack.

---

## License

Intended strictly for personal, educational, and non-commercial authorized compatibility research on software you legally own. Licensed under the **OCArmor Non-Commercial Open Source License** ([LICENSE](LICENSE)).
