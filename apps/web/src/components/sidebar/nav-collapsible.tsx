import { Collapsible } from '@kobalte/core';
import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuBadge,
} from '@/components/ui/sidebar';
import { cn } from '@/lib/utils';
import type { CollapsibleSection } from './types';

interface NavCollapsibleProps {
  sections: CollapsibleSection[];
}

const ChevronDownIcon = (props: { class?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    class={cn('size-4', props.class)}
  >
    <path d="m6 9 6 6 6-6" />
  </svg>
);

export function NavCollapsible(props: NavCollapsibleProps) {
  return (
    <div class="space-y-0">
      {props.sections.map((section) => (
        <Collapsible.Root defaultOpen={section.defaultOpen} class="group/collapsible">
          <SidebarGroup>
            <Collapsible.Trigger class="w-full">
              <SidebarGroupLabel class="text-sm hover:bg-sidebar-accent hover:text-sidebar-accent-foreground cursor-pointer w-full">
                {section.label}
                <ChevronDownIcon class="ml-auto transition-transform group-data-[expanded]/collapsible:rotate-180" />
              </SidebarGroupLabel>
            </Collapsible.Trigger>

            {section.action && (
              <SidebarGroupAction
                title={section.action.label}
                onClick={section.action.onClick}
              >
                <section.action.icon class="size-4" />
              </SidebarGroupAction>
            )}

            <Collapsible.Content>
              <SidebarGroupContent>
                <SidebarMenu>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <SidebarMenuItem>
                        <SidebarMenuButton>
                          {item.color ? (
                            <div
                              class={cn(
                                'h-2 w-2 shrink-0 rounded-full',
                                item.color
                              )}
                            />
                          ) : Icon ? (
                            <Icon class="size-4 shrink-0" />
                          ) : null}
                          <span class="truncate">{item.title}</span>
                          {item.badge ? (
                            <SidebarMenuBadge class="ml-auto bg-primary text-primary-foreground">
                              {item.badge}
                            </SidebarMenuBadge>
                          ) : null}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </Collapsible.Content>
          </SidebarGroup>
        </Collapsible.Root>
      ))}
    </div>
  );
}
