import { parseLaunchpadInput } from '@/lib/validation';
import type { LaunchpadConfig } from '@/lib/types';

type DecodeOk = { ok: true; data: LaunchpadConfig };
type DecodeError = { ok: false; error: string };

/**
 * Why: Share links should be deterministic so the same config always generates the same URL.
 */
export function encodeShareConfig(config: LaunchpadConfig): string {
  const canonical = canonicalJson(config);
  return encodeBase64Url(canonical);
}

/**
 * Why: Link parsing is user-facing; decode failures should return structured errors instead of throwing.
 */
export function decodeShareConfig(token: string): DecodeOk | DecodeError {
  try {
    if (!token || typeof token !== 'string') {
      return { ok: false, error: 'Missing config token' };
    }

    const json = decodeBase64Url(token);
    const payload = JSON.parse(json);
    const parsed = parseLaunchpadInput(payload);
    return { ok: true, data: parsed };
  } catch {
    return { ok: false, error: 'Invalid share config token' };
  }
}

/**
 * Why: Sales engineers need one-click links they can paste in docs, chat, and decks.
 */
export function buildShareUrl(
  config: LaunchpadConfig,
  origin: string,
  path = '/demo'
): string {
  const normalizedOrigin = origin.endsWith('/') ? origin.slice(0, -1) : origin;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const token = encodeShareConfig(config);
  return `${normalizedOrigin}${normalizedPath}?config=${token}`;
}

/**
 * Why: The app should support loading config from full URLs and query-only strings.
 */
export function parseShareUrl(input: string): DecodeOk | DecodeError {
  try {
    if (!input.trim()) {
      return { ok: false, error: 'Missing URL input' };
    }

    const configParam = extractConfigParam(input);
    if (!configParam) {
      return { ok: false, error: 'Missing config parameter' };
    }

    return decodeShareConfig(configParam);
  } catch {
    return { ok: false, error: 'Invalid share URL' };
  }
}

function extractConfigParam(input: string): string | null {
  const trimmed = input.trim();

  if (trimmed.startsWith('?')) {
    const params = new URLSearchParams(trimmed.slice(1));
    const value = params.get('config');
    return value && value.trim() ? value : null;
  }

  if (trimmed.includes('://')) {
    const url = new URL(trimmed);
    const value = url.searchParams.get('config');
    return value && value.trim() ? value : null;
  }

  if (trimmed.startsWith('config=')) {
    const value = trimmed.slice('config='.length);
    return value.trim() ? value : null;
  }

  if (trimmed.includes('config=')) {
    const params = new URLSearchParams(trimmed);
    const value = params.get('config');
    return value && value.trim() ? value : null;
  }

  return null;
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(sortValue(value));
}

function sortValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => sortValue(item));
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
      a.localeCompare(b)
    );

    return Object.fromEntries(entries.map(([key, inner]) => [key, sortValue(inner)]));
  }

  return value;
}

function encodeBase64Url(input: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(input, 'utf8').toString('base64url');
  }

  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function decodeBase64Url(token: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(token, 'base64url').toString('utf8');
  }

  const padded = token.replace(/-/g, '+').replace(/_/g, '/');
  const base64 = padded + '='.repeat((4 - (padded.length % 4)) % 4);
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}
