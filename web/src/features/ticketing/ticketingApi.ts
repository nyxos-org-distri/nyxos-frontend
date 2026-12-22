import { apiClient, type HttpClient } from '../../core/http/httpClient';
import type { BuyerMetadata, OrderResponse, TicketItem, TicketType } from './types';

export interface TicketingGateway {
  listTicketTypes(eventSlug: string): Promise<TicketType[]>;
  listMyTickets(): Promise<TicketItem[]>;
  purchaseTicket(
    ticketTypeId: string,
    quantity: number,
    idempotencyKey?: string,
    buyer?: BuyerMetadata
  ): Promise<OrderResponse>;
  cancelTicket(ticketId: string): Promise<void>;
}

function unwrapArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && 'value' in data) {
    const val = (data as { value?: unknown }).value;
    if (Array.isArray(val)) return val as T[];
  }
  return [];
}

export class HttpTicketingGateway implements TicketingGateway {
  constructor(private readonly client: HttpClient) {}

  async listTicketTypes(eventSlug: string): Promise<TicketType[]> {
    const data = await this.client.request<unknown>(`/api/v1/events/${eventSlug}/ticket-types`);
    return unwrapArray<TicketType>(data);
  }

  async listMyTickets(): Promise<TicketItem[]> {
    const data = await this.client.request<unknown>('/api/v1/tickets/me');
    return unwrapArray<TicketItem>(data);
  }

  purchaseTicket(
    ticketTypeId: string,
    quantity: number,
    idempotencyKey = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    buyer?: BuyerMetadata
  ): Promise<OrderResponse> {
    const body: Record<string, unknown> = { ticketTypeId, quantity };
    if (buyer?.buyerName) body.buyerName = buyer.buyerName;
    if (buyer?.buyerPhone) body.buyerPhone = buyer.buyerPhone;

    return this.client.request<OrderResponse>('/api/v1/orders', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body,
    });
  }

  async cancelTicket(ticketId: string): Promise<void> {
    await this.client.request(`/api/v1/tickets/${ticketId}/cancel`, { method: 'POST' });
  }
}

export const ticketingGateway: TicketingGateway = new HttpTicketingGateway(apiClient);