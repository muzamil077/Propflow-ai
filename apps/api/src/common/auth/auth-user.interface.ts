import type { Role } from '@propflow/shared';

export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  role: Role;
  agencyId: string | null;
  membershipId: string | null;
}

export function requireAgency(user: AuthUser): string {
  if (!user.agencyId) {
    throw new Error('This action requires an agency account.');
  }
  return user.agencyId;
}
