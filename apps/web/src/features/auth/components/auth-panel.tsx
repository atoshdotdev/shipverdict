import { Paper, Stack, Text, Title } from '@mantine/core';
import type { ReactNode } from 'react';
import styles from './auth.module.css';

export function AuthPanel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <main className={styles.page}>
      <Paper
        component="section"
        aria-labelledby="auth-heading"
        withBorder
        p={{ base: 'lg', sm: 'xl' }}
        className={styles.panel}
      >
        <Stack gap="xl">
          <Stack gap="xs">
            <Title id="auth-heading" order={1} fz="h2" className={styles.heading}>
              {title}
            </Title>
            {description && <Text c="dimmed">{description}</Text>}
          </Stack>
          {children}
        </Stack>
      </Paper>
    </main>
  );
}
