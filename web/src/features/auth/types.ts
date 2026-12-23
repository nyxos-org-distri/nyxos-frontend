export type AuthMode = 'login' | 'register' | 'recover';
export type OtpChannel = 'EMAIL' | 'WHATSAPP';
export type OtpPurpose =
  | 'REGISTER'
  | 'PASSWORD_RESET'
  | 'PASSWORD_CHANGE'
  | 'EMAIL_CHANGE'
  | 'PHONE_CHANGE';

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
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  emailVerified?: boolean;
  phoneVerified?: boolean;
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

export interface VerifiedRegisterPayload {
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber: string;
  password: string;
  otpCode: string;
}

export interface OtpDispatchResponse {
  challengeId: string;
  channel: OtpChannel;
  purpose: OtpPurpose;
  expiresInSeconds: number;
}

export interface ResetPasswordPayload {
  identifier: string;
  channel: OtpChannel;
  otpCode: string;
  newPassword: string;
}

export interface ChangePassword2FaPayload {
  currentPassword: string;
  newPassword: string;
  channel: OtpChannel;
  otpCode: string;
}

export interface AuthResponse {
  accessToken: string;
}