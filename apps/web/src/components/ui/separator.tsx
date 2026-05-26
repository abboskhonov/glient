import { splitProps, type ComponentProps } from 'solid-js';
import { cn } from '@/lib/utils';

function Separator(props: ComponentProps<'div'>) {
  const [local, rest] = splitProps(props, ['class']);

  return (
    <div
      data-slot="separator"
      class={cn('h-px w-full bg-border', local.class)}
      {...rest}
    />
  );
}

export { Separator };
