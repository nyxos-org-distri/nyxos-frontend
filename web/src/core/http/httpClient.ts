import { getRuntimeConfig } from '../config/runtimeConfig';
import { tokenStorage, type TokenStorage } from '../storage/tokenStorage';

export interface HttpRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  headers?: Record<string, string>;
  body?: unknown;
}

export interface HttpClient {
  request<T>(path: string, options?: HttpRequestOptions): Promise<T>;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class FetchHttpClient implements HttpClient {
  constructor(
    private readonly baseUrl: string,
    private readonly storage: TokenStorage
  ) {}

  async request<T>(path: string, options: HttpRequestOptions = {}): Promise<T> {
    const headers: Record<string, string> = { ...(options.headers || {}) };
    const token = this.storage.getToken();

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    let serializedBody: string | undefined;
    if (options.body !== undefined) {
      headers['Content-Type'] = headers['Content-Type'] || 'application/json';
      serializedBody = JSON.stringify(options.body);
    }

    const response = await fetch(`${this.baseUrl}${path}`, {
      method: options.method || 'GET',
      headers,
      body: serializedBody,
    });

    const rawText = await response.text();
    let parsed: unknown = null;
    try {
      parsed = rawText ? JSON.parse(rawText) : null;
    } catch {
      parsed = rawText;
    }

    if (!response.ok) {
      const errorMessage =
        parsed &&
        typeof parsed === 'object' &&
        ('message' in parsed || 'error' in parsed)
          ? String(
              (parsed as Record<string, unknown>).message ||
                (parsed as Record<string, unknown>).error
            )
          : `HTTP ${response.status}`;
      throw new ApiError(response.status, errorMessage);
    }

    return parsed as T;
  }
}

export const apiClient: HttpClient = new FetchHttpClient(
  getRuntimeConfig().apiBaseUrl,
  tokenStorage
);
