import { describe, expect, it, vi } from 'vitest';
import type { HttpClient } from '../../core/http/httpClient';
import { HttpAuthGateway } from './authApi';

describe('HttpAuthGateway OTP & 2FA endpoints', () => {
  it('requests registration OTP over EMAIL', async () => {
    const mockClient: HttpClient = {
      request: vi.fn().mockResolvedValue({
        challengeId: 'ch-1',
        channel: 'EMAIL',
        purpose: 'REGISTER',
        expiresInSeconds: 300,
      }),
    };
    const gateway = new HttpAuthGateway(mockClient);

    const res = await gateway.requestOtp('guest@nyxos.io', 'EMAIL', 'REGISTER');

    expect(res.expiresInSeconds).toBe(300);
    expect(mockClient.request).toHaveBeenCalledWith('/api/v1/auth/otp/request', {
      method: 'POST',
      body: { target: 'guest@nyxos.io', channel: 'EMAIL', purpose: 'REGISTER' },
    });
  });

  it('triggers password recovery over WHATSAPP and resets password', async () => {
    const mockClient: HttpClient = {
      request: vi.fn().mockResolvedValue({}),
    };
    const gateway = new HttpAuthGateway(mockClient);

    await gateway.requestPasswordReset('guest@nyxos.io', 'WHATSAPP');
    expect(mockClient.request).toHaveBeenCalledWith('/api/v1/auth/password/forgot', {
      method: 'POST',
      body: { identifier: 'guest@nyxos.io', channel: 'WHATSAPP' },
    });

    await gateway.resetPassword({
      identifier: 'guest@nyxos.io',
      channel: 'WHATSAPP',
      otpCode: '123456',
      newPassword: 'NewPassword2026!',
    });
    expect(mockClient.request).toHaveBeenCalledWith('/api/v1/auth/password/reset', {
      method: 'POST',
      body: {
        identifier: 'guest@nyxos.io',
        channel: 'WHATSAPP',
        otpCode: '123456',
        newPassword: 'NewPassword2026!',
      },
    });
  });
});