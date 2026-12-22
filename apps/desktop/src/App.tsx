import { useMemo, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  DashboardLayout,
  FooterBar,
  FormField,
  Navbar,
} from '@nyxos/ui';
import {
  canOperateDoorTerminal,
  HttpDesktopGateway,
  type DesktopUser,
  type OccupancySnapshot,
  type ScanDecision,
} from './core/desktopApi';

interface ElectronBridge {
  platform?: string;
  apiBaseUrl?: string;
  env?: string;
}

declare global {
  interface Window {
    nyxosDesktop?: ElectronBridge;
  }
}

const FOOTER_ITEMS = [
  'NyxOS Desktop v1.0',
  'Door & Capacity Terminal',
  'Encrypted Session',
];

export function App() {
  const bridge = window.nyxosDesktop;
  const envLabel = bridge?.env || 'QA';

  const [apiUrl, setApiUrl] = useState(
    bridge?.apiBaseUrl || 'https://ls7lim7vva.execute-api.us-east-1.amazonaws.com',
  );
  const [showConnection, setShowConnection] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [user, setUser] = useState<DesktopUser | null>(null);

  const [eventId, setEventId] = useState('nyxos-opening-night');
  const [ticketId, setTicketId] = useState('');
  const [gateId, setGateId] = useState('MAIN-GATE-01');
  const [lastScan, setLastScan] = useState<ScanDecision | null>(null);
  const [occupancy, setOccupancy] = useState<OccupancySnapshot | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const gateway = useMemo(() => new HttpDesktopGateway(apiUrl), [apiUrl]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const accessToken = await gateway.login(email.trim(), password);
      const profile = await gateway.getProfile(accessToken);
      if (!canOperateDoorTerminal(profile.roles)) {
        setNotice({
          type: 'err',
          text: `Access denied. Staff terminal requires DOOR_STAFF, CASHIER, MANAGER, OWNER, or ADMIN role (current: ${profile.roles.join(', ')}).`,
        });
        return;
      }
      setToken(accessToken);
      setUser(profile);
      setNotice({ type: 'ok', text: `Signed in as ${profile.displayName || profile.email}` });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleScan(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !ticketId.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const decision = await gateway.scanTicket(token, {
        ticketId: ticketId.trim(),
        qrPayload: '',
        gateId: gateId.trim() || 'MAIN-GATE-01',
      });
      setLastScan(decision);
      await handleRefreshOccupancy();
    } catch (err) {
      setNotice({ type: 'err', text: `Scan error: ${(err as Error).message}` });
    } finally {
      setBusy(false);
    }
  }

  async function handleRefreshOccupancy() {
    if (!token || !eventId.trim()) return;
    try {
      const snapshot = await gateway.getOccupancy(token, eventId.trim());
      setOccupancy(snapshot);
    } catch (err) {
      setNotice({ type: 'err', text: `Occupancy fetch error: ${(err as Error).message}` });
    }
  }

  function handleSignOut() {
    setToken('');
    setUser(null);
    setLastScan(null);
    setOccupancy(null);
    setNotice(null);
  }

  return (
    <DashboardLayout
      header={
        <Navbar
          brandTitle="NyxOS Desktop"
          envLabel={envLabel === 'PROD' ? 'LIVE TERMINAL' : `${envLabel} TERMINAL`}
          envTone={envLabel === 'PROD' ? 'env-prod' : 'env-qa'}
          originLabel="Main Entrance Terminal"
          userEmail={user?.email}
          onSignOut={handleSignOut}
        />
      }
      banner={notice ? <Alert type={notice.type} message={notice.text} /> : undefined}
      footer={<FooterBar items={FOOTER_ITEMS} />}
    >
      {!token ? (
        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ margin: 0 }}>Staff Terminal Sign-In</h2>
            <button
              type="button"
              onClick={() => setShowConnection((prev) => !prev)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#9ca3af',
                cursor: 'pointer',
                fontSize: 12,
                textDecoration: 'underline',
              }}
            >
              {showConnection ? 'Hide connection' : 'Connection settings'}
            </button>
          </div>
          <p className="muted" style={{ marginTop: 6 }}>
            Sign in with your staff account to validate tickets and monitor venue capacity.
          </p>
          <form onSubmit={handleLogin}>
            <div className="grid">
              <FormField
                label="Staff Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="staff@nyxos.io"
              />
              <FormField
                label="Password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
              {showConnection && (
                <FormField
                  label="Server Endpoint"
                  value={apiUrl}
                  onChange={(e) => setApiUrl(e.target.value)}
                  placeholder="https://api.nyxos.io"
                />
              )}
            </div>
            <div style={{ marginTop: 14 }}>
              <Button type="submit" disabled={busy || !email.trim() || !password}>
                {busy ? 'Signing in...' : 'Sign In to Terminal'}
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <div className="grid">
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>Door QR Scanner</h2>
              {lastScan && (
                <Badge tone={lastScan.decision === 'GRANTED' ? 'st-issued' : 'st-cancelled'}>
                  {lastScan.decision}
                </Badge>
              )}
            </div>
            <p className="muted">Scan or enter a ticket ID to verify guest entry at the door.</p>
            <form onSubmit={handleScan}>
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
              <div style={{ marginTop: 12 }}>
                <Button type="submit" disabled={busy || !ticketId.trim()}>
                  {busy ? 'Validating...' : 'Validate Entry'}
                </Button>
              </div>
            </form>
            {lastScan && (
              <div style={{ marginTop: 12 }}>
                <Alert
                  type={lastScan.decision === 'GRANTED' ? 'ok' : 'err'}
                  message={`[${lastScan.decision}] ${lastScan.reason} (${lastScan.gateId})`}
                />
              </div>
            )}
          </Card>

          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>Live Venue Occupancy</h2>
              {occupancy && (
                <Badge tone={occupancy.status === 'NORMAL' ? 'st-issued' : 'st-cancelled'}>
                  {occupancy.status}
                </Badge>
              )}
            </div>
            <p className="muted">Real-time capacity count for the active event.</p>
            <FormField
              label="Event ID"
              value={eventId}
              onChange={(e) => setEventId(e.target.value)}
              placeholder="nyxos-opening-night"
            />
            <div style={{ marginTop: 12, marginBottom: 14 }}>
              <Button type="button" disabled={busy} onClick={() => void handleRefreshOccupancy()}>
                Refresh Capacity
              </Button>
            </div>
            {occupancy ? (
              <div>
                <p style={{ fontSize: '1.4rem', fontWeight: 700, margin: '8px 0' }}>
                  {occupancy.currentCount} / {occupancy.maxCapacity} ({occupancy.percentage}%)
                </p>
                <p className="muted">
                  Alert thresholds: {occupancy.thresholds.join('%, ')}%
                </p>
              </div>
            ) : (
              <p className="muted">Click "Refresh Capacity" to load live venue attendance.</p>
            )}
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}

export default App;