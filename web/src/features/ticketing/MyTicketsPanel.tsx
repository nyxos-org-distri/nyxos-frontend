import { Badge, Button, Card } from '@nyxos/ui';
import { TicketQr } from './TicketQr';
import type { TicketItem } from './types';

export interface MyTicketsPanelProps {
  tickets: TicketItem[];
  busy: boolean;
  onRefresh: () => void;
  onCancel: (ticketId: string) => void;
}

export function MyTicketsPanel({ tickets, busy, onRefresh, onCancel }: MyTicketsPanelProps) {
  return (
    <Card>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>My Tickets (DynamoDB CQRS)</h2>
        <Button variant="secondary" onClick={onRefresh} disabled={busy}>
          Refresh
        </Button>
      </div>
      {tickets.length === 0 ? (
        <p className="muted">No tickets yet. Purchase one on the left to see the DynamoDB CQRS projection.</p>
      ) : (
        tickets.map((tk) => (
          <div className="ticket-card" key={tk.ticketId}>
            <TicketQr value={tk.qrPayload || `${tk.ticketId}|${tk.eventId}`} />
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{tk.ticketType}</strong>
                <Badge tone={tk.status === 'ISSUED' ? 'st-issued' : 'st-cancelled'}>
                  {tk.status}
                </Badge>
              </div>
              <div className="muted" style={{ marginTop: 4 }}>{tk.eventId}</div>
              <div className="muted" style={{ fontSize: '0.75rem' }}>
                ID: {tk.ticketId.slice(0, 14)}...
              </div>
              {tk.status === 'ISSUED' && (
                <Button
                  variant="danger"
                  style={{ marginTop: 8 }}
                  disabled={busy}
                  onClick={() => onCancel(tk.ticketId)}
                >
                  Cancel Ticket
                </Button>
              )}
            </div>
          </div>
        ))
      )}
    </Card>
  );
}
