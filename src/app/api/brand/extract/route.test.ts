import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { POST } from '@/app/api/brand/extract/route';

const ORIGINAL_FETCH = global.fetch;

describe('POST /api/brand/extract', () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  afterEach(() => {
    global.fetch = ORIGINAL_FETCH;
    vi.restoreAllMocks();
  });

  it('returns 400 when url is missing', async () => {
    const request = new Request('http://localhost/api/brand/extract', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request as never);
    expect(response.status).toBe(400);
  });

  it('returns 400 when url is invalid', async () => {
    const request = new Request('http://localhost/api/brand/extract', {
      method: 'POST',
      body: JSON.stringify({ url: 'not-a-url' }),
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request as never);
    expect(response.status).toBe(400);
  });

  it('returns 400 when url is private', async () => {
    const request = new Request('http://localhost/api/brand/extract', {
      method: 'POST',
      body: JSON.stringify({ url: 'https://127.0.0.1' }),
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request as never);
    expect(response.status).toBe(400);
  });

  it('returns 502 when upstream fetch fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false, status: 404 });

    const request = new Request('http://localhost/api/brand/extract', {
      method: 'POST',
      body: JSON.stringify({ url: 'https://example.com' }),
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request as never);
    expect(response.status).toBe(502);
  });

  it('returns 502 when fetch throws non-timeout error', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('network down'));

    const request = new Request('http://localhost/api/brand/extract', {
      method: 'POST',
      body: JSON.stringify({ url: 'https://example.com' }),
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request as never);
    expect(response.status).toBe(502);
  });

  it('returns 504 when fetch is aborted', async () => {
    const abortError = new DOMException('aborted', 'AbortError');
    global.fetch = vi.fn().mockRejectedValue(abortError);

    const request = new Request('http://localhost/api/brand/extract', {
      method: 'POST',
      body: JSON.stringify({ url: 'https://example.com' }),
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request as never);
    expect(response.status).toBe(504);
  });

  it('returns extraction payload on success', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      text: async () =>
        `
        <html>
          <head>
            <meta property="og:site_name" content="Acme" />
            <meta name="theme-color" content="#1f5eff" />
            <meta name="description" content="Always-on customer support" />
            <link rel="icon" href="/favicon.ico" />
            <style>body { font-family: "Avenir Next", sans-serif; }</style>
          </head>
          <body></body>
        </html>
      `,
    });

    const request = new Request('http://localhost/api/brand/extract', {
      method: 'POST',
      body: JSON.stringify({ url: 'https://example.com' }),
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request as never);
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.companyName).toBe('Acme');
    expect(json.colors.primary).toBe('#1f5eff');
    expect(json.logoUrl).toContain('favicon.ico');
    expect(json.fontFamily).toBe('Avenir Next');
  });

  it('returns 500 when request JSON cannot be parsed', async () => {
    const request = new Request('http://localhost/api/brand/extract', {
      method: 'POST',
      body: '{bad-json',
      headers: { 'content-type': 'application/json' },
    });

    const response = await POST(request as never);
    expect(response.status).toBe(500);
  });
});
