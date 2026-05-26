import { createSignal, onMount } from 'solid-js';

const STORAGE_KEY = 'glint-theme';

type Theme = 'light' | 'dark' | 'system';

function getSystemTheme(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function getResolvedTheme(theme: Theme): 'light' | 'dark' {
  if (theme === 'system') return getSystemTheme();
  return theme;
}

export function useTheme() {
  const [theme, setThemeState] = createSignal<Theme>('system');

  const applyTheme = (t: Theme) => {
    const resolved = getResolvedTheme(t);
    const root = document.documentElement;
    if (resolved === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  };

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem(STORAGE_KEY, t);
    applyTheme(t);
  };

  onMount(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as Theme | null;
    const initial = stored ?? 'system';
    setThemeState(initial);
    applyTheme(initial);

    const listener = (e: MediaQueryListEvent) => {
      if (theme() === 'system') {
        applyTheme('system');
      }
    };
    window
      .matchMedia('(prefers-color-scheme: dark)')
      .addEventListener('change', listener);

    return () => {
      window
        .matchMedia('(prefers-color-scheme: dark)')
        .removeEventListener('change', listener);
    };
  });

  const resolved = () => getResolvedTheme(theme());
  const toggle = () => {
    setTheme(resolved() === 'dark' ? 'light' : 'dark');
  };

  return { theme, resolved, setTheme, toggle };
}
