'use client';

import { useEffect, useState } from 'react';

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener('online', sync);
    window.addEventListener('offline', sync);
    return () => {
      window.removeEventListener('online', sync);
      window.removeEventListener('offline', sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="border-b border-amber-300/70 bg-amber-50 px-4 py-2.5 text-amber-950"
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 text-xs sm:text-sm">
        <p className="font-medium">
          You&apos;re offline. Changes won&apos;t sync until your connection is
          back.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="shrink-0 cursor-pointer rounded-xl bg-amber-900 px-3 py-1 text-xs font-semibold text-white transition hover:bg-amber-800"
        >
          Retry
        </button>
      </div>
    </div>
  );
}
