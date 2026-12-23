import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Card, DashboardLayout, FooterBar, Navbar, type BadgeTone } from '@nyxos/ui';
import { getRuntimeConfig } from '../core/config/runtimeConfig';
import { tokenStorage } from '../core/storage/tokenStorage';
import { accessControlGateway } from '../features/access-control/accessControlApi';
import { DoorScannerPanel } from '../features/access-control/DoorScannerPanel';
import type { ScanDecision } from '../features/access-control/types';
import { AccountSettingsPanel } from '../features/auth/AccountSettingsPanel';
import { AdminRolesPanel } from '../features/auth/AdminRolesPanel';
import { authGateway } from '../features/auth/authApi';
import { AuthPanel } from '../features/auth/AuthPanel';
import { canBuyTickets, canManageRoles, canScanDoor } from '../features/auth/rbac';
import type {
  ChangePassword2FaPayload,
  NyxosRole,
  OtpChannel,
  OtpPurpose,
  ResetPasswordPayload,
  UserProfile,
  VerifiedRegisterPayload,
} from '../features/auth/types';
import { CatalogPanel } from '../features/ticketing/CatalogPanel';
import { LatestTicketBanner } from '../features/ticketing/LatestTicketBanner';
import { MyTicketsPanel } from '../features/ticketing/MyTicketsPanel';
import { ticketingGateway } from '../features/ticketing/ticketingApi';
import type { TicketItem, TicketType } from '../features/ticketing/types';

const DEFAULT_EVENT_SLUG = 'nyxos-opening-night';

const FOOTER_ITEMS = [
  'NyxOS Nightlife Platform',
  'Verified Identity & 2FA',
  'Instant QR Passes',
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
  const [showSettings, setShowSettings] = useState(false);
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

  async function handleLogin(email: string, password: string) {
    setBusy(true);
    setNotice(null);
    try {
      const { accessToken } = await authGateway.login({ email, password });
      tokenStorage.setToken(accessToken);
      setToken(accessToken);
      setNotice({ type: 'ok', text: 'Signed in successfully.' });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSendRegisterOtp(email: string) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await authGateway.requestOtp(email, 'EMAIL', 'REGISTER');
      setNotice({
        type: 'ok',
        text: `Verification code sent to ${email} (expires in ${res.expiresInSeconds}s).`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleRegisterVerified(payload: VerifiedRegisterPayload) {
    setBusy(true);
    setNotice(null);
    try {
      await authGateway.registerVerified(payload);
      const { accessToken } = await authGateway.login({
        email: payload.email,
        password: payload.password,
      });
      tokenStorage.setToken(accessToken);
      setToken(accessToken);
      setNotice({
        type: 'ok',
        text: 'Account verified! A welcome message with your details is being sent via WhatsApp.',
      });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleSendResetOtp(identifier: string, channel: OtpChannel) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await authGateway.requestPasswordReset(identifier, channel);
      setNotice({
        type: 'ok',
        text: `Recovery code sent via ${channel} (expires in ${res.expiresInSeconds}s).`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleResetPassword(payload: ResetPasswordPayload) {
    setBusy(true);
    setNotice(null);
    try {
      await authGateway.resetPassword(payload);
      setNotice({ type: 'ok', text: 'Password updated. You can now sign in.' });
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
      const buyerName =
        user?.displayName ||
        [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
        user?.email;
      const order = await ticketingGateway.purchaseTicket(id, 1, undefined, {
        buyerName,
        buyerPhone: user?.phoneNumber,
      });
      setLastIssuedQr(order.tickets?.[0] ?? null);
      setLastScan(null);
      setNotice({
        type: 'ok',
        text: `Ticket issued (${order.orderId.slice(0, 8)}). Your QR pass is ready and sent to WhatsApp.`,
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
      setNotice({ type: 'ok', text: `Ticket ${ticketId.slice(0, 8)} cancelled.` });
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

  async function handleRequestOtp(target: string, channel: OtpChannel, purpose: OtpPurpose) {
    setBusy(true);
    setNotice(null);
    try {
      const res = await authGateway.requestOtp(target, channel, purpose);
      setNotice({
        type: 'ok',
        text: `2FA code sent via ${channel} (expires in ${res.expiresInSeconds}s).`,
      });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdateName(firstName: string, lastName: string) {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await authGateway.updateProfileName(firstName, lastName);
      setUser(updated);
      setNotice({ type: 'ok', text: 'Profile name updated.' });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePassword(payload: ChangePassword2FaPayload) {
    setBusy(true);
    setNotice(null);
    try {
      await authGateway.changePassword2Fa(payload);
      setNotice({ type: 'ok', text: 'Password updated with 2FA verification.' });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleChangeEmail(newEmail: string, otpCode: string) {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await authGateway.changeEmail2Fa(newEmail, otpCode);
      setUser(updated);
      setNotice({ type: 'ok', text: `Email updated to ${updated.email}.` });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function handleChangePhone(newPhoneNumber: string, otpCode: string) {
    setBusy(true);
    setNotice(null);
    try {
      const updated = await authGateway.changePhone2Fa(newPhoneNumber, otpCode);
      setUser(updated);
      setNotice({ type: 'ok', text: 'WhatsApp number updated.' });
    } catch (err) {
      setNotice({ type: 'err', text: (err as Error).message });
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
    setShowSettings(false);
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
          envLabel={env === 'PROD' ? 'LIVE' : env}
          envTone={envTone}
          originLabel="Nightlife Passes"
          userEmail={user?.email}
          onSignOut={handleLogout}
        />
      }
      banner={notice ? <Alert type={notice.type} message={notice.text} /> : undefined}
      footer={<FooterBar items={FOOTER_ITEMS} />}
    >
      {!token ? (
        <div className="grid">
          <AuthPanel
            busy={busy}
            onLogin={handleLogin}
            onSendRegisterOtp={handleSendRegisterOtp}
            onRegisterVerified={handleRegisterVerified}
            onSendResetOtp={handleSendResetOtp}
            onResetPassword={handleResetPassword}
          />
          <CatalogPanel ticketTypes={ticketTypes} canPurchase={false} busy={busy} />
        </div>
      ) : (
        <>
          {user && (
            <Card style={{ marginBottom: 16 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <strong>{user.displayName || user.email}</strong>{' '}
                  <span className="muted">({user.email})</span>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <Badge tone="env-qa">{userRoles.join(', ') || 'GUEST'}</Badge>
                  <button
                    type="button"
                    onClick={() => setShowSettings((prev) => !prev)}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.2)',
                      color: '#f9fafb',
                      borderRadius: 8,
                      padding: '6px 12px',
                      cursor: 'pointer',
                    }}
                  >
                    {showSettings ? 'Close Settings' : 'Account Settings'}
                  </button>
                </div>
              </div>
            </Card>
          )}
          {showSettings && user && (
            <AccountSettingsPanel
              profile={user}
              busy={busy}
              onRequestOtp={handleRequestOtp}
              onUpdateName={handleUpdateName}
              onChangePassword={handleChangePassword}
              onChangeEmail={handleChangeEmail}
              onChangePhone={handleChangePhone}
            />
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