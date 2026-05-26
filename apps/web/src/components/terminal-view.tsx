import { onCleanup, onMount, createEffect } from 'solid-js';
import { Terminal } from '@xterm/xterm';
import { WebglAddon } from '@xterm/addon-webgl';
import { FitAddon } from '@xterm/addon-fit';
import { SearchAddon } from '@xterm/addon-search';
import { ClipboardAddon } from '@xterm/addon-clipboard';
import { Unicode11Addon } from '@xterm/addon-unicode11';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';
import { invoke } from '@tauri-apps/api/core';
import '@xterm/xterm/css/xterm.css';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface TerminalViewProps {
  sessionId: string;
  active: boolean;
}

/* ── Loading placeholder ── */
function TerminalLoading() {
  return (
    <div class="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/60">
      <div class="h-4 w-4 rounded-full border-2 border-muted-foreground/30 border-t-sidebar-primary animate-spin" />
      <span class="text-xs mt-2">Starting shell…</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Globals                                                            */
/* ------------------------------------------------------------------ */

let suggestedRenderer: 'webgl' | 'dom' | undefined;

function playBell() {
  try {
    const ctx = new AudioContext();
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

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export function TerminalView(props: TerminalViewProps) {
  let containerRef: HTMLDivElement | undefined;
  let term: Terminal | undefined;
  let fitAddon: FitAddon | undefined;
  let unlistenOutput: UnlistenFn | undefined;
  let unlistenClosed: UnlistenFn | undefined;
  let disposed = false;

  onMount(async () => {
    if (!containerRef || disposed || !props.sessionId) return;

    /* ── xterm.js instance ── */
    term = new Terminal({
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
      theme: {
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
      },
    });

    /* ── Addons ── */
    fitAddon = new FitAddon();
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

    // Only fit if the container is actually laid out
    // (hidden containers report 0 dimensions and break sizing)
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
          term?.refresh(0, (term?.rows ?? 1) - 1);
        });
        term?.loadAddon(webgl);
      } catch {
        suggestedRenderer = 'dom';
      }
    });

    /* ── Audio bell ── */
    term.onBell(() => playBell());

    /* ── Copy trimming ── */
    let handleCopy: ((e: ClipboardEvent) => void) | null = null;
    const el = term.element;
    if (el) {
      handleCopy = (e: ClipboardEvent) => {
        const sel = term!.getSelection();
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

    /* ── Input -> PTY ── */
    const onDataDispose = term.onData((data) => {
      invoke('write_to_session', { sessionId: props.sessionId, data }).catch(
        console.error
      );
    });

    /* ── PTY output -> terminal ── */
    unlistenOutput = await listen(
      'session-output',
      (event: { payload: [string, string] }) => {
        const [id, data] = event.payload;
        if (id === props.sessionId && term && !disposed) {
          term.write(data);
        }
      }
    );

    unlistenClosed = await listen(
      'session-closed',
      (event: { payload: string }) => {
        if (event.payload === props.sessionId && term && !disposed) {
          term.write('\r\n\x1b[31m[session closed]\x1b[0m\r\n');
        }
      }
    );

    /* ── Resize observer ── */
    const resizeObserver = new ResizeObserver(() => {
      if (!fitAddon || !term || disposed) return;
      const prevCols = term.cols;
      const prevRows = term.rows;
      fitAddon.fit();
      if (term.cols !== prevCols || term.rows !== prevRows) {
        invoke('resize_session', {
          sessionId: props.sessionId,
          cols: term.cols,
          rows: term.rows,
        }).catch(console.error);
      }
    });
    resizeObserver.observe(containerRef);

    /* ── Cleanup ── */
    onCleanup(() => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      unlistenOutput?.();
      unlistenClosed?.();
      onDataDispose.dispose();
      if (handleCopy && el) el.removeEventListener('copy', handleCopy);
      term?.dispose();
    });
  });

  /* ── React to active prop changes ── */
  createEffect(() => {
    const isActive = props.active;
    if (!term || !containerRef) return;

    if (isActive) {
      // Double rAF + setTimeout gives the browser time to reflow after
      // the container becomes visible (offsetParent changes).
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setTimeout(() => {
            if (!term || !fitAddon || disposed) return;
            fitAddon.fit();
            term.refresh(0, term.rows - 1);
            invoke('resize_session', {
              sessionId: props.sessionId,
              cols: term.cols,
              rows: term.rows,
            }).catch(console.error);
            term.focus();
          }, 0);
        });
      });
    }
  });

  /* ── React to sessionId changes ── */
  createEffect(() => {
    const id = props.sessionId;
    if (term && !disposed) {
      term.clear();
    }
  });

  return (
    <div
      ref={containerRef}
      class="absolute inset-0 bg-[#0e0e0e]"
      style={{ display: props.active ? 'block' : 'none' }}
    />
  );
}
