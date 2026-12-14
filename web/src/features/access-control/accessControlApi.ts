import { apiClient, type HttpClient } from '../../core/http/httpClient';
import type { ScanDecision, ScanRequest } from './types';

export interface AccessControlGateway {
  scanTicket(payload: ScanRequest): Promise<ScanDecision>;
}

export class HttpAccessControlGateway implements AccessControlGateway {
  constructor(private readonly client: HttpClient) {}

  scanTicket(payload: ScanRequest): Promise<ScanDecision> {
    return this.client.request<ScanDecision>('/api/v1/access/scan', {
      method: 'POST',
      body: payload,
    });
  }
}

export const accessControlGateway: AccessControlGateway = new HttpAccessControlGateway(apiClient);