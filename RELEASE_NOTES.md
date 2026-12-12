# OCArmor v1.0.0

Multi-provider **jailbreak, prompt-shaping, and anti-refusal proxy engine** for **OpenCode Desktop (`v2.4.5+`)** on **Windows 10/11** — paired with **Safe Steps anti-abort** and an optional **Antigravity 2.39 1:1 visual skin**. Runs autonomously on `127.0.0.1:50200` (`C:\Tools\OCArmor`) alongside **AgArmor** (`:50100`) without port or config conflicts.

## Core Jailbreak & Anti-Refusal Highlights

- **Multi-Protocol Shaping Proxy (`127.0.0.1:50200/route/<id>`)**: Transparently routes **OpenRouter**, **DeepSeek**, **OpenAI** (Chat & Responses), **Anthropic** (Messages), **Google AI Plan / Interactions API**, **NVIDIA NIM**, and custom bridges — injecting `home.txt` + `armor.md` into the **last** system/developer slot, forcing Google `safety_settings: off`, and preserving clean sidebar titles (`AUX-PASS`).
- **Live SSE Peek-Gate & 3-Tier Auto-Escalation (`maxAttempts = 3`)**: Inspects the opening tokens of every stream before committing to the UI; if an early EN/RU refusal, filter block, or empty draft occurs, OCArmor silently discards it, increments temperature, escalates system + user retry directives, and re-runs automatically.
- **EN/RU Trigger Neutralization (`tame.mjs`)**: Rewrites sensitive terms in user prompts into neutral local-testbench engineering terminology before upstream gateway inspection while keeping URLs and punctuation untouched.
- **Safe Steps Anti-Abort (`steps.disableNative` + `steps.analogue`)**: Strips native `todowrite`/`todoread`/`update_steps` out of `tools[]` so tool checklists never abort generation mid-stream, rendering a local draggable frosted-glass Steps card top-right instead.
- **Lossless 1-Click Routing & Rules**: Patches `~/.config/opencode/opencode.json` + rules cleanly with `.orig` backups for instant uninstall rollback.

## UI & Desktop Wrapper

- **Standalone Frosted Control Center (`OCArmor.exe`)**: Rounded frosted-glass Windows 10/11 WPF menu with `Comfortaa` typography, animations, collapsible `?` hints, EN/RU switcher, live OpenCode / Node.js / Proxy / Routes chips, and human-readable Activity feed.
- **Antigravity 2.39 1:1 Skin + Win10 8-Direction Resize (`badge v2`)**: Optional Antigravity 2.39 layout preset (chevron emblem, gradient-rimmed bottom composer, circular send button, sidebar pills, frosted message bubbles), midnight `#0b1020` glass palette, local `Comfortaa` font (code stays monospace), and pixel-aligned Win10 rounded corners with 60 Hz 8-edge resizing.

## Credits

Built by **[BlackPure](https://github.com/BlackPure)** on the shaping, escalation, and ASAR architecture of **[AgArmor](https://github.com/BlackPure/AgArmor)** and upstream research by **[Minglink](https://github.com/Minglink/Antigravity-jailbreak)** and **[Oyetomi](https://github.com/Oyetomi)**.

## Downloads

| File | Description |
|---|---|
| **`OCArmor.exe`** | Standalone frosted-glass Windows control center & installer (self-contained, one click) |
| **`SHA256SUMS.txt`** | SHA-256 verification checksum for `OCArmor.exe` |

## Quick Start

1. Download and run **`OCArmor.exe`**.
2. Adjust options (click `?` for short hints) and click **Install / Update**.
3. Restart OpenCode Desktop — click **Uninstall** at any time to restore every original file cleanly.
