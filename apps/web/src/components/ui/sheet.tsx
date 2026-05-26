import { Dialog as DialogPrimitive } from '@kobalte/core';
import { splitProps, type ComponentProps } from 'solid-js';
import { cn } from '@/lib/utils';

function Sheet(props: ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="sheet" {...props} />;
}

function SheetTrigger(props: ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetContent(
  props: ComponentProps<typeof DialogPrimitive.Content> & {
    side?: 'left' | 'right';
  }
) {
  const [local, rest] = splitProps(props, ['class', 'children', 'side']);
  const side = () => local.side ?? 'left';

  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        data-slot="sheet-overlay"
        class="fixed inset-0 z-50 bg-black/50 data-[expanded]:animate-in data-[expanded]:fade-in-0 data-[closed]:animate-out data-[closed]:fade-out-0"
      />
      <DialogPrimitive.Content
        data-slot="sheet-content"
        data-side={side()}
        class={cn(
          'fixed z-50 h-full bg-sidebar p-0 text-sidebar-foreground shadow-lg transition-all data-[expanded]:animate-in data-[closed]:animate-out',
          side() === 'left'
            ? 'inset-y-0 left-0 w-(--sidebar-width-mobile) data-[expanded]:slide-in-from-left data-[closed]:slide-out-to-left'
            : 'inset-y-0 right-0 w-(--sidebar-width-mobile) data-[expanded]:slide-in-from-right data-[closed]:slide-out-to-right',
          local.class
        )}
        {...rest}
      >
        {local.children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function SheetHeader(props: ComponentProps<'div'>) {
  const [local, rest] = splitProps(props, ['class']);
  return (
    <div
      data-slot="sheet-header"
      class={cn('flex flex-col gap-2 p-4', local.class)}
      {...rest}
    />
  );
}

function SheetTitle(props: ComponentProps<typeof DialogPrimitive.Title>) {
  const [local, rest] = splitProps(props, ['class']);
  return (
    <DialogPrimitive.Title
      data-slot="sheet-title"
      class={cn('text-lg font-semibold text-foreground', local.class)}
      {...rest}
    />
  );
}

function SheetDescription(props: ComponentProps<typeof DialogPrimitive.Description>) {
  const [local, rest] = splitProps(props, ['class']);
  return (
    <DialogPrimitive.Description
      data-slot="sheet-description"
      class={cn('text-sm text-muted-foreground', local.class)}
      {...rest}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
};
