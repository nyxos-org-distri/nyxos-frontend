import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../../core/http/httpClient';
import { HttpAccessControlGateway } from './accessControlApi';

describe('HttpAccessControlGateway', () => {
  it('posts scan payload to /api/v1/access/scan and returns decision', async () => {
    const mockClient: HttpClient = {
      request: vi.fn().mockResolvedValue({
        scanId: 'scan-1',
        ticketId: 'tkt-123',
        eventId: 'nyxos-opening-night',
        gateId: 'MAIN-GATE-01',
        decision: 'GRANTED',
        reason: 'VALID_ENTRY',
        scannedAt: '2026-12-14T15:00:00Z',
      }),
    };

    const gateway = new HttpAccessControlGateway(mockClient);
    const result = await gateway.scanTicket({ ticketId: 'tkt-123', gateId: 'MAIN-GATE-01' });

    expect(mockClient.request).toHaveBeenCalledWith('/api/v1/access/scan', {
      method: 'POST',
      body: { ticketId: 'tkt-123', gateId: 'MAIN-GATE-01' },
    });
    expect(result.decision).toBe('GRANTED');
  });
});