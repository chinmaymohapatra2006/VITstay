function normalizeApiBaseUrl(rawUrl: string | undefined): string {
  const fallback = 'http://localhost:5000/api';
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return fallback;

  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname === '' || parsed.pathname === '/') {
      return `${trimmed}/api`;
    }
    return trimmed;
  } catch {
    return trimmed;
  }
}

export const env = {
  apiBaseUrl: normalizeApiBaseUrl(import.meta.env.VITE_API_BASE_URL),
  appName: import.meta.env.VITE_APP_NAME || 'VITStay',
} as const;
