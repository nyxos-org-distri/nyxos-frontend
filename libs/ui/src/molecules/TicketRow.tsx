import type { ReactNode } from 'react';

export interface TicketRowProps {
  title: string;
  subtitle: string;
  trailing: ReactNode;
}

export function TicketRow({ title, subtitle, trailing }: TicketRowProps) {
  return (
    <div className="ticket-type-row">
      <div>
        <strong>{title}</strong>
        <div className="muted">{subtitle}</div>
      </div>
      {trailing}
    </div>
  );
}
