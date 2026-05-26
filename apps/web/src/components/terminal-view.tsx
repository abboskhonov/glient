import { onCleanup, onMount, createEffect } from 'solid-js';
import { Terminal } from '@xterm/xterm';
import { WebglAddon } from '@xterm/addon-webgl';
import { FitAddon } from '@xterm/addon-fit';
import { SearchAddon } from '@xterm/addon-search';
import { ClipboardAddon } from '@xterm/addon-clipboard';
import { Unicode11Addon } from '@xterm/addon-unicode11';
import { spawn } from 'tauri-pty';
import type { IPty } from 'tauri-pty';
import '@xterm/xterm/css/xterm.css';
import { ptyMap } from '@/stores/projects';
import { getUserShell } from '@/stores/projects';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface TerminalViewProps {
  terminalId: string;
  projectPath: string;
  agent?: string;
  active: boolean;
  onExit?: () => void;
}

/* ------------------------------------------------------------------ */
/*  Globals                                                            */
/* ------------------------------------------------------------------ */

let suggestedRenderer: 'webgl' | 'dom' | undefined;
let audioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext {
  if (!audioCtx) audioCtx = new AudioContext();
  return audioCtx;
}

function playBell() {
  try {
    const ctx = getAudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 800;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  } catch {
    // AudioContext may be suspended
  }
}

/** Read CSS custom property from the document root */
function cssVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#000';
}

