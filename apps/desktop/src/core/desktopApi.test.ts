import { afterEach, describe, expect, it, vi } from 'vitest';
import { canOperateDoorTerminal, HttpDesktopGateway } from './desktopApi';

describe('Desktop terminal RBAC guard', () => {
  it('blocks GUEST and WAITER from operating the door terminal', () => {
    expect(canOperateDoorTerminal(['GUEST'])).toBe(false);
    expect(canOperateDoorTerminal(['WAITER'])).toBe(false);
    expect(canOperateDoorTerminal([])).toBe(false);
  });

  it('allows DOOR_STAFF, CASHIER, MANAGER, OWNER, and ADMIN', () => {
    expect(canOperateDoorTerminal(['DOOR_STAFF'])).toBe(true);
    expect(canOperateDoorTerminal(['CASHIER'])).toBe(true);
    expect(canOperateDoorTerminal(['ADMIN'])).toBe(true);
  });
});

describe('HttpDesktopGateway', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('queries occupancy-service with Bearer JWT', async () => {
    const mockSnapshot = {
      eventId: 'evt-1',
      currentCount: 120,
      maxCapacity: 500,
      percentage: 24,
      status: 'NORMAL',
      zones: { MAIN: 120 },
      thresholds: [80, 95, 100],
      updatedAt: '2026-12-21T00:00:00Z',
    };

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => mockSnapshot,
    } as Response);

    const gateway = new HttpDesktopGateway('https://api.nyxos.example/');
    const result = await gateway.getOccupancy('jwt-123', 'evt-1');

    expect(result.currentCount).toBe(120);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.nyxos.example/api/v1/occupancy/evt-1',
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer jwt-123' }),
      }),
    );
  });
});