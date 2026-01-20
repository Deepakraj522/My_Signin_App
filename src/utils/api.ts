// Domain configuration (separate domains like google.com and youtube.com)
// Use environment variables for production, fallback to local dev URLs
export const DEEPAK1_URL = process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://deepak-1.com:3000';
export const DEEPAK2_URL = process.env.NEXT_PUBLIC_FRONTEND_URL_2 || 'http://deepak-2.com:3001';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://deepak-1.com:5000';

export function getApiBaseUrl(): string {
  return API_URL;
}

export function getCurrentDomain(): string {
  if (typeof window === 'undefined') return 'deepak-1.com';
  return window.location.hostname;
}

export function isDeepak1(): boolean {
  return getCurrentDomain() === 'deepak-1.com';
}

export function isDeepak2(): boolean {
  return getCurrentDomain() === 'deepak-2.com';
}

export function getDeepak1Url(path: string = ''): string {
  return `${DEEPAK1_URL}${path}`;
}

export function getDeepak2Url(path: string = ''): string {
  return `${DEEPAK2_URL}${path}`;
}
