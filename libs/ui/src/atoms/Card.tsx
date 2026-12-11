import type { CSSProperties, ReactNode } from 'react';

export interface CardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function Card({ children, className = '', style }: CardProps) {
  return (
    <section className={`card ${className}`.trim()} style={style}>
      {children}
    </section>
  );
}
