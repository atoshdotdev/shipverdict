import { useSuspenseQuery } from '@tanstack/react-query';
import { createFileRoute, Navigate } from '@tanstack/react-router';
import { SignedInAccount } from '@/features/auth/components/signed-in-account';
import { sessionQueryOptions } from '@/features/auth/queries';

export const Route = createFileRoute('/_authenticated/')({
  component: Index,
});

function Index() {
  const { data: session } = useSuspenseQuery(sessionQueryOptions);

  if (!session) return <Navigate to="/login" replace />;

  return <SignedInAccount user={session.user} />;
}
