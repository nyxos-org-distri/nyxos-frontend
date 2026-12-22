import { useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, FormField } from '@nyxos/ui';
import type { ScanDecision } from './types';

export interface DoorScannerPanelProps {
  suggestedTicketId?: string;
  suggestedQrPayload?: string;
  busy: boolean;
  lastDecision: ScanDecision | null;
  onScan: (ticketId: string, qrPayload: string, gateId: string) => Promise<void>;
}

export function DoorScannerPanel({
  suggestedTicketId,
  suggestedQrPayload,
  busy,
  lastDecision,
  onScan,
}: DoorScannerPanelProps) {
  const [ticketId, setTicketId] = useState(suggestedTicketId || '');
  const [gateId, setGateId] = useState('MAIN-GATE-01');

  useEffect(() => {
    if (suggestedTicketId) {
      setTicketId(suggestedTicketId);
    }
  }, [suggestedTicketId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ticketId.trim() && !suggestedQrPayload) return;
    await onScan(ticketId.trim(), suggestedQrPayload || '', gateId.trim() || 'MAIN-GATE-01');
  }

  return (
    <Card style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>Door QR Access Control</h2>
        {lastDecision && (
          <Badge tone={lastDecision.decision === 'GRANTED' ? 'st-issued' : 'st-cancelled'}>
            {lastDecision.decision}
          </Badge>
        )}
      </div>
      <p className="muted" style={{ marginBottom: 14 }}>
        Scan or enter a ticket ID to validate entry and verify the ticket holder.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="grid">
          <FormField
            label="Ticket ID"
            value={ticketId}
            onChange={(e) => setTicketId(e.target.value)}
            placeholder="Scan or paste ticket ID"
          />
          <FormField
            label="Gate ID"
            value={gateId}
            onChange={(e) => setGateId(e.target.value)}
            placeholder="MAIN-GATE-01"
          />
        </div>
        <div style={{ marginTop: 12 }}>
          <Button type="submit" disabled={busy || !ticketId.trim()}>
            {busy ? 'Validating...' : 'Validate Entry'}
          </Button>
        </div>
      </form>

      {lastDecision && (
        <div style={{ marginTop: 14 }}>
          <Alert
            type={lastDecision.decision === 'GRANTED' ? 'ok' : 'err'}
            message={`[${lastDecision.decision}] ${lastDecision.reason} - Gate: ${lastDecision.gateId}`}
          />
          {(lastDecision.buyerName || lastDecision.ticketType) && (
            <div
              style={{
                marginTop: 10,
                padding: 12,
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.14)',
              }}
            >
              <strong>Holder: {lastDecision.buyerName || lastDecision.buyerEmail || 'Guest'}</strong>
              <div className="muted">
                Category: {lastDecision.ticketType || 'GENERAL'}
                {lastDecision.buyerEmail ? ` | ${lastDecision.buyerEmail}` : ''}
                {lastDecision.buyerPhone ? ` | ${lastDecision.buyerPhone}` : ''}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}