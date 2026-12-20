import { describe, expect, it } from 'vitest';
import { accessStatus } from './model';

describe('access approval', () => {
  it('requires a valid status bound to the current email', () => {
    expect(accessStatus({ status: 'approved', email: 'member@example.test' }, 'member@example.test')).toBe('approved');
    expect(accessStatus({ status: 'approved', email: 'old@example.test' }, 'member@example.test')).toBe('invalid');
    expect(accessStatus({ status: true, email: 'member@example.test' }, 'member@example.test')).toBe('invalid');
    expect(accessStatus(undefined, 'member@example.test')).toBe('missing');
    expect(accessStatus({ status: 'revoked', email: 'member@example.test' }, 'member@example.test')).toBe('revoked');
  });
});
