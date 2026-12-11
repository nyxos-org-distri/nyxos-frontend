import { Button, Card, TicketRow } from '@nyxos/ui';
import type { TicketType } from './types';

export interface CatalogPanelProps {
  ticketTypes: TicketType[];
  canPurchase: boolean;
  busy: boolean;
  onBuy?: (ticketType: TicketType) => void;
}

function formatPrice(priceCents?: number): string {
  return priceCents !== undefined ? `$${(priceCents / 100).toFixed(2)}` : '-';
}

function resolveAvailability(tt: TicketType): number | null {
  if (tt.remaining !== undefined) return tt.remaining;
  if (tt.quantityTotal !== undefined && tt.quantitySold !== undefined) {
    return tt.quantityTotal - tt.quantitySold;
  }
  return null;
}

export function CatalogPanel({ ticketTypes, canPurchase, busy, onBuy }: CatalogPanelProps) {
  return (
    <Card>
      <h2>{canPurchase ? 'Buy Tickets - NyxOS Opening Night' : 'Live Event Catalog - NyxOS Opening Night'}</h2>
      <p className="muted">
        {canPurchase
          ? 'ACID write in RDS PostgreSQL (optimistic locking + Idempotency-Key) + Kafka Outbox -> n8n.'
          : 'Public endpoint served via Amazon API Gateway -> NGINX Ingress -> ticketing-service (EKS).'}
      </p>
      {ticketTypes.map((tt, idx) => {
        const price = formatPrice(tt.priceCents);
        const avail = resolveAvailability(tt);
        const subtitle = canPurchase
          ? `${price}${avail !== null ? ` · ${avail} left` : ''}`
          : avail !== null
            ? `${avail} available`
            : 'Available';

        return (
          <TicketRow
            key={tt.id || tt.ticketTypeId || idx}
            title={tt.name || tt.code || 'Ticket'}
            subtitle={subtitle}
            trailing={
              canPurchase && onBuy ? (
                <Button variant="secondary" disabled={busy} onClick={() => onBuy(tt)}>
                  Buy 1 Ticket
                </Button>
              ) : (
                <strong>{price}</strong>
              )
            }
          />
        );
      })}
    </Card>
  );
}
