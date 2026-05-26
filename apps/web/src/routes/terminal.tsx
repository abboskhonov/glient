import { createFileRoute } from '@tanstack/solid-router';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar';
import { ProjectSidebar } from '@/components/project-sidebar';
import { TerminalArea } from '@/components/terminal-area';
import { useProjects } from '@/stores/projects';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { Show, createSignal } from 'solid-js';

export const Route = createFileRoute('/terminal')({
  component: TerminalPage,
});

function TerminalPage() {
  const projectsStore = useProjects();
  const [expandedProjectIds, setExpandedProjectIds] = createSignal<string[]>([]);

  const activeProject = () => projectsStore.activeProject();

  const ensureExpanded = (projectId: string) => {
    setExpandedProjectIds((prev) =>
      prev.includes(projectId) ? prev : [...prev, projectId]
    );
  };

  const handleSelectProject = (id: string) => {
    projectsStore.setActive(id);
    ensureExpanded(id);
  };

  const handleNewTab = async () => {
    const project = activeProject();
    if (!project) return;
    const terminal = await projectsStore.addTerminal(project.id);
    if (!terminal) return;
    projectsStore.setActiveTerminal(project.id, terminal.id);
  };

  const handleCloseTab = (terminalId: string) => {
    const project = activeProject();
    if (!project) return;
    projectsStore.removeTerminal(project.id, terminalId);
  };

  const handleSelectTab = (terminalId: string) => {
    const project = activeProject();
    if (!project) return;
    projectsStore.setActiveTerminal(project.id, terminalId);
  };

  const handleToggleProject = (id: string) => {
    setExpandedProjectIds((prev) =>
      prev.includes(id) ? prev.filter((pid) => pid !== id) : [...prev, id]
    );
  };

  const handleRemoveProject = (id: string) => {
    projectsStore.removeProject(id);
  };

  const handleCreateTerminal = (projectId: string) => {
    projectsStore.addTerminal(projectId);
    ensureExpanded(projectId);
  };

  // Keyboard shortcuts
  useKeyboardShortcuts({
    'mod+t': () => {
      const project = activeProject();
      if (!project) return;
      handleNewTab();
    },
    'mod+w': () => {
      const project = activeProject();
      if (!project) return;
      const activeTerminal = project.terminals.find((t) => t.id === project.activeTerminalId);
      if (activeTerminal) {
        handleCloseTab(activeTerminal.id);
      }
    },
    'mod+n': () => {
      projectsStore.addProject();
    },
  });

  return (
    <SidebarProvider defaultOpen={true}>
      <div class="flex min-h-svh w-full">
        <ProjectSidebar
          projects={projectsStore.projects()}
          activeProjectId={projectsStore.activeProjectId()}
          expandedProjectIds={expandedProjectIds()}
          onAddProject={projectsStore.addProject}
          onCreateTerminal={handleCreateTerminal}
          onSelectProject={handleSelectProject}
          onRemoveProject={handleRemoveProject}
          onToggleProject={handleToggleProject}
        />

        <SidebarInset>
          <header class="flex h-9 shrink-0 items-center gap-2 border-b px-3">
            <SidebarTrigger class="-ml-1 size-7" />
            <div class="h-3.5 w-px bg-border mx-0.5" />
            <span class="text-xs font-medium text-muted-foreground truncate">
              {activeProject()?.name ?? 'Glint'}
            </span>
            <Show when={activeProject()?.path}>
              {(path) => (
                <span class="text-[10px] text-muted-foreground/50 truncate ml-1.5">
                  {path()}
                </span>
              )}
            </Show>
          </header>
          <main class="flex flex-1 flex-col overflow-hidden">
            <Show
              when={activeProject()}
              fallback={
                <div class="flex h-full items-center justify-center text-muted-foreground">
                  <div class="text-center space-y-3">
                    <p class="text-lg font-medium">No active project</p>
                    <p class="text-sm">
                      Select a project from the sidebar, or add a new one
                    </p>
                  </div>
                </div>
              }
            >
              {(project) => (
                <TerminalArea
                  terminals={project().terminals}
                  activeTerminalId={project().activeTerminalId}
                  onNewTab={handleNewTab}
                  onCloseTab={handleCloseTab}
                  onSelectTab={handleSelectTab}
                />
              )}
            </Show>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
