import { NextResponse } from 'next/server';

import { extractBrandFromHtml, validatePublicHttpUrl } from '@/lib/brand-extraction';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { url } = body as { url?: string };

    if (!url || typeof url !== 'string') {
      return NextResponse.json(
        { error: 'A valid "url" string is required in the request body' },
        { status: 400 }
      );
    }

    let parsedUrl: URL;
    try {
      parsedUrl = validatePublicHttpUrl(url);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Invalid URL';
      return NextResponse.json({ error: message }, { status: 400 });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);

    let html: string;
    try {
      const response = await fetch(parsedUrl.href, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'SimpleChatDemoLaunchpad/1.0 (+https://example.com)',
          Accept: 'text/html,application/xhtml+xml',
        },
        redirect: 'follow',
      });

      if (!response.ok) {
        return NextResponse.json(
          { error: `Failed to fetch URL: HTTP ${response.status}` },
          { status: 502 }
        );
      }

      html = await response.text();
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return NextResponse.json(
          { error: 'Request timed out after 10 seconds' },
          { status: 504 }
        );
      }

      const message = error instanceof Error ? error.message : 'Fetch failed';
      return NextResponse.json({ error: `Failed to fetch URL: ${message}` }, { status: 502 });
    } finally {
      clearTimeout(timeout);
    }

    const result = extractBrandFromHtml(html, parsedUrl);
    return NextResponse.json(result);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
