import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../../core/http/httpClient';
import { HttpTicketingGateway } from './ticketingApi';

describe('HttpTicketingGateway', () => {
  it('unwraps object responses with value array for catalog', async () => {
    const mockClient: HttpClient = {
      request: vi.fn().mockResolvedValue({ value: [{ id: 'vip-1', name: 'VIP', priceCents: 7500 }] }),
    };

    const gateway = new HttpTicketingGateway(mockClient);
    const catalog = await gateway.listTicketTypes('nyxos-opening-night');

    expect(catalog).toHaveLength(1);
    expect(catalog[0].name).toBe('VIP');
    expect(mockClient.request).toHaveBeenCalledWith('/api/v1/events/nyxos-opening-night/ticket-types');
  });

  it('sends Idempotency-Key header when purchasing a ticket', async () => {
    const mockClient: HttpClient = {
      request: vi.fn().mockResolvedValue({ orderId: 'ord-123', tickets: [] }),
    };

    const gateway = new HttpTicketingGateway(mockClient);
    const res = await gateway.purchaseTicket('vip-1', 1, 'idem-fixed-key');

    expect(res.orderId).toBe('ord-123');
    expect(mockClient.request).toHaveBeenCalledWith('/api/v1/orders', {
      method: 'POST',
      headers: { 'Idempotency-Key': 'idem-fixed-key' },
      body: { ticketTypeId: 'vip-1', quantity: 1 },
    });
  });
});
