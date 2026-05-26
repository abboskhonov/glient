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
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
  DropdownMenuGroup,
} from '@/components/ui/dropdown-menu';
import { AppSidebar } from './sidebar';
import type { Project } from '@/stores/projects';

/* ─── Agent definitions ─── */
interface AgentOption {
  id: string;
  label: string;
  icon: (props: { class?: string }) => ReturnType<typeof LogoIcon>;
}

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

const SparklesIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .963L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
  </svg>
);

const BotIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M12 8V4H8" /><rect width="16" height="12" x="4" y="8" rx="2" /><path d="M2 14h2" /><path d="M20 14h2" /><path d="M15 13v2" /><path d="M9 13v2" />
  </svg>
);

const CodeIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
  </svg>
);

const FlameIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <path d="M12 2c0 0-1.5 3-1.5 5.5S11 11 11 14c0 0-3-1.5-3-4.5 0 0-1.5 3-1.5 6.5 0 4.5 3.5 6 5.5 6s5.5-1.5 5.5-6c0-3.5-1.5-6.5-1.5-6.5 0 3-3 4.5-3 4.5 0-3 .5-4.5 .5-6.5S12 2 12 2z" />
  </svg>
);

/* ─── Agent list ─── */
const AGENTS: AgentOption[] = [
  { id: 'terminal', label: 'Terminal', icon: TerminalIcon },
  { id: 'claude', label: 'Claude Code', icon: SparklesIcon },
  { id: 'codex', label: 'Codex', icon: CodeIcon },
  { id: 'pi', label: 'Pi', icon: BotIcon },
  { id: 'hermes', label: 'Hermes', icon: FlameIcon },
];

/* ─── Props ─── */
interface ProjectSidebarProps {
  projects: Project[];
  activeProjectId?: string;
  activeTerminalId?: string;
  expandedProjectIds: string[];
  onAddProject: () => void;
  onCreateTerminal: (projectId: string, agent?: string) => void;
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

                        {/* Dropdown for new terminal / agent */}
                        <DropdownMenu>
                          <DropdownMenuTrigger
                            as={SidebarMenuAction}
                            showOnHover
                            title={`New session in ${project.name}`}
                            onClick={(e: Event) => e.stopPropagation()}
                          >
                            <PlusIcon class="size-4" />
                          </DropdownMenuTrigger>
                          <DropdownMenuContent class="min-w-40" align="end">
                            <DropdownMenuGroup>
                              <DropdownMenuLabel>New Session</DropdownMenuLabel>
                              <DropdownMenuSeparator />
                              <For each={AGENTS}>
                                {(agent) => {
                                  const Icon = agent.icon;
                                  return (
                                    <DropdownMenuItem
                                      onSelect={() =>
                                        props.onCreateTerminal(project.id, agent.id)
                                      }
                                    >
                                      <Icon class="size-4 text-muted-foreground" />
                                      <span>{agent.label}</span>
                                    </DropdownMenuItem>
                                  );
                                }}
                              </For>
                            </DropdownMenuGroup>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
