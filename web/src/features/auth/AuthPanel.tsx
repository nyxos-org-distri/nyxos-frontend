import { useState, type FormEvent } from 'react';
import { Button, Card, FormField, TabGroup } from '@nyxos/ui';
import type { AuthMode } from './types';

export interface AuthPanelProps {
  busy: boolean;
  onSubmit: (mode: AuthMode, email: string, password: string, displayName: string) => Promise<void>;
}

const AUTH_TABS: { value: AuthMode; label: string }[] = [
  { value: 'login', label: 'Sign In (Active Directory)' },
  { value: 'register', label: 'Register Guest' },
];

export function AuthPanel({ busy, onSubmit }: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onSubmit(mode, email, password, displayName);
  }

  return (
    <Card>
      <TabGroup options={AUTH_TABS} activeValue={mode} onChange={setMode} />
      <form onSubmit={handleSubmit}>
        <FormField
          label="Email"
          type="email"
          required
          placeholder="guest@nyxos.io"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        {mode === 'register' && (
          <FormField
            label="Display Name"
            type="text"
            required
            placeholder="VIP Guest"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        )}
        <FormField
          label="Password"
          type="password"
          required
          placeholder="NyxosPass2026!"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button variant="primary" type="submit" disabled={busy}>
          {busy
            ? 'Authenticating...'
            : mode === 'login'
              ? 'Sign In & Issue RS256 JWT'
              : 'Create AD Account & Sign In'}
        </Button>
      </form>
    </Card>
  );
}
