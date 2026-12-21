import { useEffect, useState } from 'react';
import { Badge, Button, Card } from '@nyxos/ui';
import { canAssignPrivilegedRole } from './rbac';
import { NYXOS_ROLES, type NyxosRole, type UserProfile } from './types';

export interface AdminRolesPanelProps {
  users: UserProfile[];
  currentUserRoles?: string[];
  busy: boolean;
  onRefresh: () => Promise<void>;
  onUpdateRoles: (userId: string, roles: NyxosRole[]) => Promise<void>;
}

export function AdminRolesPanel({
  users,
  currentUserRoles,
  busy,
  onRefresh,
  onUpdateRoles,
}: AdminRolesPanelProps) {
  const [draftRoles, setDraftRoles] = useState<Record<string, NyxosRole[]>>({});
  const allowPrivileged = canAssignPrivilegedRole(currentUserRoles);

  useEffect(() => {
    const initial: Record<string, NyxosRole[]> = {};
    for (const u of users) {
      const uid = u.id || u.userId;
      if (uid) {
        initial[uid] = (u.roles ?? ['GUEST']).filter((r): r is NyxosRole =>
          NYXOS_ROLES.includes(r as NyxosRole),
        );
      }
    }
    setDraftRoles(initial);
  }, [users]);

  function toggleRole(userId: string, role: NyxosRole) {
    setDraftRoles((prev) => {
      const current = prev[userId] ?? [];
      const exists = current.includes(role);
      const next = exists ? current.filter((r) => r !== role) : [...current, role];
      return { ...prev, [userId]: next };
    });
  }

  return (
    <Card style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>RBAC Role Management (Admin)</h2>
        <Button type="button" disabled={busy} onClick={() => void onRefresh()}>
          Refresh Users
        </Button>
      </div>
      <p className="muted" style={{ marginBottom: 14 }}>
        Assign NyxOS roles stored in RDS and propagated via Kafka (identity.role-changed.v1).
        Users receive updated roles on their next JWT login/refresh.
      </p>

      {users.length === 0 ? (
        <p className="muted">No users loaded yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {users.map((u) => {
            const uid = u.id || u.userId || u.email;
            const selected = draftRoles[uid] ?? [];
            return (
              <div
                key={uid}
                style={{
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 10,
                  padding: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div>
                    <strong>{u.displayName || u.email}</strong>{' '}
                    <span className="muted">({u.email})</span>
                  </div>
                  <Badge tone="env-qa">{(u.roles ?? ['GUEST']).join(', ')}</Badge>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
                  {NYXOS_ROLES.map((role) => {
                    const isPrivileged = role === 'ADMIN' || role === 'OWNER';
                    const disabled = busy || (isPrivileged && !allowPrivileged);
                    return (
                      <label
                        key={role}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13 }}
                      >
                        <input
                          type="checkbox"
                          checked={selected.includes(role)}
                          disabled={disabled}
                          onChange={() => toggleRole(uid, role)}
                        />
                        {role}
                      </label>
                    );
                  })}
                </div>

                <Button
                  type="button"
                  disabled={busy || selected.length === 0}
                  onClick={() => void onUpdateRoles(uid, selected)}
                >
                  Save Roles
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}