import { createSignal, createEffect } from 'solid-js';
import { invoke } from '@tauri-apps/api/core';
import type { IPty } from 'tauri-pty';

export interface TerminalTab {
  id: string;
  name: string;
  active: boolean;
  agent?: string; // e.g. 'claude', 'codex', 'pi', 'hermes'
}

export interface Project {
  id: string;
  name: string;
  path: string;
  color?: string;
  terminals: TerminalTab[];
  activeTerminalId?: string;
}

const STORAGE_KEY = 'glint:projects:v1';
const ACTIVE_KEY = 'glint:active-project';

const COLORS = [
  'bg-red-500', 'bg-orange-500', 'bg-amber-500', 'bg-green-500',
  'bg-emerald-500', 'bg-teal-500', 'bg-cyan-500', 'bg-sky-500',
  'bg-blue-500', 'bg-indigo-500', 'bg-violet-500', 'bg-purple-500',
  'bg-fuchsia-500', 'bg-pink-500', 'bg-rose-500',
];

let colorIndex = 0;
function nextColor(): string {
  const color = COLORS[colorIndex % COLORS.length];
  colorIndex++;
  return color;
}

function generateId(): string {
  return Math.random().toString(36).slice(2, 9);
}

function basename(path: string): string {
  const parts = path.split(/[/\\]/);
  return parts[parts.length - 1] || path;
}

let userShell = '';
export async function getUserShell(): Promise<string> {
  if (userShell) return userShell;
  userShell = await invoke<string>('get_user_shell');
  return userShell;
}

/* ── Persistence helpers ── */

function loadProjects(): Project[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Project[];
    // PTY processes don't survive app restart — strip ephemeral state
    return parsed.map((p) => ({
      ...p,
      terminals: [],
      activeTerminalId: undefined,
    }));
  } catch {
    return [];
  }
}

function loadActiveId(): string | undefined {
  try {
    return localStorage.getItem(ACTIVE_KEY) || undefined;
  } catch {
    return undefined;
  }
}

function persist(projects: Project[], activeId?: string) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    if (activeId) localStorage.setItem(ACTIVE_KEY, activeId);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // storage full or disabled — silently ignore
  }
}

/* ── Signals ── */

const [projects, setProjects] = createSignal<Project[]>(loadProjects());
const [activeProjectId, setActiveProjectId] = createSignal<string | undefined>(loadActiveId());

// Auto-persist whenever state changes
createEffect(() => {
  persist(projects(), activeProjectId());
});

// Pty instances live outside signals — they're not serializable
export const ptyMap = new Map<string, IPty>();

export function useProjects() {
  return {
    projects,
    activeProjectId,
    activeProject: () => projects().find((p) => p.id === activeProjectId()),

    async addProject() {
      const path = await invoke<string | null>('pick_folder_portal');
      if (!path) return;

      const name = basename(path);
      const existing = projects().find((p) => p.path === path);
      if (existing) {
        setActiveProjectId(existing.id);
        return existing;
      }

      const project: Project = {
        id: generateId(),
        name,
        path,
        color: nextColor(),
        terminals: [],
      };
      setProjects((prev) => [...prev, project]);
      setActiveProjectId(project.id);
      return project;
    },

    removeProject(id: string) {
      const project = projects().find((p) => p.id === id);
      if (project) {
        project.terminals.forEach((t) => {
          const pty = ptyMap.get(t.id);
          if (pty) {
            pty.kill();
            ptyMap.delete(t.id);
          }
        });
      }
      setProjects((prev) => {
        const filtered = prev.filter((p) => p.id !== id);
        if (activeProjectId() === id) {
          setActiveProjectId(filtered.length > 0 ? filtered[0].id : undefined);
        }
        return filtered;
      });
    },

    setActive(id: string) {
      setActiveProjectId(id);
    },

    /** Add terminal placeholder to store */
    addTerminal(projectId: string, name?: string, agent?: string): TerminalTab {
      const project = projects().find((p) => p.id === projectId);
      if (!project) throw new Error('Project not found');

      const terminalId = generateId();
      const terminalName = name || `terminal ${project.terminals.length + 1}`;

      const tab: TerminalTab = {
        id: terminalId,
        name: terminalName,
        active: false,
        agent,
      };

      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                terminals: [...p.terminals, tab],
                activeTerminalId: terminalId,
              }
            : p
        )
      );

      return tab;
    },

    setActiveTerminal(projectId: string, terminalId: string) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                activeTerminalId: terminalId,
                terminals: p.terminals.map((t) => ({
                  ...t,
                  active: t.id === terminalId,
                })),
              }
            : p
        )
      );
    },

    removeTerminal(projectId: string, terminalId: string) {
      const pty = ptyMap.get(terminalId);
      if (pty) {
        pty.kill();
        ptyMap.delete(terminalId);
      }

      setProjects((prev) =>
        prev.map((p) => {
          if (p.id !== projectId) return p;
          const filtered = p.terminals.filter((t) => t.id !== terminalId);
          const newActive =
            p.activeTerminalId === terminalId
              ? filtered.length > 0
                ? filtered[filtered.length - 1].id
                : undefined
              : p.activeTerminalId;
          return {
            ...p,
            terminals: filtered.map((t) => ({ ...t, active: t.id === newActive })),
            activeTerminalId: newActive,
          };
        })
      );
    },

    renameTerminal(projectId: string, terminalId: string, name: string) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                terminals: p.terminals.map((t) =>
                  t.id === terminalId ? { ...t, name } : t
                ),
              }
            : p
        )
      );
    },
  };
}
