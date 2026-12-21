import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Card, DashboardLayout, FooterBar, Navbar, type BadgeTone } from '@nyxos/ui';
import { getRuntimeConfig } from '../core/config/runtimeConfig';
import { tokenStorage } from '../core/storage/tokenStorage';
import { accessControlGateway } from '../features/access-control/accessControlApi';
import { DoorScannerPanel } from '../features/access-control/DoorScannerPanel';
import type { ScanDecision } from '../features/access-control/types';
import { AdminRolesPanel } from '../features/auth/AdminRolesPanel';
import { authGateway } from '../features/auth/authApi';
import { AuthPanel } from '../features/auth/AuthPanel';
import { canBuyTickets, canManageRoles, canScanDoor } from '../features/auth/rbac';
import type { AuthMode, NyxosRole, UserProfile } from '../features/auth/types';
import { CatalogPanel } from '../features/ticketing/CatalogPanel';
import { LatestTicketBanner } from '../features/ticketing/LatestTicketBanner';
import { MyTicketsPanel } from '../features/ticketing/MyTicketsPanel';
import { ticketingGateway } from '../features/ticketing/ticketingApi';
import type { TicketItem, TicketType } from '../features/ticketing/types';

const DEFAULT_EVENT_SLUG = 'nyxos-opening-night';

const FOOTER_CHIPS = [
  'Amazon API Gateway HTTPS',
  'EKS 1.31 + Amazon ECR',
  'Active Directory LDAPS + RS256 RBAC',
  'CQRS: RDS PostgreSQL + DynamoDB',
  'Apache Kafka -> n8n + Access Control',
];

