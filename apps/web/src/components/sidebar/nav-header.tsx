import {
  SidebarHeader,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import type { Component } from 'solid-js';

const ExpandIcon = (props: { class?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class={props.class}>
    <rect width="18" height="18" x="3" y="3" rx="2" />
    <path d="M9 3v18" />
    <path d="m14 15 3-3-3-3" />
  </svg>
);

interface NavHeaderProps {
  logo: {
    icon: Component<{ class?: string }>;
    title: string;
    subtitle?: string;
  };
}

export function NavHeader(props: NavHeaderProps) {
  const LogoIcon = props.logo.icon;
  const sidebar = useSidebar();

  const handleLogoClick = () => {
    if (sidebar.state() === 'collapsed') {
      sidebar.toggleSidebar();
    }
  };

  return (
    <SidebarHeader class="border-b border-sidebar-border/50">
      <div class="flex items-center gap-1 p-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2 group-data-[collapsible=icon]:py-3">
        {/* Logo area — clickable expand trigger when collapsed */}
        <div
          class="flex items-center gap-2 flex-1 min-w-0 group-data-[collapsible=icon]:flex-none group-data-[collapsible=icon]:cursor-pointer"
          onClick={handleLogoClick}
        >
          <div class="relative flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground shrink-0 overflow-hidden transition-all duration-200 group-data-[collapsible=icon]:size-7 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground">
            {/* Logo icon — fades out on hover in collapsed */}
            <div class="transition-all duration-200 group-data-[collapsible=icon]:group-hover:opacity-0 group-data-[collapsible=icon]:group-hover:scale-75">
              <LogoIcon class="size-4 group-data-[collapsible=icon]:size-5" />
            </div>
            {/* Expand icon — fades in on hover in collapsed */}
            <div class="absolute inset-0 flex items-center justify-center opacity-0 transition-all duration-200 group-data-[collapsible=icon]:group-hover:opacity-100 group-data-[collapsible=icon]:group-hover:scale-100 scale-75">
              <ExpandIcon class="size-5" />
            </div>
          </div>

          {/* Title text — hidden when collapsed */}
          <div class="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
            <span class="truncate font-semibold">{props.logo.title}</span>
            {props.logo.subtitle && (
              <span class="truncate text-xs">{props.logo.subtitle}</span>
            )}
          </div>
        </div>

        <SidebarTrigger class="size-7 group-data-[collapsible=icon]:hidden shrink-0" />
      </div>
    </SidebarHeader>
  );
}
