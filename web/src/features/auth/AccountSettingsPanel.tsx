import { useEffect, useState, type FormEvent } from 'react';
import { Badge, Button, Card, FormField } from '@nyxos/ui';
import type { ChangePassword2FaPayload, OtpChannel, OtpPurpose, UserProfile } from './types';

export interface AccountSettingsPanelProps {
  profile: UserProfile;
  busy: boolean;
  onRequestOtp: (target: string, channel: OtpChannel, purpose: OtpPurpose) => Promise<void>;
  onUpdateName: (firstName: string, lastName: string) => Promise<void>;
  onChangePassword: (payload: ChangePassword2FaPayload) => Promise<void>;
  onChangeEmail: (newEmail: string, otpCode: string) => Promise<void>;
  onChangePhone: (newPhoneNumber: string, otpCode: string) => Promise<void>;
}

export function AccountSettingsPanel({
  profile,
  busy,
  onRequestOtp,
  onUpdateName,
  onChangePassword,
  onChangeEmail,
  onChangePhone,
}: AccountSettingsPanelProps) {
  const [firstName, setFirstName] = useState(profile.firstName || '');
  const [lastName, setLastName] = useState(profile.lastName || '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdChannel, setPwdChannel] = useState<OtpChannel>('EMAIL');
  const [pwdOtp, setPwdOtp] = useState('');

  const [newEmail, setNewEmail] = useState('');
  const [emailOtp, setEmailOtp] = useState('');

  const [newPhone, setNewPhone] = useState(profile.phoneNumber || '');
  const [phoneOtp, setPhoneOtp] = useState('');

  useEffect(() => {
    setFirstName(profile.firstName || '');
    setLastName(profile.lastName || '');
    setNewPhone(profile.phoneNumber || '');
  }, [profile]);

  async function handleNameSubmit(e: FormEvent) {
    e.preventDefault();
    await onUpdateName(firstName.trim(), lastName.trim());
  }

  async function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    await onChangePassword({
      currentPassword,
      newPassword,
      channel: pwdChannel,
      otpCode: pwdOtp.trim(),
    });
    setCurrentPassword('');
    setNewPassword('');
    setPwdOtp('');
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    await onChangeEmail(newEmail.trim(), emailOtp.trim());
    setNewEmail('');
    setEmailOtp('');
  }

  async function handlePhoneSubmit(e: FormEvent) {
    e.preventDefault();
    await onChangePhone(newPhone.trim(), phoneOtp.trim());
    setPhoneOtp('');
  }

  return (
    <Card style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Account Settings & 2FA Security</h2>
        <Badge tone={profile.emailVerified ? 'st-issued' : 'env-qa'}>
          {profile.emailVerified ? 'Email Verified' : 'Unverified'}
        </Badge>
      </div>

      <div className="grid">
        <form onSubmit={handleNameSubmit}>
          <h3 style={{ marginTop: 0 }}>Personal Details</h3>
          <FormField
            label="First Name"
            required
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
          <FormField
            label="Last Name"
            required
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
          <Button type="submit" disabled={busy}>
            Save Profile Name
          </Button>
        </form>

        <form onSubmit={handlePasswordSubmit}>
          <h3 style={{ marginTop: 0 }}>Change Password (2FA)</h3>
          <FormField
            label="Current Password"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />
          <FormField
            label="New Password"
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 10 }}>
            <div style={{ flex: 1 }}>
              <FormField
                label="2FA OTP Code"
                required
                maxLength={6}
                value={pwdOtp}
                onChange={(e) => setPwdOtp(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => {
                const target =
                  pwdChannel === 'WHATSAPP' && profile.phoneNumber
                    ? profile.phoneNumber
                    : profile.email;
                void onRequestOtp(target, pwdChannel, 'PASSWORD_CHANGE');
              }}
            >
              Send OTP
            </Button>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <select
              value={pwdChannel}
              onChange={(e) => setPwdChannel(e.target.value as OtpChannel)}
              style={{
                padding: '8px 10px',
                borderRadius: 8,
                background: '#111827',
                color: '#f9fafb',
                border: '1px solid rgba(255,255,255,0.16)',
              }}
            >
              <option value="EMAIL">Email</option>
              <option value="WHATSAPP">WhatsApp</option>
            </select>
            <Button type="submit" disabled={busy}>
              Update Password
            </Button>
          </div>
        </form>

        <form onSubmit={handleEmailSubmit}>
          <h3 style={{ marginTop: 0 }}>Update Email (2FA)</h3>
          <FormField
            label="New Email"
            type="email"
            required
            value={newEmail}
            onChange={(e) => setNewEmail(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 10 }}>
            <div style={{ flex: 1 }}>
              <FormField
                label="OTP Code"
                required
                maxLength={6}
                value={emailOtp}
                onChange={(e) => setEmailOtp(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !newEmail.trim()}
              onClick={() => void onRequestOtp(newEmail.trim(), 'EMAIL', 'EMAIL_CHANGE')}
            >
              Send OTP
            </Button>
          </div>
          <Button type="submit" disabled={busy}>
            Verify & Change Email
          </Button>
        </form>

        <form onSubmit={handlePhoneSubmit}>
          <h3 style={{ marginTop: 0 }}>Update WhatsApp Number (2FA)</h3>
          <FormField
            label="WhatsApp Phone"
            type="tel"
            required
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end', marginBottom: 10 }}>
            <div style={{ flex: 1 }}>
              <FormField
                label="OTP Code"
                required
                maxLength={6}
                value={phoneOtp}
                onChange={(e) => setPhoneOtp(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !newPhone.trim()}
              onClick={() => void onRequestOtp(newPhone.trim(), 'WHATSAPP', 'PHONE_CHANGE')}
            >
              Send OTP
            </Button>
          </div>
          <Button type="submit" disabled={busy}>
            Verify & Change Phone
          </Button>
        </form>
      </div>
    </Card>
  );
}