export function NyxosHomePage() {
  const { env } = getRuntimeConfig();
  const envTone: BadgeTone = env === 'PROD' ? 'env-prod' : env === 'QA' ? 'env-qa' : 'env-local';

  const [token, setToken] = useState<string>(() => tokenStorage.getToken());
  const [user, setUser] = useState<UserProfile | null>(null);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [ticketTypes, setTicketTypes] = useState<TicketType[]>([]);
  const [myTickets, setMyTickets] = useState<TicketItem[]>([]);
  const [lastIssuedQr, setLastIssuedQr] = useState<TicketItem | null>(null);
  const [lastScan, setLastScan] = useState<ScanDecision | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadCatalog = useCallback(async () => {
    try {
      const list = await ticketingGateway.listTicketTypes(DEFAULT_EVENT_SLUG);
      setTicketTypes(list);
    } catch (e) {
      setNotice({ type: 'err', text: `Could not load catalog: ${(e as Error).message}` });
    }
  }, []);

  const loadAdminUsers = useCallback(async () => {
    try {
      const list = await authGateway.listUsers();
      setAdminUsers(list);
    } catch (e) {
      setNotice({ type: 'err', text: `Could not load users: ${(e as Error).message}` });
    }
  }, []);

  const loadProfileAndTickets = useCallback(async () => {
    if (!token) return;
    try {
      const [me, tickets] = await Promise.all([
        authGateway.getCurrentUser(),
        ticketingGateway.listMyTickets(),
      ]);
      setUser(me);
      setMyTickets(tickets);
      if (canManageRoles(me.roles)) {
        const users = await authGateway.listUsers();
        setAdminUsers(users);
      } else {
        setAdminUsers([]);
      }
    } catch {
      tokenStorage.clear();
      setToken('');
      setUser(null);
      setAdminUsers([]);
      setMyTickets([]);
    }
  }, [token]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (token) {
      void loadProfileAndTickets();
    } else {
      setUser(null);
      setAdminUsers([]);
      setMyTickets([]);
    }
  }, [token, loadProfileAndTickets]);

  async function handleAuth(mode: AuthMode, email: string, password: string, displayName: string) {
    setBusy(true);
    setNotice(null);
    try {
      if (mode === 'register') {
        await authGateway.register({ email, displayName, password });
        setNotice({
          type: 'ok',
          text: 'Account created in Active Directory + RDS (Kafka welcome event sent to n8n). Signing you in...',
        });
      }
      const { accessToken } = await authGateway.login({ email, password });
      tokenStorage.setToken(accessToken);
      setToken(accessToken);
      setNotice({ type: 'ok', text: `Authenticated against Active Directory (${env})` });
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
      const order = await ticketingGateway.purchaseTicket(id, 1);
      setLastIssuedQr(order.tickets?.[0] ?? null);
      setLastScan(null);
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
      await ticketingGateway.cancelTicket(ticketId);
      setNotice({
        type: 'ok',
        text: `Ticket ${ticketId.slice(0, 8)} cancelled and updated in CQRS read model.`,
      });
      await Promise.all([loadCatalog(), loadProfileAndTickets()]);
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleDoorScan(ticketId: string, qrPayload: string, gateId: string) {
    setBusy(true);
    try {
      const decision = await accessControlGateway.scanTicket({ ticketId, qrPayload, gateId });
      setLastScan(decision);
    } catch (err) {
      setNotice({ type: 'err', text: `Door scan error: ${(err as Error).message}` });
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateUserRoles(userId: string, roles: NyxosRole[]) {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await authGateway.updateUserRoles(userId, roles);
      setNotice({
        type: 'ok',
        text: `Updated roles for ${updated.email}: ${(updated.roles ?? roles).join(', ')}`,
      });
      await loadProfileAndTickets();
    } catch (err) {
      setNotice({ type: 'err', text: `Role update failed: ${(err as Error).message}` });
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    tokenStorage.clear();
    setToken('');
    setUser(null);
    setAdminUsers([]);
    setLastIssuedQr(null);
    setLastScan(null);
    setNotice(null);
  }

  const userRoles = user?.roles ?? [];

  return (
    <DashboardLayout
      header={
        <Navbar
          brandTitle="NyxOS"
          envLabel={`${env} ENVIRONMENT`}
          envTone={envTone}
          originLabel={window.location.origin}
          userEmail={user?.email}
          onSignOut={handleLogout}
        />
      }
      banner={notice ? <Alert type={notice.type} message={notice.text} /> : undefined}
      footer={<FooterBar items={FOOTER_CHIPS} />}
    >
      {!token ? (
        <div className="grid">
          <AuthPanel busy={busy} onSubmit={handleAuth} />
          <CatalogPanel ticketTypes={ticketTypes} canPurchase={false} busy={busy} />
        </div>
      ) : (
        <>
          {user && (
            <Card style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="muted">RBAC Session ({user.email})</span>
                <Badge tone="env-qa">Roles: {userRoles.join(', ') || 'GUEST'}</Badge>
              </div>
            </Card>
          )}
          {lastIssuedQr && <LatestTicketBanner ticket={lastIssuedQr} />}
          <div className="grid">
            <CatalogPanel
              ticketTypes={ticketTypes}
              canPurchase={canBuyTickets(userRoles)}
              busy={busy}
              onBuy={handleBuyTicket}
            />
            <MyTicketsPanel
              tickets={myTickets}
              busy={busy}
              onRefresh={loadProfileAndTickets}
              onCancel={handleCancelTicket}
            />
          </div>
          {canScanDoor(userRoles) && (
            <DoorScannerPanel
              suggestedTicketId={lastIssuedQr?.ticketId || myTickets[0]?.ticketId}
              suggestedQrPayload={lastIssuedQr?.qrPayload}
              busy={busy}
              lastDecision={lastScan}
              onScan={handleDoorScan}
            />
          )}
          {canManageRoles(userRoles) && (
            <AdminRolesPanel
              users={adminUsers}
              currentUserRoles={userRoles}
              busy={busy}
              onRefresh={loadAdminUsers}
              onUpdateRoles={handleUpdateUserRoles}
            />
          )}
        </>
      )}
    </DashboardLayout>
  );
}