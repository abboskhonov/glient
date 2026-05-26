import {
  Sidebar,
  SidebarContent,
  SidebarRail,
} from '@/components/ui/sidebar';
import { NavHeader } from './nav-header';
import { NavMain } from './nav-main';
import { NavCollapsible } from './nav-collapsible';
import { NavFooter } from './nav-footer';
import type { NavItem, CollapsibleSection } from './types';
import type { Component, JSX } from 'solid-js';

interface AppSidebarProps {
  logo?: {
    icon: Component<{ class?: string }>;
    title: string;
    subtitle?: string;
  };
  navMain?: NavItem[];
  navCollapsible?: CollapsibleSection[];
  footer?: {
    status?: {
      label: string;
      color?: string;
    };
  };
  side?: 'left' | 'right';
  variant?: 'sidebar' | 'floating' | 'inset';
  children?: JSX.Element;
}

export function AppSidebar(props: AppSidebarProps) {
  return (
    <Sidebar
      side={props.side ?? 'left'}
      variant={props.variant ?? 'sidebar'}
      collapsible="icon"
    >
      {props.logo && <NavHeader logo={props.logo} />}
      <SidebarContent>
        {props.navMain && props.navMain.length > 0 && (
          <NavMain items={props.navMain} />
        )}
        {props.navCollapsible && props.navCollapsible.length > 0 && (
          <NavCollapsible sections={props.navCollapsible} />
        )}
        {props.children}
      </SidebarContent>
      <NavFooter
        status={
          props.footer?.status
            ? {
                icon: 'dot',
                label: props.footer.status.label,
                color: props.footer.status.color,
              }
            : undefined
        }
      />
      <SidebarRail />
    </Sidebar>
  );
}
