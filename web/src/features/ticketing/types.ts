export interface TicketType {
  id?: string;
  ticketTypeId?: string;
  name?: string;
  code?: string;
  priceCents?: number;
  quantityTotal?: number;
  quantitySold?: number;
  remaining?: number;
}

export interface TicketItem {
  ticketId: string;
  orderId?: string;
  eventId: string;
  ticketType: string;
  status: string;
  qrPayload?: string;
  issuedAt?: string;
}

export interface OrderResponse {
  orderId: string;
  tickets?: TicketItem[];
}
