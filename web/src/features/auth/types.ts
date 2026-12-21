export type AuthMode = 'login' | 'register';

export const NYXOS_ROLES = [
  'GUEST',
  'WAITER',
  'BARTENDER',
  'DOOR_STAFF',
  'CASHIER',
  'MANAGER',
  'OWNER',
  'ADMIN',
] as const;

export type NyxosRole = (typeof NYXOS_ROLES)[number];

export interface UserProfile {
  id?: string;
  userId?: string;
  email: string;
  displayName?: string;
  status?: string;
  roles?: string[];
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload extends LoginPayload {
  displayName: string;
}

export interface AuthResponse {
  accessToken: string;
}