import { For, Show } from 'solid-js';
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuAction,
  SidebarGroupAction,
} from '@/components/ui/sidebar';
import { AppSidebar } from './sidebar';
import type { Project } from '@/stores/projects';

/* ─── Icons ─── */
const LogoIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="M6 8h.01" /><path d="M10 8h.01" />
  </svg>
);

const PlusIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M5 12h14" /><path d="M12 5v14" />
  </svg>
);

const FolderIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  </svg>
);

const FolderPlusIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M12 10v6" /><path d="M9 13h6" />
    <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
  </svg>
);

const ChevronRightIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="m9 18 6-6-6-6" />
  </svg>
);

const ChevronDownIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="m6 9 6 6 6-6" />
  </svg>
);

const TerminalIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <polyline points="4 17 10 11 4 5" /><line x1="12" x2="20" y1="19" y2="19" />
  </svg>
);

const CloseIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M18 6 6 18" /><path d="m6 6 12 12" />
  </svg>
);

/* ─── Props ─── */
interface ProjectSidebarProps {
  projects: Project[];
  activeProjectId?: string;
  activeTerminalId?: string;
  expandedProjectIds: string[];
  onAddProject: () => void;
  onCreateTerminal: (projectId: string) => void;
  onSelectProject: (id: string) => void;
  onSelectTerminal: (projectId: string, terminalId: string) => void;
  onRemoveProject: (id: string) => void;
  onRemoveTerminal: (projectId: string, terminalId: string) => void;
  onToggleProject: (id: string) => void;
}

/* ─── Main component ─── */
export function ProjectSidebar(props: ProjectSidebarProps) {
  const activeProject = () =>
    props.projects.find((p) => p.id === props.activeProjectId);

  return (
    <AppSidebar
      logo={{
        icon: LogoIcon,
        title: 'Glint',
        subtitle: 'Terminal Multiplexer',
      }}
      footer={{
        status: {
          label: `${props.projects.length} project${props.projects.length === 1 ? '' : 's'}`,
          color: '#22c55e',
        },
      }}
    >
      {/* ── Projects ── */}
      <SidebarGroup>
        <SidebarGroupLabel>Projects</SidebarGroupLabel>
        <SidebarGroupAction title="Add project" onClick={props.onAddProject}>
          <FolderPlusIcon class="size-4" />
        </SidebarGroupAction>
        <SidebarGroupContent>
          <SidebarMenu>
            <Show
              when={props.projects.length > 0}
              fallback={
                <SidebarMenuItem>
                  <SidebarMenuButton
                    size="sm"
                    class="text-sidebar-foreground/50"
                    onClick={props.onAddProject}
                  >
                    <FolderPlusIcon class="size-4 shrink-0" />
                    <span class="truncate">Add a project</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              }
            >
              <For each={props.projects}>
                {(project) => {
                  const isExpanded = () => props.expandedProjectIds.includes(project.id);
                  const isActive = () => project.id === props.activeProjectId;

                  return (
                    <>
                      {/* Project header */}
                      <SidebarMenuItem>
                        <SidebarMenuButton
                          isActive={isActive()}
                          tooltip={project.name}
                          onClick={() => {
                            props.onSelectProject(project.id);
                            if (!isExpanded()) props.onToggleProject(project.id);
                          }}
                        >
                          <button
                            class="inline-flex h-4 w-4 items-center justify-center rounded-sm text-sidebar-foreground/50 hover:text-sidebar-foreground transition-colors shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              props.onToggleProject(project.id);
                            }}
                          >
                            <Show
                              when={isExpanded()}
                              fallback={<ChevronRightIcon class="size-3.5" />}
                            >
                              <ChevronDownIcon class="size-3.5" />
                            </Show>
                          </button>
                          <FolderIcon class="size-4 shrink-0 text-sidebar-foreground/60" />
                          <span class="truncate">{project.name}</span>
                        </SidebarMenuButton>
                        <SidebarMenuAction
                          showOnHover
                          title={`New terminal in ${project.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            props.onCreateTerminal(project.id);
                          }}
                        >
                          <PlusIcon class="size-4" />
                        </SidebarMenuAction>
                      </SidebarMenuItem>

                      {/* Terminal tabs */}
                      <Show when={isExpanded()}>
                        <For each={project.terminals}>
                          {(terminal) => {
                            const isTermActive = () =>
                              project.id === props.activeProjectId &&
                              terminal.id === props.activeTerminalId;
                            return (
                              <SidebarMenuItem class="pl-6">
                                <SidebarMenuButton
                                  size="sm"
                                  isActive={isTermActive()}
                                  tooltip={terminal.name}
                                  onClick={() =>
                                    props.onSelectTerminal(project.id, terminal.id)
                                  }
                                >
                                  <TerminalIcon class="size-3.5 shrink-0 text-sidebar-foreground/50" />
                                  <span class="truncate text-[11px]">{terminal.name}</span>
                                </SidebarMenuButton>
                                <SidebarMenuAction
                                  showOnHover
                                  title="Close terminal"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    props.onRemoveTerminal(project.id, terminal.id);
                                  }}
                                >
                                  <CloseIcon class="size-3" />
                                </SidebarMenuAction>
                              </SidebarMenuItem>
                            );
                          }}
                        </For>
                      </Show>
                    </>
                  );
                }}
              </For>
            </Show>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    </AppSidebar>
  );
}
