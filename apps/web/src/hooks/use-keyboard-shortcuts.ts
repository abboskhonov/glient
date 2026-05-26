import { onCleanup, onMount } from 'solid-js';

export interface ShortcutMap {
  [key: string]: () => void;
}

export function useKeyboardShortcuts(shortcuts: ShortcutMap) {
  const handler = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.isContentEditable
    ) {
      return;
    }

    const parts: string[] = [];
    if (e.metaKey || e.ctrlKey) parts.push('mod');
    if (e.shiftKey && e.key.toLowerCase() !== 'shift') parts.push('shift');
    if (e.altKey && e.key.toLowerCase() !== 'alt') parts.push('alt');

    const key = e.key.toLowerCase();
    if (!['meta', 'control', 'shift', 'alt'].includes(key)) {
      parts.push(key);
    }

    const combo = parts.join('+');
    const action = shortcuts[combo];
    if (action) {
      e.preventDefault();
      action();
    }
  };

  onMount(() => {
    document.addEventListener('keydown', handler, true);
  });

  onCleanup(() => {
    document.removeEventListener('keydown', handler, true);
  });
}
