import { ForbiddenException } from '@nestjs/common';
import { requireAgency, type AuthUser } from '../src/common/auth/auth-user.interface';

const BUYER: AuthUser = {
  sub: 'user-1',
  email: 'buyer@example.com',
  name: 'Buyer',
  role: 'CLIENT',
  agencyId: null,
  membershipId: null,
};

describe('requireAgency', () => {
  it('returns the agency ID for agency users', () => {
    expect(requireAgency({ ...BUYER, role: 'AGENCY_OWNER', agencyId: 'agency-1' })).toBe(
      'agency-1',
    );
  });

  it('throws ForbiddenException instead of a generic 500 error', () => {
    expect(() => requireAgency(BUYER)).toThrow(ForbiddenException);
  });
});
