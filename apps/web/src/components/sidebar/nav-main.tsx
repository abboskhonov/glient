import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { NavItem } from './types';

interface NavMainProps {
  items: NavItem[];
}

export function NavMain(props: NavMainProps) {
  return (
    <SidebarGroup>
      <SidebarMenu>
        {props.items.map((item) => {
          const Icon = item.icon;
          return (
            <SidebarMenuItem>
              <SidebarMenuButton
                isActive={item.isActive}
                tooltip={item.title}
              >
                {Icon && <Icon class="size-4 shrink-0" />}
                <span class="truncate">{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </SidebarGroup>
  );
}
