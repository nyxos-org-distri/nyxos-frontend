/// <reference types="vite/client" />

interface Window {
  __NYXOS_CONFIG__?: {
    env: string;
    apiBaseUrl: string;
  };
}