export interface TokenStorage {
  getToken(): string;
  setToken(token: string): void;
  clear(): void;
}

const STORAGE_KEY = 'nyxos_token';

export class LocalTokenStorage implements TokenStorage {
  getToken(): string {
    return localStorage.getItem(STORAGE_KEY) || '';
  }

  setToken(token: string): void {
    localStorage.setItem(STORAGE_KEY, token);
  }

  clear(): void {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export const tokenStorage: TokenStorage = new LocalTokenStorage();
