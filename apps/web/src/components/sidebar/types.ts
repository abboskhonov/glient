import type { Component } from 'solid-js';

export interface NavItem {
  id: string;
  title: string;
  icon?: Component<{ class?: string }>;
  url?: string;
  isActive?: boolean;
}

export interface CollapsibleItem {
  id: string;
  title: string;
  href: string;
  icon?: Component<{ class?: string }>;
  color?: string;
  badge?: string | number;
}

export interface CollapsibleSection {
  id: string;
  label: string;
  items: CollapsibleItem[];
  defaultOpen?: boolean;
  action?: {
    icon: Component<{ class?: string }>;
    label: string;
    onClick?: () => void;
  };
}

export interface SidebarData {
  navMain: NavItem[];
  navCollapsible: CollapsibleSection[];
}
