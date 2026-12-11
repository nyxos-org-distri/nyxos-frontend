import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, FetchHttpClient } from './httpClient';
import type { TokenStorage } from '../storage/tokenStorage';

function createMemoryStorage(initialToken = ''): TokenStorage {
  let token = initialToken;
  return {
    getToken: () => token,
    setToken: (next) => {
      token = next;
    },
    clear: () => {
      token = '';
    },
  };
}

describe('FetchHttpClient (SOLID DIP)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('injects Authorization Bearer header when token exists', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => JSON.stringify({ email: 'vip@nyxos.io' }),
    } as unknown as Response);
    vi.stubGlobal('fetch', fetchMock);

    const client = new FetchHttpClient('https://qa.nyxos.test', createMemoryStorage('jwt-123'));
    const result = await client.request<{ email: string }>('/api/v1/users/me');

    expect(result.email).toBe('vip@nyxos.io');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://qa.nyxos.test/api/v1/users/me',
      expect.objectContaining({
        method: 'GET',
        headers: expect.objectContaining({ Authorization: 'Bearer jwt-123' }),
      })
    );
  });

  it('throws ApiError with backend message when status is not ok', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => JSON.stringify({ message: 'Invalid credentials' }),
    } as unknown as Response);
    vi.stubGlobal('fetch', fetchMock);

    const client = new FetchHttpClient('https://qa.nyxos.test', createMemoryStorage());

    await expect(client.request('/api/v1/auth/login', { method: 'POST', body: {} })).rejects.toThrow(
      ApiError
    );
  });
});
