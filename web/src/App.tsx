import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface UserProfile {
  id?: string;
  userId?: string;
  email: string;
  displayName?: string;
  roles?: string[];
}

interface TicketType {
  id?: string;
  ticketTypeId?: string;
  name?: string;
  code?: string;
  priceCents?: number;
  quantityTotal?: number;
  quantitySold?: number;
  remaining?: number;
}

interface TicketItem {
  ticketId: string;
  orderId?: string;
  eventId: string;
  ticketType: string;
  status: string;
  qrPayload?: string;
  issuedAt?: string;
}

const runtimeCfg = window.__NYXOS_CONFIG__ || { env: 'LOCAL', apiBaseUrl: '' };
const API_BASE = runtimeCfg.apiBaseUrl || '';
const ENV_NAME = (runtimeCfg.env || 'LOCAL').toUpperCase();

function TicketQr({ value }: { value: string }) {
  const [src, setSrc] = useState<string>('');
  useEffect(() => {
    QRCode.toDataURL(value, { width: 160, margin: 1 })
      .then(setSrc)
      .catch(() => setSrc(''));
  }, [value]);
  return src ? <img className="qr-img" src={src} alt="Ticket QR" /> : <div className="qr-img" />;
}

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem('nyxos_token') || '');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');

  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');

  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [myTickets, setMyTickets] = useState<TicketItem[]>([]);
  const [lastIssuedQr, setLastIssuedQr] = useState<TicketItem | null>(null);

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const envClass =
    ENV_NAME === 'PROD' ? 'env-prod' : ENV_NAME === 'QA' ? 'env-qa' : 'env-local';

  async function apiFetch(path: string, init: RequestInit = {}) {
    const headers: Record<string, string> = {
      ...(init.headers as Record<string, string> | undefined),
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    if (init.body && !headers['Content-Type']) headers['Content-Type'] = 'application/json';

    const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      const msg =
        (data && typeof data === 'object' && ('message' in data || 'error' in data)
          ? String((data as Record<string, unknown>).message || (data as Record<string, unknown>).error)
          : `HTTP ${res.status}`);
      throw new Error(msg);
    }
    return data;
  }

  async function loadCatalog() {
    try {
      const data = await apiFetch('/api/v1/events/nyxos-opening-night/ticket-types');
      const list = Array.isArray(data)
        ? (data as TicketType[])
        : ((data as { value?: TicketType[] })?.value || []);
      setTicketTypes(list);
    } catch (e) {
      setNotice({ type: 'err', text: `Could not load catalog: ${(e as Error).message}` });
    }
  }

  async function loadProfileAndTickets() {
    if (!token) return;
    try {
      const me = (await apiFetch('/api/v1/users/me')) as UserProfile;
      setUser(me);
      const tks = await apiFetch('/api/v1/tickets/me');
      const list = Array.isArray(tks)
        ? (tks as TicketItem[])
        : ((tks as { value?: TicketItem[] })?.value || []);
      setMyTickets(list);
    } catch {
      localStorage.removeItem('nyxos_token');
      setToken('');
      setUser(null);
    }
  }

  useEffect(() => {
    loadCatalog();
  }, []);

  useEffect(() => {
    if (token) {
      loadProfileAndTickets();
    } else {
      setUser(null);
      setMyTickets([]);
    }
  }, [token]);

  async function handleAuthSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      if (authTab === 'register') {
        await apiFetch('/api/v1/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, displayName, password }),
        });
        setNotice({
          type: 'ok',
          text: 'Account created in Active Directory + RDS (Kafka welcome event sent to n8n). Signing you in...',
        });
      }
      const loginRes = (await apiFetch('/api/v1/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })) as { accessToken: string };
      localStorage.setItem('nyxos_token', loginRes.accessToken);
      setToken(loginRes.accessToken);
      setNotice({ type: 'ok', text: `Authenticated against Active Directory (${ENV_NAME})` });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleBuyTicket(tt: TicketType) {
    const id = tt.id || tt.ticketTypeId;
    if (!id) return;
    setBusy(true);
    setNotice(null);
    try {
      const idemKey = `web-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const order = (await apiFetch('/api/v1/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': idemKey },
        body: JSON.stringify({ ticketTypeId: id, quantity: 1 }),
      })) as { orderId: string; tickets?: TicketItem[] };

      const issued = order.tickets && order.tickets[0] ? order.tickets[0] : null;
      setLastIssuedQr(issued);
      setNotice({
        type: 'ok',
        text: `Order ${order.orderId.slice(0, 8)} ISSUED! Stored in RDS, projected to DynamoDB, and sent to n8n via Kafka.`,
      });
      await Promise.all([loadCatalog(), loadProfileAndTickets()]);
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleCancelTicket(ticketId: string) {
    setBusy(true);
    setNotice(null);
    try {
      await apiFetch(`/api/v1/tickets/${ticketId}/cancel`, { method: 'POST' });
      setNotice({ type: 'ok', text: `Ticket ${ticketId.slice(0, 8)} cancelled and updated in CQRS read model.` });
      await Promise.all([loadCatalog(), loadProfileAndTickets()]);
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem('nyxos_token');
    setToken('');
    setUser(null);
    setLastIssuedQr(null);
    setNotice(null);
  }

  return (
    <div className="container">
      <header className="topbar">
        <div className="brand">
          <h1>NyxOS</h1>
          <span className={`env-badge ${envClass}`}>{ENV_NAME} ENVIRONMENT</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span className="muted">{window.location.origin}</span>
          {user && (
            <>
              <span style={{ fontSize: '0.88rem', fontWeight: 600 }}>{user.email}</span>
              <button className="secondary" onClick={handleLogout}>Sign Out</button>
            </>
          )}
        </div>
      </header>

      {notice && (
        <div className={`alert ${notice.type === 'ok' ? 'alert-ok' : 'alert-err'}`}>
          {notice.text}
        </div>
      )}

      {!token ? (
        <div className="grid">
          <section className="card">
            <div className="tabs">
              <button
                type="button"
                className={`tab ${authTab === 'login' ? 'active' : ''}`}
                onClick={() => setAuthTab('login')}
              >
                Sign In (Active Directory)
              </button>
              <button
                type="button"
                className={`tab ${authTab === 'register' ? 'active' : ''}`}
                onClick={() => setAuthTab('register')}
              >
                Register Guest
              </button>
            </div>
            <form onSubmit={handleAuthSubmit}>
              <label>Email</label>
              <input
                type="email"
                required
                placeholder="guest@nyxos.io"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              {authTab === 'register' && (
                <>
                  <label>Display Name</label>
                  <input
                    type="text"
                    required
                    placeholder="VIP Guest"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </>
              )}
              <label>Password</label>
              <input
                type="password"
                required
                placeholder="NyxosPass2026!"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button className="primary" type="submit" disabled={busy}>
                {busy
                  ? 'Authenticating...'
                  : authTab === 'login'
                  ? 'Sign In & Issue RS256 JWT'
                  : 'Create AD Account & Sign In'}
              </button>
            </form>
          </section>

          <section className="card">
            <h2>Live Event Catalog — NyxOS Opening Night</h2>
            <p className="muted">
              Public endpoint served via Amazon API Gateway → NGINX Ingress → ticketing-service (EKS).
            </p>
            {ticketTypes.map((tt, idx) => {
              const price = tt.priceCents !== undefined ? `$${(tt.priceCents / 100).toFixed(2)}` : '—';
              const avail =
                tt.remaining !== undefined
                  ? tt.remaining
                  : tt.quantityTotal !== undefined && tt.quantitySold !== undefined
                  ? tt.quantityTotal - tt.quantitySold
                  : null;
              return (
                <div className="ticket-type-row" key={tt.id || tt.ticketTypeId || idx}>
                  <div>
                    <strong>{tt.name || tt.code || 'Ticket'}</strong>
                    <div className="muted">
                      {avail !== null ? `${avail} available` : 'Available'}
                    </div>
                  </div>
                  <strong>{price}</strong>
                </div>
              );
            })}
          </section>
        </div>
      ) : (
        <>
          {lastIssuedQr && (
            <div className="card" style={{ marginBottom: 20, borderColor: '#22c55e' }}>
              <h2>Latest Signed QR Ticket Issued</h2>
              <div className="ticket-card" style={{ marginBottom: 0 }}>
                <TicketQr value={lastIssuedQr.qrPayload || lastIssuedQr.ticketId} />
                <div>
                  <strong>{lastIssuedQr.ticketType} — {lastIssuedQr.eventId}</strong>
                  <div className="muted">Ticket ID: {lastIssuedQr.ticketId}</div>
                  <div className="muted">Signed JWT QR Payload ready for door validation</div>
                </div>
              </div>
            </div>
          )}

          <div className="grid">
            <section className="card">
              <h2>Buy Tickets — NyxOS Opening Night</h2>
              <p className="muted">
                ACID write in RDS PostgreSQL (optimistic locking + Idempotency-Key) + Kafka Outbox → n8n.
              </p>
              {ticketTypes.map((tt, idx) => {
                const price = tt.priceCents !== undefined ? `$${(tt.priceCents / 100).toFixed(2)}` : '—';
                const avail =
                  tt.remaining !== undefined
                    ? tt.remaining
                    : tt.quantityTotal !== undefined && tt.quantitySold !== undefined
                    ? tt.quantityTotal - tt.quantitySold
                    : null;
                return (
                  <div className="ticket-type-row" key={tt.id || tt.ticketTypeId || idx}>
                    <div>
                      <strong>{tt.name || tt.code || 'Ticket'}</strong>
                      <div className="muted">
                        {price} {avail !== null ? `· ${avail} left` : ''}
                      </div>
                    </div>
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={() => handleBuyTicket(tt)}
                    >
                      Buy 1 Ticket
                    </button>
                  </div>
                );
              })}
            </section>

            <section className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h2 style={{ margin: 0 }}>My Tickets (DynamoDB CQRS)</h2>
                <button className="secondary" onClick={loadProfileAndTickets} disabled={busy}>
                  Refresh
                </button>
              </div>
              {myTickets.length === 0 ? (
                <p className="muted">No tickets yet. Purchase one on the left to see the DynamoDB CQRS projection.</p>
              ) : (
                myTickets.map((tk) => (
                  <div className="ticket-card" key={tk.ticketId}>
                    <TicketQr value={tk.qrPayload || `${tk.ticketId}|${tk.eventId}`} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{tk.ticketType}</strong>
                        <span className={`status-pill ${tk.status === 'ISSUED' ? 'st-issued' : 'st-cancelled'}`}>
                          {tk.status}
                        </span>
                      </div>
                      <div className="muted" style={{ marginTop: 4 }}>{tk.eventId}</div>
                      <div className="muted" style={{ fontSize: '0.75rem' }}>ID: {tk.ticketId.slice(0, 14)}...</div>
                      {tk.status === 'ISSUED' && (
                        <button
                          className="danger"
                          style={{ marginTop: 8 }}
                          disabled={busy}
                          onClick={() => handleCancelTicket(tk.ticketId)}
                        >
                          Cancel Ticket
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </section>
          </div>
        </>
      )}

      <footer className="footer-chips">
        <span className="chip">Amazon API Gateway HTTPS</span>
        <span className="chip">EKS 1.31 + Amazon ECR</span>
        <span className="chip">Active Directory LDAPS + RS256</span>
        <span className="chip">CQRS: RDS PostgreSQL + DynamoDB</span>
        <span className="chip">Apache Kafka → n8n</span>
      </footer>
    </div>
  );
}