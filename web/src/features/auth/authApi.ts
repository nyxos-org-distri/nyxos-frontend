import { apiClient, type HttpClient } from '../../core/http/httpClient';
import type { AuthResponse, LoginPayload, NyxosRole, RegisterPayload, UserProfile } from './types';

export interface AuthGateway {
  register(payload: RegisterPayload): Promise<void>;
  login(payload: LoginPayload): Promise<AuthResponse>;
  getCurrentUser(): Promise<UserProfile>;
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

  login(payload: LoginPayload): Promise<AuthResponse> {
    return this.client.request<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: payload,
    });
  }

  getCurrentUser(): Promise<UserProfile> {
    return this.client.request<UserProfile>('/api/v1/users/me');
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