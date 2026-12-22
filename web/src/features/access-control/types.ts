export interface ScanRequest {
  ticketId?: string;
  qrPayload?: string;
  gateId?: string;
}

export interface ScanDecision {
  scanId: string;
  ticketId: string;
  eventId: string;
  gateId: string;
  decision: 'GRANTED' | 'DENIED';
  reason: string;
  scannedAt: string;
  ticketType?: string;
  buyerName?: string;
  buyerEmail?: string;
  buyerPhone?: string;
}