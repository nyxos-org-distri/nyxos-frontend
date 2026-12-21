import type { NyxosRole } from './types';

export function hasAnyRole(
  userRoles: readonly string[] | undefined,
  allowedRoles: readonly NyxosRole[],
): boolean {
  if (!userRoles || userRoles.length === 0) {
    return false;
  }
  return allowedRoles.some((role) => userRoles.includes(role));
}

export function canBuyTickets(roles?: readonly string[]): boolean {
  return hasAnyRole(roles, ['GUEST', 'CASHIER', 'MANAGER', 'OWNER', 'ADMIN']);
}

export function canScanDoor(roles?: readonly string[]): boolean {
  return hasAnyRole(roles, ['DOOR_STAFF', 'MANAGER', 'OWNER', 'ADMIN']);
}

export function canManageRoles(roles?: readonly string[]): boolean {
  return hasAnyRole(roles, ['ADMIN', 'OWNER']);
}

export function canAssignPrivilegedRole(roles?: readonly string[]): boolean {
  return hasAnyRole(roles, ['ADMIN']);
}