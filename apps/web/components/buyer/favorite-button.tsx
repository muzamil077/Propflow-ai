'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Heart } from 'lucide-react';
import { ApiError, api } from '@/lib/api';
import { usePublicSession } from '@/components/auth/session-store';
import { setFavoriteState, useFavoriteIds } from './favorites-store';

export function FavoriteButton({
  propertyId,
  className = '',
  withLabel = false,
}: {
  propertyId: string;
  className?: string;
  withLabel?: boolean;
}) {
  const router = useRouter();
  const { session, loading } = usePublicSession();
  const isBuyer = session?.user.role === 'CLIENT';
  const favoriteIds = useFavoriteIds(isBuyer);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  const favorited = optimistic ?? favoriteIds?.has(propertyId) ?? false;

  // Agency and admin accounts live in a different workspace; buyers only.
  if (session && !isBuyer) return null;

  function openLogin() {
    const next = `${window.location.pathname}${window.location.search}`;
    router.push(`/login?next=${encodeURIComponent(next)}`);
  }

  async function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    if (!session) {
      // Guests get a sign-in action rather than a dead heart.
      if (!loading) openLogin();
      return;
    }
    if (!isBuyer) {
      openLogin();
      return;
    }

    const next = !favorited;
    setOptimistic(next);
    setBusy(true);
    try {
      if (next) {
        await api('/buyer/favorites', {
          method: 'POST',
          body: JSON.stringify({ propertyId }),
        });
      } else {
        await api(`/buyer/favorites/${encodeURIComponent(propertyId)}`, {
          method: 'DELETE',
        });
      }
      setFavoriteState(propertyId, next);
    } catch (caught) {
      setOptimistic(!next);
      if (caught instanceof ApiError && (caught.status === 401 || caught.status === 403)) {
        openLogin();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={favorited}
      aria-label={favorited ? 'Remove from saved homes' : 'Save this home'}
      title={
        favorited
          ? 'Remove from saved homes'
          : session
            ? 'Save this home'
            : 'Sign in to save this home'
      }
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border transition-colors disabled:cursor-wait ${
        withLabel
          ? 'border-line bg-white px-3.5 py-2 text-[0.72rem] font-bold text-ink-soft hover:border-rose-200 hover:text-rose-600'
          : 'h-8 w-8 border-white/70 bg-white/95 text-ink-muted shadow-sm hover:text-rose-500'
      } ${favorited ? '!text-rose-600' : ''} ${className}`}
    >
      <Heart
        size={withLabel ? 14 : 15}
        className={favorited ? 'fill-rose-500 text-rose-500' : ''}
      />
      {withLabel && <span>{favorited ? 'Saved' : 'Save home'}</span>}
    </button>
  );
}
