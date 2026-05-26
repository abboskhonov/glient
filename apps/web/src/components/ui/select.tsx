import { Select as SelectPrimitive } from '@kobalte/core';
import { splitProps, type ComponentProps } from 'solid-js';
import { cn } from '@/lib/utils';

const Select = SelectPrimitive.Root;

function SelectValue(props: ComponentProps<typeof SelectPrimitive.Value>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      class={cn('flex flex-1 text-left', local.class)}
      {...rest}
    />
  );
}

function SelectTrigger(
  props: ComponentProps<typeof SelectPrimitive.Trigger> & {
    size?: 'sm' | 'default';
  }
) {
  const [local, rest] = splitProps(props, ['class', 'size']);
  const size = local.size ?? 'default';

  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      class={cn(
        'flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-"])]:size-4',
        size === 'default' && 'h-8',
        size === 'sm' && 'h-7 rounded-[min(var(--radius-md),10px)]',
        local.class
      )}
      {...rest}
    />
  );
}

function SelectContent(props: ComponentProps<typeof SelectPrimitive.Content>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        class={cn(
          'isolate z-50 max-h-(--available-height) w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[expanded]:zoom-in-95 data-[closed]:animate-out data-[closed]:fade-out-0 data-[closed]:zoom-out-95 relative bg-popover/70 before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit] before:backdrop-blur-2xl before:backdrop-saturate-150 **:data-[slot$=-item]:focus:bg-foreground/10 **:data-[slot$=-item]:data-highlighted:bg-foreground/10 **:data-[slot$=-separator]:bg-foreground/5 **:data-[slot$=-trigger]:focus:bg-foreground/10 **:data-[slot$=-trigger]:aria-expanded:bg-foreground/10! **:data-[variant=destructive]:focus:bg-foreground/10! **:data-[variant=destructive]:text-accent-foreground! **:data-[variant=destructive]:**:text-accent-foreground!',
          local.class
        )}
        {...rest}
      >
        <SelectPrimitive.Listbox />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectItem(props: ComponentProps<typeof SelectPrimitive.Item>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      class={cn(
        'relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*="size-")]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2',
        local.class
      )}
      {...rest}
    />
  );
}

function SelectItemLabel(props: ComponentProps<typeof SelectPrimitive.ItemLabel>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <SelectPrimitive.ItemLabel
      data-slot="select-item-label"
      class={cn('flex flex-1 shrink-0 gap-2 whitespace-nowrap', local.class)}
      {...rest}
    />
  );
}

function SelectItemIndicator(props: ComponentProps<typeof SelectPrimitive.ItemIndicator>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <SelectPrimitive.ItemIndicator
      data-slot="select-item-indicator"
      class={cn(
        'pointer-events-none absolute right-2 flex size-4 items-center justify-center',
        local.class
      )}
      {...rest}
    >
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
        class="size-4"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
    </SelectPrimitive.ItemIndicator>
  );
}

function SelectSection(props: ComponentProps<typeof SelectPrimitive.Section>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <SelectPrimitive.Section
      data-slot="select-section"
      class={cn('scroll-my-1 p-1', local.class)}
      {...rest}
    />
  );
}

function SelectSectionLabel(props: ComponentProps<typeof SelectPrimitive.Section>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <SelectPrimitive.Section
      data-slot="select-label"
      class={cn('px-1.5 py-1 text-xs text-muted-foreground', local.class)}
      {...rest}
    />
  );
}

function SelectSeparator(props: ComponentProps<'div'>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <div
      data-slot="select-separator"
      class={cn('pointer-events-none -mx-1 my-1 h-px bg-border', local.class)}
      {...rest}
    />
  );
}

export {
  Select,
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemLabel,
  SelectSection,
  SelectSectionLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
