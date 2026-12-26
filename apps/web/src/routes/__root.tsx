import { Anchor, Group } from '@mantine/core';
import { ShieldCheckIcon } from '@phosphor-icons/react';
import type { QueryClient } from '@tanstack/react-query';
import { createRootRouteWithContext, Link, Outlet } from '@tanstack/react-router';
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools';
import { ColorSchemeControl } from '@/components/color-scheme-control';

const RootLayout = () => (
  <>
    <Group
      component="header"
      justify="space-between"
      px={{ base: 'md', sm: 'xl' }}
      gap="xs"
      mih={64}
      py="xs"
      style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
    >
      <Anchor component={Link} to="/" underline="never" c="text" fw={700}>
        <Group component="span" gap="xs" wrap="nowrap">
          <ShieldCheckIcon size={21} aria-hidden />
          ShipVerdict
        </Group>
      </Anchor>
      <ColorSchemeControl />
    </Group>
    <Outlet />
    <TanStackRouterDevtools />
  </>
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
});
