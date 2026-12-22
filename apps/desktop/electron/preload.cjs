const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('nyxosDesktop', {
  platform: process.platform,
  apiBaseUrl: process.env.NYXOS_API_URL || '',
  env: process.env.NYXOS_ENV || 'QA',
});