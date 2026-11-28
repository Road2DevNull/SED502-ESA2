import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_PROXY_TARGET = 'http://localhost:3001';
const WORD_API_ORIGIN = 'https://random-word-api.herokuapp.com';
const DEV_SCRIPT_SOURCES = "'self' 'unsafe-inline'";
const PREVIEW_SCRIPT_SOURCES = "'self'";

/*
*****************************************************************************
*                          createSecurityHeaders                            *
* ------------------------------------------------------------------------- *
* Builds the Content Security Policy and security headers for a server.     *
* Returns: The header map so the dev and preview servers send the same      *
* protections with their own script policy.                                 *
*****************************************************************************
*/
function createSecurityHeaders(scriptSources: string): Record<string, string>
{
  return {
    'Content-Security-Policy': [
      "default-src 'self'",
      `script-src ${scriptSources}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      `connect-src 'self' ${WORD_API_ORIGIN}`,
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  };
}

export default defineConfig({
  plugins: [react()],
  server: {
    headers: createSecurityHeaders(DEV_SCRIPT_SOURCES),
    proxy: { '/api': API_PROXY_TARGET },
  },
  preview: {
    headers: createSecurityHeaders(PREVIEW_SCRIPT_SOURCES),
    proxy: { '/api': API_PROXY_TARGET },
  },
});
