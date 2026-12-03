'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  CalendarCheck,
  CheckCheck,
  Clock,
  Mail,
  MessageSquare,
  UserPlus,
} from 'lucide-react';
import type { NotificationItem } from '@/lib/types';
import { timeAgo } from '@/lib/format';

const ICONS: Record<string, typeof Bell> = {
  NEW_LEAD: UserPlus,
  VIEWING_BOOKED: CalendarCheck,
  VIEWING_REMINDER: Clock,
  LEAD_REPLIED: MessageSquare,
  FOLLOW_UP_SENT: Mail,
  SYSTEM: Bell,
};

export function NotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const loadedRef = useRef(false);

  const fetchCount = useCallback(async () => {
    try {
      const response = await fetch('/api/notifications', { cache: 'no-store' });
      if (!response.ok) return;
      const data = (await response.json()) as {
        items: NotificationItem[];
        unreadCount: number;
      };
      setUnread(data.unreadCount);
      setItems(data.items);
      loadedRef.current = true;
    } catch {
      // Notifications are non-critical.
    }
  }, []);

  useEffect(() => {
    void fetchCount();
    const interval = window.setInterval(() => void fetchCount(), 60000);
    return () => window.clearInterval(interval);
  }, [fetchCount]);

  async function toggle() {
    setOpen((value) => !value);
    if (!open) {
      setLoading(true);
      await fetchCount();
      setLoading(false);
    }
  }

  async function markRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, isRead: true } : item)),
    );
    setUnread((value) => Math.max(0, value - 1));
  }

  async function markAll() {
    await fetch('/api/notifications/read-all', { method: 'POST' });
    setItems((current) => current.map((item) => ({ ...item, isRead: true })));
    setUnread(0);
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => void toggle()}
        className="relative grid h-9 w-9 place-items-center rounded-full border border-line bg-white text-ink-muted transition-colors hover:text-ink"
        aria-label="Notifications"
      >
        <Bell size={16} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[0.55rem] font-bold text-white ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
            aria-label="Close notifications"
          />
          <div className="absolute right-0 top-11 z-50 w-[340px] overflow-hidden rounded-2xl border border-line bg-white shadow-lift animate-scale-in">
            <div className="flex items-center justify-between border-b border-line/70 px-4 py-3">
              <div>
                <p className="text-[0.82rem] font-bold text-ink">Notifications</p>
                <p className="text-[0.64rem] text-ink-muted">
                  {unread > 0 ? `${unread} unread` : 'You are all caught up'}
                </p>
              </div>
              {unread > 0 && (
                <button
                  type="button"
                  onClick={() => void markAll()}
                  className="flex items-center gap-1 text-[0.68rem] font-semibold text-brand-dark hover:underline"
                >
                  <CheckCheck size={12} /> Mark all
                </button>
              )}
            </div>
            <div className="max-h-[360px] overflow-y-auto">
              {loading ? (
                <div className="space-y-2 p-3">
                  {[0, 1, 2].map((index) => (
                    <div key={index} className="skeleton h-14" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell size={20} className="mx-auto text-ink-muted" />
                  <p className="mt-2 text-[0.75rem] font-medium text-ink-muted">
                    No notifications yet
                  </p>
                </div>
              ) : (
                items.slice(0, 12).map((item) => {
                  const Icon = ICONS[item.type] ?? Bell;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        void markRead(item.id);
                        setOpen(false);
                        if (item.lead?.id) router.push(`/dashboard/leads/${item.lead.id}`);
                      }}
                      className={`flex w-full items-start gap-3 border-b border-line/60 px-4 py-3 text-left transition-colors last:border-0 hover:bg-cream/70 ${
                        item.isRead ? 'opacity-70' : ''
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${
                          item.isRead ? 'bg-sand text-ink-muted' : 'bg-brand-soft text-brand-dark'
                        }`}
                      >
                        <Icon size={13} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span className="text-[0.75rem] font-semibold leading-tight text-ink">
                            {item.title}
                          </span>
                          <span className="shrink-0 text-[0.58rem] text-ink-muted">
                            {timeAgo(item.createdAt)}
                          </span>
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[0.68rem] leading-4 text-ink-muted">
                          {item.body}
                        </span>
                      </span>
                      {!item.isRead && (
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
