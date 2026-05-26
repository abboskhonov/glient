Based on what we pulled from Clauge and ChatWise, here are the actual rules:

---

## Frontend (WebView)

Use a compiled, minimal framework. SolidJS is correct. Avoid React's VDOM tax. Clauge uses Svelte 5 (compiler-based), ChatWise uses Svelte. Same philosophy: the webview is a thin rendering layer.

Ship minimal JS. Clauge's frontend is mostly lists, forms, and editor instances. No heavy component ecosystem. Use targeted libraries only:
- CodeMirror for editors
- xterm.js (WebGL addon) for terminals
- Custom UI components via Kobalte + Tailwind

No SSR framework. SolidStart, Next.js, SvelteKit SSR — all wrong for Tauri. Tauri serves static files. Use Vite SPA mode.

CSS containment on dense panels: `contain: strict` or `contain: layout` to limit repaint regions.

Virtualize long lists. Native scroll dies with 1000+ DOM nodes.

Batch Tauri IPC calls. Don't stream per-frame data from Rust to JS. Accumulate and send chunks.

---

## Rust Backend (This is where performance lives)

All real work happens in Rust. The frontend should never touch:
- TCP sockets
- File I/O beyond user-selected paths
- Subprocess spawning
- Crypto/encryption
- Parsing large files

Clauge's Cargo.toml is the blueprint — russh, sqlx, mongodb, redis, rusty-s3, azure_storage, suppaftp, portable-pty. Pure Rust libraries for every protocol.

Async everything. tokio runtime with async-trait. SQL queries, HTTP requests, file transfers, SSH sessions — all async commands. No blocking the UI thread.

State lives in Rust, not JS. Use `app.manage()` to store:
- Connection pools (SQL, NoSQL)
- Session managers (SSH, Explorer)
- Transfer queues
- Auth state

The frontend calls `invoke()` to read or mutate Rust-managed state.

Return structured data from Rust. Use Serde structs. Don't send raw strings that get re-parsed in JS.

Native credential storage per OS. Clauge uses:
- macOS: keyring via /usr/bin/security
- Windows: keyring crate
- Linux: AES-256-GCM encrypted file at $XDG_DATA_DIR, key from /etc/machine-id

Never store tokens in plaintext config files.

Single-instance enforcement. Tauri plugin on Linux/Windows. Forward deep-link URIs (OAuth callbacks) to the running process instead of spawning duplicates.

---

## Tauri Configuration

Use static adapter / SPA output. `vite build` → `dist/` → Tauri serves it. No server runtime.

CSP: Set it properly unless you have a specific reason. Clauge sets null but they control every asset. For most apps, set a strict CSP.

Single WebView. Don't spawn multiple windows/WebViews for no reason. Each one is a memory hit.

Custom protocol for assets (Tauri v2 wry protocol) instead of standard asset serving — lower overhead.

Process isolation with correct permissions. Don't grant `shell:allow-execute` or `fs:allow-read` globally. Scope them.

---

## The Golden Rule

> The WebView is a dumb renderer. Rust is the application.

If you find yourself doing heavy computation, data transformation, or protocol handling in JavaScript — move it to Rust. The frontend handles:
- Rendering state
- User input capture
- Calling `invoke()` to request Rust do the work

This is why Clauge is ~20MB and sub-second cold start despite being a "super-app" with 7 modes. The binary is mostly Rust doing actual developer tooling; the webview is just Svelte chrome around it.

---

## Your checklist for the starter:
- SolidJS + Vite (SPA, no SSR)
- Kobalte + Tailwind for UI primitives
- Tauri v2 with async Rust commands
- tokio runtime in Rust
- `app.manage()` for any shared state
- Strict CSP in `tauri.conf.json`
- Static build output in `dist/`
