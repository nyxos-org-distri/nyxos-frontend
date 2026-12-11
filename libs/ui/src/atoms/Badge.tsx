import type { ReactNode } from 'react';

export type BadgeTone = 'env-prod' | 'env-qa' | 'env-local' | 'st-issued' | 'st-cancelled';

export interface BadgeProps {
  tone: BadgeTone;
  children: ReactNode;
}

export function Badge({ tone, children }: BadgeProps) {
  const baseClass = tone.startsWith('env-') ? 'env-badge' : 'status-pill';
  return <span className={`${baseClass} ${tone}`}>{children}</span>;
}
