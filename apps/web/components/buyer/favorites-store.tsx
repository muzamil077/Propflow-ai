'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { api } from '@/lib/api';

/**
 * Shared favorite-id cache. Marketplace pages render many cards, so the heart
 * buttons all read one request instead of one per card.
 */
let ids: Set<string> | null = null;
let pending: Promise<Set<string>> | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function snapshot() {
  return ids;
}

export function loadFavoriteIds(force = false): Promise<Set<string>> {
  if (!force) {
    if (ids) return Promise.resolve(ids);
    if (pending) return pending;
  }

  pending = api<{ ids: string[] }>('/buyer/favorites/ids')
    .then((data) => {
      ids = new Set(data.ids);
      return ids;
    })
    .catch(() => {
      ids = new Set();
      return ids;
    })
    .then((result) => {
      pending = null;
      emit();
      return result;
    });

  return pending;
}

export function setFavoriteState(propertyId: string, favorited: boolean) {
  const next = new Set(ids ?? []);
  if (favorited) next.add(propertyId);
  else next.delete(propertyId);
  ids = next;
  emit();
}

export function clearFavoriteIds() {
  ids = null;
  pending = null;
  emit();
}

export function useFavoriteIds(enabled: boolean): Set<string> | null {
  const current = useSyncExternalStore(subscribe, snapshot, () => null);

  useEffect(() => {
    if (enabled) void loadFavoriteIds();
  }, [enabled]);

  return enabled ? current : null;
}