/** Build xterm theme from CSS custom properties */
function getTerminalTheme() {
  const bg = cssVar('--background');
  const fg = cssVar('--foreground');
  const muted = cssVar('--muted-foreground');
  const primary = cssVar('--primary');
  const accent = cssVar('--accent');
  const destructive = cssVar('--destructive');
  const ring = cssVar('--ring');
  const sidebar = cssVar('--sidebar');
  const sidebarPrimary = cssVar('--sidebar-primary');

  return {
    background: bg,
    foreground: fg,
    cursor: fg,
    cursorAccent: bg,
    selectionBackground: `${primary}40`,
    selectionForeground: fg,
    black: sidebar,
    red: destructive,
    green: '#22c55e',
    yellow: '#eab308',
    blue: '#3b82f6',
    magenta: '#a855f7',
    cyan: '#06b6d4',
    white: muted,
    brightBlack: ring,
    brightRed: '#f87171',
    brightGreen: '#4ade80',
    brightYellow: '#facc15',
    brightBlue: '#60a5fa',
    brightMagenta: '#c084fc',
    brightCyan: '#22d3ee',
    brightWhite: fg,
  };
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function TerminalView(props: TerminalViewProps) {
  let containerRef: HTMLDivElement | undefined;
  let disposed = false;
  let termRef: Terminal | undefined;
  let fitRef: FitAddon | undefined;

  onMount(async () => {
    if (!containerRef || disposed) return;

    const shell = await getUserShell();

    /* ── Spawn PTY ── */
    let pty: IPty;
    try {
      pty = await spawn(shell, [], {
        cols: 80,
        rows: 24,
        cwd: props.projectPath,
        env: { TERM: 'xterm-256color' },
      });
    } catch (e) {
      console.error('Failed to spawn shell:', e);
      return;
    }

    // Store pty reference for cleanup
    ptyMap.set(props.terminalId, pty);

    /* ── xterm.js instance ── */
    const term = termRef = new Terminal({
      cursorBlink: false,
      cursorStyle: 'bar',
      cursorInactiveStyle: 'outline',
      fontFamily: '"GeistMono Variable", "JetBrains Mono", "Fira Code", monospace',
      fontSize: 14,
      fontWeight: 400,
      fontWeightBold: 600,
      scrollback: 10000,
      allowTransparency: false,
      rightClickSelectsWord: false,
      convertEol: true,
      macOptionIsMeta: false,
      screenReaderMode: false,
      allowProposedApi: true,
      theme: getTerminalTheme(),
    });

    /* ── Addons ── */
    const fitAddon = fitRef = new FitAddon();
    const search = new SearchAddon();
    const clipboard = new ClipboardAddon();
    const unicode11 = new Unicode11Addon();

    term.loadAddon(fitAddon);
    term.loadAddon(search);
    term.loadAddon(clipboard);
    term.loadAddon(unicode11);

    term.unicode.activeVersion = '11';

    /* ── Open terminal ── */
    term.open(containerRef);

    if (containerRef.offsetParent !== null) {
      fitAddon.fit();
      term.focus();
    }

    /* ── WebGL renderer (deferred) ── */
    const rafId = requestAnimationFrame(() => {
      if (disposed || suggestedRenderer === 'dom') return;
      try {
        const webgl = new WebglAddon();
        webgl.onContextLoss(() => {
          webgl.dispose();
          suggestedRenderer = 'dom';
          term.refresh(0, term.rows - 1);
        });
        term.loadAddon(webgl);
      } catch {
        suggestedRenderer = 'dom';
      }
    });

    /* ── Native key bindings ── */
    term.attachCustomKeyEventHandler((event) => {
      if (event.type !== 'keydown') return true;

      const ctrl = event.ctrlKey || event.metaKey;
      const alt = event.altKey;
      const shift = event.shiftKey;

      // Ctrl+Backspace → delete previous word (^W / unix-word-rubout)
      if (ctrl && !alt && !shift && event.key === 'Backspace') {
        event.preventDefault();
        pty.write('\x17');
        return false;
      }

      // Ctrl+Delete → delete next word (ESC-d)
      if (ctrl && !alt && !shift && event.key === 'Delete') {
        event.preventDefault();
        pty.write('\x1bd');
        return false;
      }

      // Ctrl+Shift+C → copy selection
      if (ctrl && shift && event.key.toLowerCase() === 'c') {
        event.preventDefault();
        const sel = term.getSelection();
        if (sel) navigator.clipboard.writeText(sel);
        return false;
      }

      // Ctrl+Shift+V → paste
      if (ctrl && shift && event.key.toLowerCase() === 'v') {
        event.preventDefault();
        navigator.clipboard.readText().then((text) => {
          pty.write(text);
        }).catch(() => {});
        return false;
      }

      // Let everything else pass through to xterm.js normally
      return true;
    });

    /* ── Audio bell ── */
    term.onBell(() => playBell());

    /* ── Copy trimming ── */
    let handleCopy: ((e: ClipboardEvent) => void) | null = null;
    const el = term.element;
    if (el) {
      handleCopy = (e: ClipboardEvent) => {
        const sel = term.getSelection();
        if (!sel) return;
        const trimmed = sel.split('\n').map((l) => l.trimEnd()).join('\n');
        if (e.clipboardData) {
          e.preventDefault();
          e.clipboardData.setData('text/plain', trimmed);
          return;
        }
        navigator.clipboard?.writeText(trimmed).catch(() => {});
      };
      el.addEventListener('copy', handleCopy);
    }

    /* ── Data transport ── */
    const onDataDispose = term.onData((data) => {
      pty.write(data);
    });

    pty.onData((data: Uint8Array) => {
      if (!disposed) {
        term.write(data);
      }
    });

    /* ── Shell exit → close tab ── */
    pty.onExit(() => {
      if (!disposed) {
        disposed = true;
        props.onExit?.();
      }
    });

    /* ── Auto-start agent ── */
    if (props.agent && props.agent !== 'terminal') {
      const commands: Record<string, string> = {
        claude: 'claude',
        codex: 'codex',
        pi: 'pi',
        hermes: 'hermes',
      };
      const cmd = commands[props.agent];
      if (cmd) {
        // Small delay so the shell prompt is ready
        setTimeout(() => {
          if (!disposed) pty.write(cmd + '\n');
        }, 600);
      }
    }

    /* ── Resize observer ── */
    const resizeObserver = new ResizeObserver(() => {
      if (!fitAddon || disposed) return;
      const prevCols = term.cols;
      const prevRows = term.rows;
      fitAddon.fit();
      if (term.cols !== prevCols || term.rows !== prevRows) {
        pty.resize(term.cols, term.rows);
      }
    });
    resizeObserver.observe(containerRef);

    /* ── Cleanup ── */
    onCleanup(() => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      onDataDispose.dispose();
      if (handleCopy && el) el.removeEventListener('copy', handleCopy);
      pty.kill();
      ptyMap.delete(props.terminalId);
      term.dispose();
    });
  });

  /* ── Refit when this terminal becomes active ── */
  createEffect(() => {
    if (!props.active || !fitRef || !termRef || disposed) return;
    // Defer to next frame so the display:block has reflowed
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!fitRef || !termRef || disposed) return;
        fitRef.fit();
        termRef.refresh(0, termRef.rows - 1);
        termRef.focus();
      });
    });
  });

  return (
    <div
      ref={containerRef}
      class="absolute inset-0 bg-background"
      style={{ display: props.active ? 'block' : 'none' }}
    />
  );
}
