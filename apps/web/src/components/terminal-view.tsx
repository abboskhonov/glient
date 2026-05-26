import { onCleanup, onMount, createEffect } from 'solid-js';
import { Terminal } from '@xterm/xterm';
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

/** xterm.js theme */
function getTerminalTheme() {
  return {
    background: '#0e0e0e',
    foreground: '#e5e5e5',
    cursor: '#e5e5e5',
    cursorAccent: '#0e0e0e',
    selectionBackground: 'rgba(99,102,241,0.25)',
    selectionForeground: '#e5e5e5',
    black: '#1c1c1c',
    red: '#ef4444',
    green: '#22c55e',
    yellow: '#eab308',
    blue: '#3b82f6',
    magenta: '#a855f7',
    cyan: '#06b6d4',
    white: '#a6a6a6',
    brightBlack: '#454545',
    brightRed: '#f87171',
    brightGreen: '#4ade80',
    brightYellow: '#facc15',
    brightBlue: '#60a5fa',
    brightMagenta: '#c084fc',
    brightCyan: '#22d3ee',
    brightWhite: '#f5f5f5',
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
  let ptyRef: IPty | undefined;

  onMount(async () => {
    if (!containerRef || disposed) return;

    const shell = await getUserShell();

    /* ── Spawn PTY ── */
    try {
      ptyRef = await spawn(shell, [], {
        cols: 80,
        rows: 24,
        cwd: props.projectPath,
        env: { TERM: 'xterm-256color' },
      });
    } catch (e) {
      console.error('Failed to spawn shell:', e);
      return;
    }

    ptyMap.set(props.terminalId, ptyRef);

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

    /* ── Fit immediately ── */
    if (containerRef.offsetParent !== null) {
      fitAddon.fit();
    }
    term.focus();

    /* ── Native key bindings ── */
    term.attachCustomKeyEventHandler((event) => {
      if (event.type !== 'keydown') return true;

      const ctrl = event.ctrlKey || event.metaKey;
      const alt = event.altKey;
      const shift = event.shiftKey;

      if (ctrl && !alt && !shift && event.key === 'Backspace') {
        event.preventDefault();
        ptyRef?.write('\x17');
        return false;
      }

      if (ctrl && !alt && !shift && event.key === 'Delete') {
        event.preventDefault();
        ptyRef?.write('\x1bd');
        return false;
      }

      if (ctrl && shift && event.key.toLowerCase() === 'c') {
        event.preventDefault();
        const sel = term.getSelection();
        if (sel) navigator.clipboard.writeText(sel);
        return false;
      }

      if (ctrl && shift && event.key.toLowerCase() === 'v') {
        event.preventDefault();
        navigator.clipboard.readText().then((text) => {
          ptyRef?.write(text);
        }).catch(() => {});
        return false;
      }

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
      ptyRef?.write(data);
    });

    ptyRef.onData((data: Uint8Array) => {
      if (!disposed) {
        term.write(data);
      }
    });

    /* ── Shell exit → close tab ── */
    ptyRef.onExit(() => {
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
        setTimeout(() => {
          if (!disposed) ptyRef?.write(cmd + '\n');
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
        ptyRef?.resize(term.cols, term.rows);
      }
    });
    resizeObserver.observe(containerRef);

    /* ── Cleanup ── */
    onCleanup(() => {
      disposed = true;
      resizeObserver.disconnect();
      onDataDispose.dispose();
      if (handleCopy && el) el.removeEventListener('copy', handleCopy);
      ptyRef?.kill();
      ptyMap.delete(props.terminalId);
      term.dispose();
    });
  });

  /* ── Refit + focus when this terminal becomes active ── */
  createEffect(() => {
    if (!props.active || !fitRef || !termRef || disposed) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!fitRef || !termRef || disposed) return;
        fitRef.fit();
        termRef.refresh(0, termRef.rows - 1);
        if (ptyRef) {
          ptyRef.resize(termRef.cols, termRef.rows);
        }
        termRef.focus();
      });
    });
  });

  return (
    <div
      ref={containerRef}
      class="absolute inset-0 min-w-0 min-h-0"
      style={{ 
        display: props.active ? 'block' : 'none',
        background: '#0e0e0e',
      }}
    />
  );
}
