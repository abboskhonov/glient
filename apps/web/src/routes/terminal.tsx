import { createFileRoute } from '@tanstack/solid-router';
import {
  SidebarInset,
  SidebarProvider,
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

  const handleNewTab = () => {
    const project = activeProject();
    if (!project) return;
    const terminal = projectsStore.addTerminal(project.id);
    projectsStore.setActiveTerminal(project.id, terminal.id);
  };

  const handleCloseTab = (terminalId: string) => {
    const project = activeProject();
    if (!project) return;
    projectsStore.removeTerminal(project.id, terminalId);
  };

  const handleRemoveTerminal = (_projectId: string, terminalId: string) => {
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

  const handleCreateTerminal = (projectId: string, agent?: string) => {
    const name = agent && agent !== 'terminal' ? agent : undefined;
    const terminal = projectsStore.addTerminal(projectId, name, agent);
    projectsStore.setActiveTerminal(projectId, terminal.id);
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
          activeTerminalId={activeProject()?.activeTerminalId}
          expandedProjectIds={expandedProjectIds()}
          onAddProject={projectsStore.addProject}
          onCreateTerminal={handleCreateTerminal}
          onSelectProject={handleSelectProject}
          onSelectTerminal={(_, terminalId) => handleSelectTab(terminalId)}
          onRemoveProject={handleRemoveProject}
          onRemoveTerminal={handleRemoveTerminal}
          onToggleProject={handleToggleProject}
        />

        <SidebarInset class="m-0 p-0 rounded-none shadow-none">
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
                  projectPath={project().path}
                  terminals={project().terminals}
                  activeTerminalId={project().activeTerminalId}
                  onNewTab={handleNewTab}
                  onCloseTab={handleCloseTab}
                  onSelectTab={handleSelectTab}
                  onTerminalExit={handleCloseTab}
                />
              )}
            </Show>
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
