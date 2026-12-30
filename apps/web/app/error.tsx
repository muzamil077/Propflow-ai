'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Home, RefreshCw } from 'lucide-react';
import { Logo } from '@/components/logo';

export default function AppError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && 'digest' in error
      ? String((error as Error & { digest?: string }).digest ?? '')
      : '';

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-cream px-6 text-center">
      <Logo />
      <div className="w-full max-w-md rounded-2xl border border-line bg-white p-7 shadow-sm">
        <p className="text-base font-bold text-ink">Something went wrong</p>
        <p className="mt-2 text-sm leading-6 text-ink-muted">
          We could not load this page just now. This is usually temporary — please try again.
        </p>
        {digest && (
          <p className="mt-2 text-[0.7rem] font-medium text-ink-muted">Reference: {digest}</p>
        )}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <button type="button" onClick={() => retry()} className="btn btn-brand">
            <RefreshCw size={14} /> Try again
          </button>
          <Link href="/" className="btn btn-secondary">
            <Home size={14} /> Back to marketplace
          </Link>
        </div>
      </div>
    </main>
  );
}
