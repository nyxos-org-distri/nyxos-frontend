export type RuntimeEnvironment = 'LOCAL' | 'QA' | 'PROD';

export interface RuntimeConfig {
  env: RuntimeEnvironment;
  apiBaseUrl: string;
}

export function getRuntimeConfig(): RuntimeConfig {
  const raw = window.__NYXOS_CONFIG__ || { env: 'LOCAL', apiBaseUrl: '' };
  const normalized = (raw.env || 'LOCAL').toUpperCase();
  const env: RuntimeEnvironment =
    normalized === 'PROD' ? 'PROD' : normalized === 'QA' ? 'QA' : 'LOCAL';

  return {
    env,
    apiBaseUrl: raw.apiBaseUrl || '',
  };
}
