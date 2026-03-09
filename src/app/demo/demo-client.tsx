'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';

import { BrandedDemoPage } from '@/components/branded-demo-page';
import { buildBrandProfile } from '@/lib/brand-profile';
import { decodeShareConfig } from '@/lib/share';

export function DemoClient() {
  const searchParams = useSearchParams();

  const token = searchParams.get('config') || '';
  const decoded = useMemo(() => decodeShareConfig(token), [token]);

  if (!decoded.ok) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-slate-100">
        <p className="mb-2 rounded-full border border-slate-700 px-3 py-1 text-xs uppercase tracking-[0.14em] text-slate-300">
          Share Link Error
        </p>
        <h1 className="mb-2 text-center font-display text-3xl">Invalid or missing demo config</h1>
        <p className="mb-6 max-w-lg text-center text-sm text-slate-400">
          Generate a new share link from the launchpad and open it directly to render this live branded chat page.
        </p>
        <Link
          href="/"
          className="rounded-lg border border-slate-600 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-800"
        >
          Back to Launchpad
        </Link>
      </main>
    );
  }

  const brand = buildBrandProfile(decoded.data, null);

  return <BrandedDemoPage config={decoded.data} brand={brand} mode="fullscreen" showSetupHint={false} />;
}
