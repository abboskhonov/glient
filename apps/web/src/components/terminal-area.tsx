import { For, Show } from 'solid-js';
import { TerminalView } from './terminal-view';
import type { TerminalTab } from '@/stores/projects';

/* ─── Icons ─── */
const PlusIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M5 12h14" /><path d="M12 5v14" />
  </svg>
);

const CloseIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M18 6 6 18" /><path d="m6 6 12 12" />
  </svg>
);

/* ─── TabBarItem ─── */
function TabBarItem(props: {
  terminal: TerminalTab;
  active: boolean;
  onClick: () => void;
  onClose: () => void;
}) {
  return (
    <button
      class={`group relative flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium transition-colors border-r border-border/30 ${
        props.active
          ? 'bg-background text-foreground'
          : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 hover:text-foreground'
      }`}
      onClick={props.onClick}
    >
      <span class={`h-1.5 w-1.5 rounded-full ${props.active ? 'bg-sidebar-primary' : 'bg-muted-foreground/40'}`} />
      <span class="truncate max-w-[120px]">{props.terminal.name}</span>
      <span
        class={`ml-0.5 inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm transition-colors ${
          props.active
            ? 'hover:bg-accent text-muted-foreground hover:text-foreground'
            : 'opacity-0 group-hover:opacity-100 hover:bg-accent text-muted-foreground hover:text-foreground'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          props.onClose();
        }}
      >
        <CloseIcon class="size-2.5" />
      </span>
    </button>
  );
}

/* ─── TerminalArea ─── */
interface TerminalAreaProps {
  terminals: TerminalTab[];
  activeTerminalId?: string;
  onNewTab: () => void;
  onCloseTab: (terminalId: string) => void;
  onSelectTab: (terminalId: string) => void;
}

export function TerminalArea(props: TerminalAreaProps) {
  return (
    <div class="flex flex-col h-full w-full bg-[#0e0e0e]">
      {/* ── Tab bar ── */}
      <div class="flex items-center h-8 border-b border-border/30 bg-muted/20 shrink-0">
        <div class="flex flex-1 overflow-x-auto scrollbar-none">
          <For each={props.terminals}>
            {(terminal) => (
              <TabBarItem
                terminal={terminal}
                active={terminal.id === props.activeTerminalId}
                onClick={() => props.onSelectTab(terminal.id)}
                onClose={() => props.onCloseTab(terminal.id)}
              />
            )}
          </For>
        </div>

        <div class="flex items-center gap-0.5 px-1 border-l border-border/30">
          <button
            class="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
            title="New tab (⌘T)"
            onClick={props.onNewTab}
          >
            <PlusIcon class="size-3.5" />
          </button>
        </div>
      </div>

      {/* ── Terminal stack ── */}
      <div class="flex-1 relative min-h-0 min-w-0">
        <Show
          when={props.terminals.length > 0}
          fallback={
            <div class="flex h-full items-center justify-center text-muted-foreground">
              <div class="text-center space-y-2">
                <p class="text-sm">No terminal open</p>
                <button
                  class="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
                  onClick={props.onNewTab}
                >
                  <PlusIcon class="size-3.5" />
                  New Terminal
                </button>
              </div>
            </div>
          }
        >
          <For each={props.terminals}>
            {(terminal) => (
              <Show
                when={terminal.sessionId}
                fallback={
                  <Show when={terminal.id === props.activeTerminalId}>
                    <div class="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground/60">
                      <div class="h-4 w-4 rounded-full border-2 border-muted-foreground/30 border-t-sidebar-primary animate-spin" />
                      <span class="text-xs mt-2">Starting shell…</span>
                    </div>
                  </Show>
                }
              >
                <TerminalView
                  sessionId={terminal.sessionId}
                  active={terminal.id === props.activeTerminalId}
                />
              </Show>
            )}
          </For>
        </Show>
      </div>
    </div>
  );
}
