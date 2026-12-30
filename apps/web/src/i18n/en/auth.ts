export default {
  pending: {
    title: 'Checking sign-in',
    description: 'Loading your session and sign-in options.',
  },
  connectionError: {
    title: 'Couldn’t connect',
    description: 'Check your connection and try again.',
  },
  signIn: {
    title: 'Sign in to ShipVerdict',
    description: 'You can also create a ShipVerdict account with any option below.',
    continueWith: 'Continue with {{provider}}',
    unavailableTitle: 'Sign-in unavailable',
    unavailableDescription: 'Ask your instance administrator to enable a sign-in provider.',
    errorTitle: 'Sign-in didn’t complete',
    errorDescription: 'Try signing in again.',
  },
  account: {
    title: 'Your account',
    signOut: 'Sign out',
    signOutError: 'Couldn’t sign out. Try again.',
  },
} as const;
