import { Show, createSignal, onMount } from 'solid-js';
import { getCurrentWindow } from '@tauri-apps/api/window';

const MinimizeIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <line x1="5" x2="19" y1="12" y2="12" />
  </svg>
);

const MaximizeIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <rect width="18" height="18" x="3" y="3" rx="2" />
  </svg>
);

const RestoreIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <rect width="12" height="12" x="7" y="7" rx="1" />
  </svg>
);

const CloseIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M18 6 6 18" />
    <path d="m6 6 12 12" />
  </svg>
);

const LogoIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="M6 8h.01" />
    <path d="M10 8h.01" />
  </svg>
);

export function TitleBar() {
  const [isTauri, setIsTauri] = createSignal(false);
  const [isMaximized, setIsMaximized] = createSignal(false);

  onMount(async () => {
    try {
      const win = getCurrentWindow();
      if (!win) return;
      setIsTauri(true);
      setIsMaximized(await win.isMaximized());
    } catch {
      // Not in Tauri
    }
  });

  const handleMinimize = async () => {
    try {
      await getCurrentWindow().minimize();
    } catch {
      // noop
    }
  };

  const handleToggleMaximize = async () => {
    try {
      const win = getCurrentWindow();
      await win.toggleMaximize();
      setIsMaximized(await win.isMaximized());
    } catch {
      // noop
    }
  };

  const handleClose = async () => {
    try {
      await getCurrentWindow().close();
    } catch {
      // noop
    }
  };

  const handleDrag = async () => {
    try {
      await getCurrentWindow().startDragging();
    } catch {
      // noop
    }
  };

  return (
    <Show when={isTauri()}>
      <div
        class="flex h-9 shrink-0 items-center justify-between bg-sidebar border-b border-sidebar-border/50 select-none"
        onMouseDown={handleDrag}
        onDblClick={handleToggleMaximize}
      >
        {/* Logo + title */}
        <div class="flex items-center gap-2 px-3 h-full">
          <div class="flex aspect-square size-6 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground shrink-0">
            <LogoIcon class="size-3.5" />
          </div>
          <span class="text-sm font-semibold text-sidebar-foreground truncate">
            Glint
          </span>
        </div>

        {/* Window controls */}
        <div class="flex items-center h-full" onMouseDown={(e) => e.stopPropagation()}>
          <button
            class="inline-flex h-full w-11 items-center justify-center text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
            onClick={handleMinimize}
            title="Minimize"
          >
            <MinimizeIcon class="size-3.5" />
          </button>
          <button
            class="inline-flex h-full w-11 items-center justify-center text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
            onClick={handleToggleMaximize}
            title={isMaximized() ? 'Restore' : 'Maximize'}
          >
            <Show when={isMaximized()} fallback={<MaximizeIcon class="size-3.5" />}>
              <RestoreIcon class="size-3.5" />
            </Show>
          </button>
          <button
            class="inline-flex h-full w-11 items-center justify-center text-sidebar-foreground/60 hover:bg-red-500/90 hover:text-white transition-colors"
            onClick={handleClose}
            title="Close"
          >
            <CloseIcon class="size-3.5" />
          </button>
        </div>
      </div>
    </Show>
  );
}
