/**
 * NEXVAULT Central API Configuration
 * Supports Local Development, Vercel Frontend, and Render Backend Deployments.
 */
(function (window) {
  'use strict';

  // 1. Check for manual override in localStorage or window
  // Allows testing any backend URL without modifying code:
  // In DevTools console: NexVaultAPI.setBackendUrl('https://your-app.onrender.com')
  const getStoredOverride = function () {
    try {
      return localStorage.getItem('NEXVAULT_API_URL');
    } catch (e) {
      return null;
    }
  };

  // 2. Default Render Production Backend URL
  // Can be adjusted if a default custom domain is used
  const DEFAULT_RENDER_BACKEND = 'https://nexvault-backend.onrender.com';

  function resolveBaseUrl() {
    // Priority 1: Window object override (e.g. injected at build or script level)
    if (window.__NEXVAULT_API_URL__) {
      return window.__NEXVAULT_API_URL__.replace(/\/+$/, '');
    }

    // Priority 2: Stored override in localStorage
    const stored = getStoredOverride();
    if (stored) {
      return stored.replace(/\/+$/, '');
    }

    // Priority 3: Local environment
    const host = window.location.hostname;
    const port = window.location.port;

    // Running directly from localhost or 127.0.0.1
    if (host === 'localhost' || host === '127.0.0.1' || host === '') {
      // If served from backend server itself (port 5001)
      if (port === '5001') {
        return '';
      }
      // If frontend served on a separate local dev server (e.g., Live Server port 5500)
      return 'http://localhost:5001';
    }

