export type AuthMode = 'login' | 'register';

export interface UserProfile {
  id?: string;
  userId?: string;
  email: string;
  displayName?: string;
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
