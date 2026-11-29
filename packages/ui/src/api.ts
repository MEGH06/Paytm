// Tiny client for the local demo server (synthetic data only).
// The server runs on the developer machine at port 4000. On a phone running Expo Go we
// reach it through the same LAN host that serves the JS bundle.
import Constants from 'expo-constants';
import { Platform } from 'react-native';

const PORT = 4000;

function resolveHost(): string {
  const hostUri: string | undefined =
    (Constants.expoConfig as any)?.hostUri ?? (Constants as any).expoGoConfig?.debuggerHost ?? undefined;
  if (hostUri) return hostUri.split(':')[0];
  if (Platform.OS === 'web' && typeof window !== 'undefined') return window.location.hostname || 'localhost';
  return 'localhost';
}

export const API_BASE = `http://${resolveHost()}:${PORT}`;

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
  return data as T;
}

export const api = {
  get: <T,>(path: string) => request<T>('GET', path),
  post: <T,>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
};
