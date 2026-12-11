import type { ReactNode } from 'react';

export interface ChipProps {
  children: ReactNode;
}

export function Chip({ children }: ChipProps) {
  return <span className="chip">{children}</span>;
}
