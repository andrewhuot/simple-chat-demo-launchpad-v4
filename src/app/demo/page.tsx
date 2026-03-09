import { Suspense } from 'react';

import { DemoClient } from './demo-client';

export default function DemoPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
          <p className="text-sm text-slate-300">Loading demo...</p>
        </main>
      }
    >
      <DemoClient />
    </Suspense>
  );
}
