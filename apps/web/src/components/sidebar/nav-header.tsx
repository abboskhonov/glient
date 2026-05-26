import {
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { Component } from 'solid-js';

interface NavHeaderProps {
  logo: {
    icon: Component<{ class?: string }>;
    title: string;
    subtitle?: string;
  };
}

export function NavHeader(props: NavHeaderProps) {
  const LogoIcon = props.logo.icon;

  return (
    <SidebarHeader class="border-b border-sidebar-border/50">
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          >
            <div class="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shrink-0">
              <LogoIcon class="size-4" />
            </div>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-semibold">{props.logo.title}</span>
              {props.logo.subtitle && (
                <span class="truncate text-xs">{props.logo.subtitle}</span>
              )}
            </div>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  );
}
