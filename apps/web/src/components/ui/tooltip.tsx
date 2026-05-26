import { Tooltip as TooltipPrimitive } from '@kobalte/core';
import { splitProps, type ComponentProps, type JSX } from 'solid-js';
import { cn } from '@/lib/utils';

function Tooltip(props: ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

function TooltipTrigger(props: ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent(
  props: ComponentProps<typeof TooltipPrimitive.Content> & {
    hidden?: boolean;
  }
) {
  const [local, rest] = splitProps(props, ['class', 'children', 'hidden']);

  if (local.hidden) {
    return null;
  }

  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        class={cn(
          'z-50 overflow-hidden rounded-md bg-primary px-2 py-1 text-xs text-primary-foreground shadow-xs animate-in fade-in-0 zoom-in-95',
          local.class
        )}
        {...rest}
      >
        {local.children}
        <TooltipPrimitive.Arrow class="fill-primary" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent };
