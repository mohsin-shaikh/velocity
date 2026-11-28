import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext } from '@tanstack/react-router';
import { NotFound, Pending, RouteError } from '../components/Feedback';
import { Shell } from '../components/Shell';

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: Shell,
  pendingComponent: Pending,
  errorComponent: RouteError,
  notFoundComponent: NotFound,
});
