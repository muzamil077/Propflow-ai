'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { ArrowRight, Bot, Building2, X } from 'lucide-react';
import { api } from '@/lib/api';
import { ChatWidget } from '@/components/chat-widget';
import { useI18n } from '@/components/language';
import type { PublicAgency } from '@/lib/types';

interface BubbleAgency {
  slug: string;
  name: string;
  brandColor: string;
  city?: string;
  areasServed?: string[];
}

export function OpenMarketplaceChatButton({
  children,
  className = 'btn btn-brand',
  prompt,
}: {
  children: ReactNode;
  className?: string;
  prompt?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent('pf:open-marketplace-chat', { detail: { prompt } }),
        )
      }
    >
      {children}
    </button>
  );
}

export function MarketplaceAiBubble({ agencies: initial = [] }: { agencies?: BubbleAgency[] }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [agencies, setAgencies] = useState<BubbleAgency[]>(initial);
  const [selected, setSelected] = useState<BubbleAgency | null>(null);
  const [prompt, setPrompt] = useState<string | undefined>(undefined);

  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<{ prompt?: string }>).detail;
      if (detail?.prompt) setPrompt(detail.prompt);
      setOpen(true);
    };
    window.addEventListener('pf:open-marketplace-chat', handler);
    return () => window.removeEventListener('pf:open-marketplace-chat', handler);
  }, []);

  useEffect(() => {
    if (!open || agencies.length > 0) return;
    api<PublicAgency[]>('/public/agencies')
      .then((rows) =>
        setAgencies(
          rows.map((row) => ({
            slug: row.slug,
            name: row.name,
            brandColor: row.brandColor,
            city: row.city,
            areasServed: row.areasServed,
          })),
        ),
      )
      .catch(() => setAgencies([]));
  }, [agencies.length, open]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-5 end-5 z-50 flex items-center gap-2.5 rounded-full border border-white/20 bg-ink py-2 ps-2 pe-5 text-white shadow-lift transition-transform hover:-translate-y-0.5"
        aria-label={t['chat.open']}
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-brand text-white">
          <Bot size={18} />
        </span>
        <span className="text-start">
          <span className="block text-[0.72rem] font-bold leading-tight">{t['chat.title']}</span>
          <span className="block text-[0.6rem] text-white/60">{t['chat.subtitle']}</span>
        </span>
      </button>
    );
  }

  return (
    <div className="fixed inset-x-3 bottom-3 z-50 flex max-h-[calc(100vh-1.5rem)] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-lift sm:inset-x-auto sm:end-5 sm:bottom-5 sm:w-[400px]">
      <div className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
        <div className="flex items-center gap-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand text-white">
            <Bot size={16} />
          </span>
          <div>
            <p className="text-[0.8rem] font-bold leading-tight">{t['chat.title']}</p>
            <p className="text-[0.62rem] text-white/55">{t['chat.subtitle']}</p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          {selected && (
            <button
              type="button"
              onClick={() => {
                setSelected(null);
                setPrompt(undefined);
              }}
              className="rounded-full px-2 py-1 text-[0.62rem] font-semibold text-white/65 hover:bg-white/10 hover:text-white"
            >
              Change agency
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-8 w-8 place-items-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
            aria-label={t['common.close']}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {selected ? (
        <ChatWidget
          agencySlug={selected.slug}
          agencyName={selected.name}
          brandColor={selected.brandColor}
          variant="inline"
          initialPrompt={prompt}
          className="!h-[min(520px,calc(100vh-8rem))] !rounded-none !border-0 !shadow-none"
        />
      ) : (
        <div className="max-h-[min(520px,calc(100vh-8rem))] overflow-y-auto p-4">
          <p className="text-[0.7rem] font-semibold text-ink-muted">{t['chat.chooseAgency']}</p>
          <div className="mt-3 space-y-2">
            {agencies.length === 0 && (
              <p className="rounded-xl border border-dashed border-line bg-cream px-4 py-6 text-center text-xs text-ink-muted">
                {t['common.loading']}
              </p>
            )}
            {agencies.map((agency) => (
              <button
                key={agency.slug}
                type="button"
                onClick={() => setSelected(agency)}
                className="flex w-full items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5 text-start transition-colors hover:border-brand/40 hover:bg-brand-soft/30"
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white"
                  style={{ backgroundColor: agency.brandColor || '#0E9F6E' }}
                >
                  <Building2 size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.78rem] font-bold text-ink">
                    {agency.name}
                  </span>
                  <span className="block truncate text-[0.62rem] text-ink-muted">
                    {agency.areasServed?.slice(0, 2).join(' · ') || agency.city || 'Dubai'}
                  </span>
                </span>
                <ArrowRight size={14} className="shrink-0 text-ink-muted rtl:rotate-180" />
              </button>
            ))}
          </div>
          <p className="mt-3 text-[0.62rem] leading-5 text-ink-muted">
            The AI only quotes listings the agency has confirmed. It will never invent a price or
            confirm a deal — a human agent takes over when you are ready.
          </p>
        </div>
      )}
    </div>
  );
}
