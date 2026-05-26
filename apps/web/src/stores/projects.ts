import { createSignal } from 'solid-js';
import { invoke } from '@tauri-apps/api/core';
import { listen, type UnlistenFn } from '@tauri-apps/api/event';

export interface TerminalTab {
  id: string;
  name: string;
  sessionId: string; // empty while spawning
  active: boolean;
}

export interface Project {
  id: string;
  name: string;
  path: string;
  color?: string;
  terminals: TerminalTab[];
  activeTerminalId?: string;
}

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

const PROJECTS_KEY = 'glint-projects';
const ACTIVE_PROJECT_KEY = 'glint-active-project';

function loadProjects(): Project[] {
  try {
    const stored = localStorage.getItem(PROJECTS_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as Project[];
      // Sessions don't survive reloads, so strip terminal state
      return parsed.map((p) => ({ ...p, terminals: [], activeTerminalId: undefined }));
    }
  } catch (e) {
    console.error('Failed to load projects from localStorage:', e);
  }
  return [];
}

function loadActiveProjectId(projects: Project[]): string | undefined {
  try {
    const stored = localStorage.getItem(ACTIVE_PROJECT_KEY);
    if (stored && projects.some((p) => p.id === stored)) {
      return stored;
    }
  } catch (e) {
    console.error('Failed to load active project from localStorage:', e);
  }
  return undefined;
}

const initialProjects = loadProjects();
const [projects, _setProjects] = createSignal<Project[]>(initialProjects);
const [activeProjectId, _setActiveProjectId] = createSignal<string | undefined>(loadActiveProjectId(initialProjects));

function setProjects(value: Project[] | ((prev: Project[]) => Project[])) {
  const next = typeof value === 'function' ? (value as (prev: Project[]) => Project[])(projects()) : value;
  _setProjects(next);
  try {
    localStorage.setItem(PROJECTS_KEY, JSON.stringify(next));
  } catch (e) {
    console.error('Failed to save projects:', e);
  }
}

function setActiveProjectId(value: string | undefined | ((prev: string | undefined) => string | undefined)) {
  const next = typeof value === 'function' ? (value as (prev: string | undefined) => string | undefined)(activeProjectId()) : value;
  _setActiveProjectId(next as any);
  try {
    if (next) localStorage.setItem(ACTIVE_PROJECT_KEY, next);
    else localStorage.removeItem(ACTIVE_PROJECT_KEY);
  } catch (e) {
    console.error('Failed to save active project:', e);
  }
}

// Listen for session-closed events from Rust
let unlistenClosed: UnlistenFn | null = null;

async function initListener() {
  if (unlistenClosed) return;
  unlistenClosed = await listen(
    'session-closed',
    (event: { payload: string }) => {
      const closedSessionId = event.payload;
      setProjects((prev) =>
        prev.map((p) => ({
          ...p,
          terminals: p.terminals.map((t) =>
            t.sessionId === closedSessionId ? { ...t, name: t.name + ' (closed)' } : t
          ),
        }))
      );
    }
  );
}

initListener().catch(console.error);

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
          if (t.sessionId) {
            invoke('kill_session', { sessionId: t.sessionId }).catch(console.error);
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

    /** Add terminal instantly — spawn shell in background */
    addTerminal(projectId: string, name?: string) {
      const project = projects().find((p) => p.id === projectId);
      if (!project) return;

      const terminalId = generateId();
      const terminalName = name || `terminal ${project.terminals.length + 1}`;

      // 1. Show tab immediately
      const placeholder: TerminalTab = {
        id: terminalId,
        name: terminalName,
        sessionId: '',
        active: false,
      };

      setProjects((prev) =>
        prev.map((p) =>
          p.id === projectId
            ? {
                ...p,
                terminals: [...p.terminals, placeholder],
                activeTerminalId: terminalId,
              }
            : p
        )
      );

      // 2. Spawn shell in background
      invoke<string>('create_session', {
        name: `${project.name}: ${terminalName}`,
        projectPath: project.path,
        workspaceId: projectId,
        cols: 80,
        rows: 24,
      }).then((sessionId) => {
        setProjects((prev) =>
          prev.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  terminals: p.terminals.map((t) =>
                    t.id === terminalId ? { ...t, sessionId } : t
                  ),
                }
              : p
          )
        );
      }).catch((err) => {
        console.error('Failed to spawn shell:', err);
        setProjects((prev) =>
          prev.map((p) =>
            p.id === projectId
              ? {
                  ...p,
                  terminals: p.terminals.map((t) =>
                    t.id === terminalId ? { ...t, name: t.name + ' (failed)' } : t
                  ),
                }
              : p
          )
        );
      });

      return placeholder;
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
      const project = projects().find((p) => p.id === projectId);
      if (!project) return;

      const terminal = project.terminals.find((t) => t.id === terminalId);
      if (terminal?.sessionId) {
        invoke('kill_session', { sessionId: terminal.sessionId }).catch(console.error);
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
