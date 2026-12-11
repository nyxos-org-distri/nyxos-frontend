import { Badge, type BadgeTone } from '../atoms/Badge';
import { Button } from '../atoms/Button';

export interface NavbarProps {
  brandTitle: string;
  envLabel: string;
  envTone: BadgeTone;
  originLabel: string;
  userEmail?: string;
  onSignOut?: () => void;
}

export function Navbar({
  brandTitle,
  envLabel,
  envTone,
  originLabel,
  userEmail,
  onSignOut,
}: NavbarProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <h1>{brandTitle}</h1>
        <Badge tone={envTone}>{envLabel}</Badge>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span className="muted">{originLabel}</span>
        {userEmail && onSignOut && (
          <>
            <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{userEmail}</span>
            <Button variant="secondary" onClick={onSignOut}>
              Sign Out
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
