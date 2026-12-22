export interface DesktopUser {
  id?: string;
  email: string;
  displayName?: string;
  roles: string[];
}

export interface ScanDecision {
  ticketId: string;
  gateId: string;
  decision: 'GRANTED' | 'DENIED';
  reason: string;
  scannedAt?: string;
}

export interface OccupancySnapshot {
  eventId: string;
  currentCount: number;
  maxCapacity: number;
  percentage: number;
  status: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'FULL';
  zones: Record<string, number>;
  thresholds: number[];
  updatedAt: string;
}

export interface DesktopGateway {
  login(email: string, password: string): Promise<string>;
  getProfile(token: string): Promise<DesktopUser>;
  scanTicket(
    token: string,
    payload: { ticketId: string; qrPayload: string; gateId: string },
  ): Promise<ScanDecision>;
  getOccupancy(token: string, eventId: string): Promise<OccupancySnapshot>;
}

const ALLOWED_TERMINAL_ROLES = ['DOOR_STAFF', 'CASHIER', 'MANAGER', 'OWNER', 'ADMIN'];

export function canOperateDoorTerminal(roles: readonly string[] | undefined): boolean {
  if (!roles || roles.length === 0) {
    return false;
  }
  return roles.some((role) => ALLOWED_TERMINAL_ROLES.includes(role));
}

export class HttpDesktopGateway implements DesktopGateway {
  constructor(private readonly baseUrl: string) {}

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const normalizedBase = this.baseUrl.replace(/\/+$/, '');
    const res = await fetch(`${normalizedBase}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init.headers || {}),
      },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`HTTP ${res.status}: ${text || res.statusText}`);
    }
    return (await res.json()) as T;
  }

  async login(email: string, password: string): Promise<string> {
    const data = await this.request<{ accessToken: string }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return data.accessToken;
  }

  getProfile(token: string): Promise<DesktopUser> {
    return this.request<DesktopUser>('/api/v1/users/me', {
      headers: { Authorization: `Bearer ${token}` },
    });
  }

  scanTicket(
    token: string,
    payload: { ticketId: string; qrPayload: string; gateId: string },
  ): Promise<ScanDecision> {
    return this.request<ScanDecision>('/api/v1/access/scan', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
    });
  }

  getOccupancy(token: string, eventId: string): Promise<OccupancySnapshot> {
    return this.request<OccupancySnapshot>(`/api/v1/occupancy/${encodeURIComponent(eventId)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  }
}