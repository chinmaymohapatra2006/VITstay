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

const rawApiUrl = import.meta.env.VITE_API_BASE_URL;

if (import.meta.env.PROD && !(rawApiUrl || '').trim()) {
  console.warn(
    '[VITStay] VITE_API_BASE_URL is not set; defaulting to http://localhost:5000/api. Set VITE_API_BASE_URL in Vercel Environment Variables to your Render API URL.'
  );
}

export const env = {
  apiBaseUrl: normalizeApiBaseUrl(rawApiUrl),
  appName: import.meta.env.VITE_APP_NAME || 'VITStay',
} as const;
