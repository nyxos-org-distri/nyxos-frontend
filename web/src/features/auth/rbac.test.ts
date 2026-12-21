import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../../core/http/httpClient';
import { HttpAuthGateway } from './authApi';
import {
  canAssignPrivilegedRole,
  canBuyTickets,
  canManageRoles,
  canScanDoor,
} from './rbac';

describe('RBAC permission helpers', () => {
  it('allows GUEST to buy tickets but denies door scanning and role management', () => {
    expect(canBuyTickets(['GUEST'])).toBe(true);
    expect(canScanDoor(['GUEST'])).toBe(false);
    expect(canManageRoles(['GUEST'])).toBe(false);
  });

  it('allows DOOR_STAFF to scan at door but denies ticket purchase and role management', () => {
    expect(canScanDoor(['DOOR_STAFF'])).toBe(true);
    expect(canBuyTickets(['DOOR_STAFF'])).toBe(false);
    expect(canManageRoles(['DOOR_STAFF'])).toBe(false);
  });

  it('distinguishes OWNER vs ADMIN privileged role assignment', () => {
    expect(canManageRoles(['OWNER'])).toBe(true);
    expect(canAssignPrivilegedRole(['OWNER'])).toBe(false);
    expect(canAssignPrivilegedRole(['ADMIN'])).toBe(true);
  });
});

describe('HttpAuthGateway RBAC endpoints', () => {
  it('calls GET /api/v1/users and PUT /api/v1/users/{id}/roles', async () => {
    const mockClient: HttpClient = {
      request: vi.fn().mockResolvedValue([]),
    };
    const gateway = new HttpAuthGateway(mockClient);

    await gateway.listUsers();
    expect(mockClient.request).toHaveBeenCalledWith('/api/v1/users');

    await gateway.updateUserRoles('user-123', ['DOOR_STAFF', 'MANAGER']);
    expect(mockClient.request).toHaveBeenCalledWith('/api/v1/users/user-123/roles', {
      method: 'PUT',
      body: { roles: ['DOOR_STAFF', 'MANAGER'] },
    });
  });
});