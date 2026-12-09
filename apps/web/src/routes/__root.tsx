import { Group } from '@mantine/core';
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import { ColorSchemeControl } from '@/components/ColorSchemeControl';

const RootLayout = () => (
  <>
    <Group component="nav" justify="space-between" px="sm" py="xs">
      <Link to="/" className="[&.active]:font-bold">
        Home
      </Link>
      <ColorSchemeControl />
    </Group>
    <hr />
    <Outlet />
    <TanStackRouterDevtools />
  </>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
});
