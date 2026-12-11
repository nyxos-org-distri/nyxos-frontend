import type { ReactNode } from 'react';

export interface DashboardLayoutProps {
  header: ReactNode;
  banner?: ReactNode;
  children: ReactNode;
  footer: ReactNode;
}

export function DashboardLayout({ header, banner, children, footer }: DashboardLayoutProps) {
  return (
    <div className="container">
      {header}
      {banner}
      <main>{children}</main>
      {footer}
    </div>
  );
}
