import { Card } from '@nyxos/ui';
import { TicketQr } from './TicketQr';
import type { TicketItem } from './types';

export interface LatestTicketBannerProps {
  ticket: TicketItem;
}

export function LatestTicketBanner({ ticket }: LatestTicketBannerProps) {
  return (
    <Card style={{ marginBottom: 20, borderColor: '#22c55e' }}>
      <h2>Latest Signed QR Ticket Issued</h2>
      <div className="ticket-card" style={{ marginBottom: 0 }}>
        <TicketQr value={ticket.qrPayload || ticket.ticketId} />
        <div>
          <strong>{ticket.ticketType} - {ticket.eventId}</strong>
          <div className="muted">Ticket ID: {ticket.ticketId}</div>
          <div className="muted">Signed JWT QR Payload ready for door validation</div>
        </div>
      </div>
    </Card>
  );
}
