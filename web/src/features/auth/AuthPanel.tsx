import { useState, type FormEvent } from 'react';
import { Button, Card, FormField, TabGroup } from '@nyxos/ui';
import type {
  AuthMode,
  OtpChannel,
  ResetPasswordPayload,
  VerifiedRegisterPayload,
} from './types';

export interface AuthPanelProps {
  busy: boolean;
  onLogin: (email: string, password: string) => Promise<void>;
  onSendRegisterOtp: (email: string) => Promise<void>;
  onRegisterVerified: (payload: VerifiedRegisterPayload) => Promise<void>;
  onSendResetOtp: (identifier: string, channel: OtpChannel) => Promise<void>;
  onResetPassword: (payload: ResetPasswordPayload) => Promise<void>;
}

const AUTH_TABS: { value: AuthMode; label: string }[] = [
  { value: 'login', label: 'Sign In' },
  { value: 'register', label: 'Create Account' },
  { value: 'recover', label: 'Forgot Password' },
];

export function AuthPanel({
  busy,
  onLogin,
  onSendRegisterOtp,
  onRegisterVerified,
  onSendResetOtp,
  onResetPassword,
}: AuthPanelProps) {
  const [mode, setMode] = useState<AuthMode>('login');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const [identifier, setIdentifier] = useState('');
  const [resetChannel, setResetChannel] = useState<OtpChannel>('EMAIL');
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetOtpSent, setResetOtpSent] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (mode === 'login') {
      await onLogin(email.trim(), password);
      return;
    }
    if (mode === 'register') {
      await onRegisterVerified({
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phoneNumber: phoneNumber.trim(),
        password,
        otpCode: otpCode.trim(),
      });
      return;
    }
    await onResetPassword({
      identifier: identifier.trim(),
      channel: resetChannel,
      otpCode: resetOtp.trim(),
      newPassword,
    });
  }

  return (
    <Card>
      <TabGroup options={AUTH_TABS} activeValue={mode} onChange={setMode} />

      <form onSubmit={handleSubmit}>
        {mode === 'login' && (
          <>
            <FormField
              label="Email"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <FormField
              label="Password"
              type="password"
              required
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button variant="primary" type="submit" disabled={busy}>
              {busy ? 'Signing in...' : 'Sign In'}
            </Button>
          </>
        )}

        {mode === 'register' && (
          <>
            <div className="grid">
              <FormField
                label="First Name"
                type="text"
                required
                placeholder="First name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
              <FormField
                label="Last Name"
                type="text"
                required
                placeholder="Last name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
            <FormField
              label="WhatsApp Phone Number"
              type="tel"
              required
              placeholder="+593991234567"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
            <FormField
              label="Email"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <FormField
              label="Password"
              type="password"
              required
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 12 }}>
              <div style={{ flex: 1 }}>
                <FormField
                  label="Email Verification Code (OTP)"
                  type="text"
                  required
                  maxLength={6}
                  placeholder="6-digit code"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={busy || !email.trim()}
                onClick={async () => {
                  await onSendRegisterOtp(email.trim());
                  setOtpSent(true);
                }}
              >
                {otpSent ? 'Resend Code' : 'Send Email OTP'}
              </Button>
            </div>

            <Button variant="primary" type="submit" disabled={busy || (!otpSent && otpCode.length < 6)}>
              {busy ? 'Verifying...' : 'Verify & Create Account'}
            </Button>
          </>
        )}

        {mode === 'recover' && (
          <>
            <FormField
              label="Email or Phone Number"
              type="text"
              required
              placeholder="name@example.com or +593..."
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
            />
            <div style={{ marginBottom: 12 }}>
              <label className="muted" style={{ display: 'block', marginBottom: 6 }}>
                OTP Delivery Channel
              </label>
              <select
                value={resetChannel}
                onChange={(e) => setResetChannel(e.target.value as OtpChannel)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: '#111827',
                  color: '#f9fafb',
                  border: '1px solid rgba(255,255,255,0.16)',
                }}
              >
                <option value="EMAIL">Email</option>
                <option value="WHATSAPP">WhatsApp</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', marginBottom: 12 }}>
              <div style={{ flex: 1 }}>
                <FormField
                  label="Recovery Code (OTP)"
                  type="text"
                  required
                  maxLength={6}
                  placeholder="6-digit code"
                  value={resetOtp}
                  onChange={(e) => setResetOtp(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={busy || !identifier.trim()}
                onClick={async () => {
                  await onSendResetOtp(identifier.trim(), resetChannel);
                  setResetOtpSent(true);
                }}
              >
                {resetOtpSent ? 'Resend Code' : 'Send Recovery OTP'}
              </Button>
            </div>

            <FormField
              label="New Password"
              type="password"
              required
              placeholder="Minimum 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />

            <Button variant="primary" type="submit" disabled={busy}>
              {busy ? 'Updating...' : 'Reset Password'}
            </Button>
          </>
        )}
      </form>
    </Card>
  );
}