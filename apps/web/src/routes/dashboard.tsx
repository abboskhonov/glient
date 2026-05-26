import { createFileRoute, redirect } from '@tanstack/solid-router';

export const Route = createFileRoute('/dashboard')({
  beforeLoad: () => {
    throw redirect({ to: '/terminal' });
  },
});
