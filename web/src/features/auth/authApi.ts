import { apiClient, type HttpClient } from '../../core/http/httpClient';
import type {
  AuthResponse,
  ChangePassword2FaPayload,
  LoginPayload,
  NyxosRole,
  OtpChannel,
  OtpDispatchResponse,
  OtpPurpose,
  RegisterPayload,
  ResetPasswordPayload,
  UserProfile,
  VerifiedRegisterPayload,
} from './types';

export interface AuthGateway {
  register(payload: RegisterPayload): Promise<void>;
  requestOtp(target: string, channel: OtpChannel, purpose: OtpPurpose): Promise<OtpDispatchResponse>;
  registerVerified(payload: VerifiedRegisterPayload): Promise<UserProfile>;
  requestPasswordReset(identifier: string, channel: OtpChannel): Promise<OtpDispatchResponse>;
  resetPassword(payload: ResetPasswordPayload): Promise<void>;
  login(payload: LoginPayload): Promise<AuthResponse>;
  getCurrentUser(): Promise<UserProfile>;
  updateProfileName(firstName: string, lastName: string): Promise<UserProfile>;
  changePassword2Fa(payload: ChangePassword2FaPayload): Promise<void>;
  changeEmail2Fa(newEmail: string, otpCode: string): Promise<UserProfile>;
  changePhone2Fa(newPhoneNumber: string, otpCode: string): Promise<UserProfile>;
  listUsers(): Promise<UserProfile[]>;
  updateUserRoles(userId: string, roles: NyxosRole[]): Promise<UserProfile>;
}

export class HttpAuthGateway implements AuthGateway {
  constructor(private readonly client: HttpClient) {}

  async register(payload: RegisterPayload): Promise<void> {
    await this.client.request('/api/v1/auth/register', {
      method: 'POST',
      body: payload,
    });
  }

  requestOtp(target: string, channel: OtpChannel, purpose: OtpPurpose): Promise<OtpDispatchResponse> {
    return this.client.request<OtpDispatchResponse>('/api/v1/auth/otp/request', {
      method: 'POST',
      body: { target, channel, purpose },
    });
  }

  registerVerified(payload: VerifiedRegisterPayload): Promise<UserProfile> {
    return this.client.request<UserProfile>('/api/v1/auth/register/verified', {
      method: 'POST',
      body: payload,
    });
  }

  requestPasswordReset(identifier: string, channel: OtpChannel): Promise<OtpDispatchResponse> {
    return this.client.request<OtpDispatchResponse>('/api/v1/auth/password/forgot', {
      method: 'POST',
      body: { identifier, channel },
    });
  }

  async resetPassword(payload: ResetPasswordPayload): Promise<void> {
    await this.client.request('/api/v1/auth/password/reset', {
      method: 'POST',
      body: payload,
    });
  }

  login(payload: LoginPayload): Promise<AuthResponse> {
    return this.client.request<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: payload,
    });
  }

  getCurrentUser(): Promise<UserProfile> {
    return this.client.request<UserProfile>('/api/v1/users/me/profile');
  }

  updateProfileName(firstName: string, lastName: string): Promise<UserProfile> {
    return this.client.request<UserProfile>('/api/v1/users/me/profile', {
      method: 'PUT',
      body: { firstName, lastName },
    });
  }

  async changePassword2Fa(payload: ChangePassword2FaPayload): Promise<void> {
    await this.client.request('/api/v1/users/me/password', {
      method: 'PUT',
      body: payload,
    });
  }

  changeEmail2Fa(newEmail: string, otpCode: string): Promise<UserProfile> {
    return this.client.request<UserProfile>('/api/v1/users/me/email', {
      method: 'PUT',
      body: { newEmail, otpCode },
    });
  }

  changePhone2Fa(newPhoneNumber: string, otpCode: string): Promise<UserProfile> {
    return this.client.request<UserProfile>('/api/v1/users/me/phone', {
      method: 'PUT',
      body: { newPhoneNumber, otpCode },
    });
  }

  listUsers(): Promise<UserProfile[]> {
    return this.client.request<UserProfile[]>('/api/v1/users');
  }

  updateUserRoles(userId: string, roles: NyxosRole[]): Promise<UserProfile> {
    return this.client.request<UserProfile>(`/api/v1/users/${userId}/roles`, {
      method: 'PUT',
      body: { roles },
    });
  }
}

export const authGateway: AuthGateway = new HttpAuthGateway(apiClient);