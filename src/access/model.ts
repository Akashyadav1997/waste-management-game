export type AccessStatus = 'pending' | 'approved' | 'rejected' | 'revoked';

export function accessStatus(data: Record<string, unknown> | undefined, email: string | null): AccessStatus | 'missing' | 'invalid' {
  if (!data) return 'missing';
  if (!email || data.email !== email) return 'invalid';
  return ['pending', 'approved', 'rejected', 'revoked'].includes(String(data.status))
    ? data.status as AccessStatus : 'invalid';
}

export function accessError(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : '';
  switch (code) {
    case 'auth/invalid-credential': case 'auth/wrong-password': case 'auth/user-not-found':
      return 'Sign-in failed. Check your email and password, or reset your password.';
    case 'auth/email-already-in-use': return 'An account already exists for this email. Please sign in or reset your password.';
    case 'auth/weak-password': case 'auth/password-does-not-meet-requirements': return 'Choose a stronger password that meets the account requirements.';
    case 'auth/invalid-email': return 'Enter a valid email address.';
    case 'auth/too-many-requests': return 'Too many attempts. Please wait before trying again.';
    case 'auth/operation-not-allowed': case 'auth/configuration-not-found': return 'Email sign-in is not enabled yet. Please contact the programme administrator.';
    case 'auth/user-disabled': return 'This account has been disabled. Please contact the programme administrator.';
    case 'permission-denied': return 'Your account is signed in, but the membership service denied access. Ask the programme administrator to check the database access settings. (permission-denied)';
    default: return 'We could not complete that step. Check your connection and try again.';
  }
}
