'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Bot,
  CalendarCheck,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import type { ChatCard, ChatMessage, ChatSession } from '@/lib/types';
import { formatDateTime } from '@/lib/format';

type ChatMode = 'AI' | 'HUMAN' | 'CLOSED';

interface ChatWidgetProps {
  agencySlug: string;
  agencyName: string;
  brandColor?: string;
  propertyId?: string;
  propertyTitle?: string;
  variant?: 'floating' | 'inline';
  defaultOpen?: boolean;
  initialPrompt?: string;
  className?: string;
}

interface SendResponse {
  mode: ChatMode;
  messages: ChatMessage[];
  quickReplies: string[];
  cards: ChatCard[];
}

function storageKey(agencySlug: string, propertyId?: string) {
  return `pf-chat:${agencySlug}:${propertyId ?? 'general'}`;
}

export function ChatWidget({
  agencySlug,
  agencyName,
  brandColor = '#0E9F6E',
  propertyId,
  propertyTitle,
  variant = 'floating',
  defaultOpen = false,
  initialPrompt,
  className = '',
}: ChatWidgetProps) {
  const inline = variant === 'inline';
  const [open, setOpen] = useState(inline || defaultOpen);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [mode, setMode] = useState<ChatMode>('AI');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [cards, setCards] = useState<ChatCard[]>([]);
  const [input, setInput] = useState(initialPrompt ?? '');
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const startedRef = useRef(false);
  const promptSentRef = useRef(false);

  const scrollToBottom = useCallback(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending, quickReplies, cards, scrollToBottom]);

  const startSession = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const saved =
        typeof window !== 'undefined'
          ? window.sessionStorage.getItem(storageKey(agencySlug, propertyId))
          : null;

      if (saved) {
        const response = await fetch(`/api/public/chat/${saved}`, { cache: 'no-store' });
        if (response.ok) {
          const data = (await response.json()) as {
            mode: ChatMode;
            messages: ChatMessage[];
            quickReplies: string[];
            cards: ChatCard[];
          };
          setToken(saved);
          setMode(data.mode);
          setMessages(data.messages ?? []);
          setQuickReplies(data.quickReplies ?? []);
          setCards(data.cards ?? []);
          return;
        }
        window.sessionStorage.removeItem(storageKey(agencySlug, propertyId));
      }

      const response = await fetch(`/api/public/agencies/${agencySlug}/chat/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId, source: 'WEBSITE_CHAT' }),
      });
      const data = (await response.json()) as ChatSession & { message?: string };
      if (!response.ok) throw new Error(data.message ?? 'Could not start the chat.');
      window.sessionStorage.setItem(storageKey(agencySlug, propertyId), data.token);
      setToken(data.token);
      setMode(data.mode);
      setMessages(data.messages ?? []);
      setQuickReplies(data.quickReplies ?? []);
      setCards(data.cards ?? []);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not start the chat.');
    } finally {
      setLoading(false);
    }
  }, [agencySlug, propertyId]);

  useEffect(() => {
    if (!open || startedRef.current) return;
    startedRef.current = true;
    void startSession();
  }, [open, startSession]);

  useEffect(() => {
    if (inline) return;
    const handler = () => setOpen(true);
    window.addEventListener('pf:open-chat', handler);
    return () => window.removeEventListener('pf:open-chat', handler);
  }, [inline]);

  const send = useCallback(
    async (value: string) => {
      const content = value.trim();
      if (!content || sending || !token || mode === 'CLOSED') return;

      const optimistic: ChatMessage = {
        id: `local-${Date.now()}`,
        role: 'USER',
        content,
        createdAt: new Date().toISOString(),
      };
      setMessages((current) => [...current, optimistic]);
      setInput('');
      setQuickReplies([]);
      setError(null);
      setSending(true);

      try {
        const response = await fetch(`/api/public/chat/${token}/messages`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ content }),
        });
        const data = (await response.json()) as SendResponse & { message?: string };
        if (!response.ok) throw new Error(data.message ?? 'The message could not be sent.');

        setMode(data.mode);
        setMessages((current) => [
          ...current,
          ...(data.messages ?? []).filter((message) => message.role !== 'USER'),
        ]);
        setQuickReplies(data.quickReplies ?? []);
        setCards(data.cards ?? []);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'The message could not be sent.');
      } finally {
        setSending(false);
      }
    },
    [mode, sending, token],
  );

  // Send the prompt that came from the homepage AI search once the session is ready.
  useEffect(() => {
    if (!initialPrompt || promptSentRef.current || loading || !token) return;
    promptSentRef.current = true;
    void send(initialPrompt);
  }, [initialPrompt, loading, send, token]);

  // While a human agent is handling the conversation, poll for their replies.
  useEffect(() => {
    if (!token || mode !== 'HUMAN' || !open) return;
    const interval = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/public/chat/${token}`, { cache: 'no-store' });
        if (!response.ok) return;
        const data = (await response.json()) as {
          mode: ChatMode;
          messages: ChatMessage[];
          quickReplies: string[];
          cards: ChatCard[];
        };
        setMode(data.mode);
        setMessages((current) => {
          const known = new Set(current.map((message) => message.id));
          const incoming = (data.messages ?? []).filter((message) => !known.has(message.id));
          return incoming.length > 0 ? [...current, ...incoming] : current;
        });
        if (data.mode === 'AI') {
          setQuickReplies(data.quickReplies ?? []);
          setCards(data.cards ?? []);
        }
      } catch {
        // Polling is best-effort; the next tick retries.
      }
    }, 5000);
    return () => window.clearInterval(interval);
  }, [mode, open, token]);

  if (!inline && !open) {
    return (
      <div className={`fixed bottom-5 right-5 z-50 ${className}`}>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex items-center gap-3 rounded-full border border-white/20 bg-ink py-2 pl-2 pr-5 text-white shadow-lift transition-transform hover:-translate-y-0.5"
          aria-label={`Chat with ${agencyName}`}
        >
          <span
            className="grid h-10 w-10 place-items-center rounded-full text-white"
            style={{ backgroundColor: brandColor }}
          >
            <MessageCircle size={18} />
          </span>
          <span className="text-left">
            <span className="block text-[0.8rem] font-bold leading-tight">Chat with {agencyName}</span>
            <span className="flex items-center gap-1.5 text-[0.65rem] text-white/60">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              AI replies instantly · 24/7
            </span>
          </span>
        </button>
      </div>
    );
  }

  return (
    <div
      className={
        inline
          ? `flex h-[600px] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-soft ${className}`
          : `fixed inset-x-3 bottom-3 z-50 flex h-[min(640px,calc(100vh-1.5rem))] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-lift sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[400px] ${className}`
      }
    >
      <header
        className="flex items-center justify-between gap-3 px-4 py-3.5 text-white"
        style={{ background: `linear-gradient(120deg, ${brandColor} 0%, #0B1B26 115%)` }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15 text-white ring-1 ring-white/20">
            {mode === 'HUMAN' ? <Sparkles size={17} /> : <Bot size={18} />}
            <span
              className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#124c40] ${
                mode === 'HUMAN' ? 'bg-amber-300' : mode === 'CLOSED' ? 'bg-slate-400' : 'bg-emerald-300'
              }`}
            />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[0.86rem] font-bold leading-tight">
              {mode === 'HUMAN' ? 'A human agent has joined' : `${agencyName} · AI assistant`}
            </p>
            <p className="truncate text-[0.66rem] text-white/65">
              {mode === 'HUMAN'
                ? 'The AI is paused while an agent helps you'
                : mode === 'CLOSED'
                  ? 'This conversation is closed'
                  : propertyTitle
                    ? `Asking about ${propertyTitle}`
                    : 'Online · replies in seconds'}
            </p>
          </div>
        </div>
        {!inline && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close chat"
          >
            <X size={17} />
          </button>
        )}
      </header>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-cream/60 px-3.5 py-4">
        {loading && (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
            <span className="relative grid h-12 w-12 place-items-center rounded-full bg-white shadow-soft">
              <Bot size={20} className="text-brand" />
              <span className="absolute inset-0 animate-ping rounded-full border border-brand/30" />
            </span>
            <p className="text-xs font-medium text-ink-muted">Connecting you to {agencyName}…</p>
          </div>
        )}

        {!loading &&
          messages.map((message) => {
            const isUser = message.role === 'USER';
            const isAgent = message.role === 'AGENT';
            return (
              <div key={message.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[0.8rem] leading-[1.55] shadow-sm ${
                    isUser
                      ? 'rounded-br-md bg-ink text-white'
                      : isAgent
                        ? 'rounded-bl-md border border-amber-200 bg-amber-50 text-ink'
                        : 'rounded-bl-md border border-line bg-white text-ink-soft'
                  }`}
                >
                  {isAgent && (
                    <span className="mb-1 block text-[0.6rem] font-bold uppercase tracking-[0.12em] text-amber-700">
                      {agencyName} agent
                    </span>
                  )}
                  {message.content}
                </div>
              </div>
            );
          })}

        {sending && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-line bg-white px-4 py-3">
              {[0, 1, 2].map((index) => (
                <span
                  key={index}
                  className="h-1.5 w-1.5 rounded-full bg-ink-muted"
                  style={{ animation: `typing 1.1s ${index * 0.14}s infinite ease-in-out` }}
                />
              ))}
            </div>
          </div>
        )}

        {!loading && cards.length > 0 && (
          <div className="space-y-2 pt-1">
            {cards.map((card) =>
              card.type === 'listing' ? (
                <Link
                  key={`listing-${card.id}`}
                  href={`/properties/${card.id}`}
                  className="flex items-center gap-3 rounded-xl border border-line bg-white p-2.5 shadow-sm transition-colors hover:border-brand/40"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.image ?? '/images/properties/marina-living.jpg'}
                    alt={card.title}
                    className="h-14 w-[74px] shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[0.73rem] font-bold text-ink">{card.title}</p>
                    <p className="mt-0.5 text-[0.65rem] text-ink-muted">
                      {card.community} · {card.bedrooms === 0 ? 'Studio' : `${card.bedrooms} bed`} ·{' '}
                      {new Intl.NumberFormat('en-AE').format(card.sizeSqft)} sq ft
                    </p>
                    <p className="mt-1 text-[0.73rem] font-bold text-brand-dark">{card.price}</p>
                  </div>
                  <ArrowUpRight size={14} className="shrink-0 text-ink-muted" />
                </Link>
              ) : (
                <Link
                  key={`viewing-${card.id}`}
                  href={card.manageUrl.replace(/^https?:\/\/[^/]+/, '')}
                  className="flex items-center gap-3 rounded-xl border border-brand/25 bg-brand-soft/60 p-3 transition-colors hover:border-brand/50"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand text-white">
                    <CalendarCheck size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.7rem] font-bold text-brand-dark">
                      Viewing confirmed · {card.reference}
                    </p>
                    <p className="truncate text-[0.72rem] font-semibold text-ink">
                      {card.propertyTitle}
                    </p>
                    <p className="text-[0.64rem] text-ink-muted">
                      {formatDateTime(card.startsAt)} · {card.agentName}
                    </p>
                  </div>
                  <ArrowUpRight size={14} className="shrink-0 text-brand-dark" />
                </Link>
              ),
            )}
          </div>
        )}

        {!loading && quickReplies.length > 0 && mode === 'AI' && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => void send(reply)}
                disabled={sending}
                className="rounded-full border border-brand/30 bg-white px-3 py-1.5 text-[0.7rem] font-semibold text-brand-dark transition-colors hover:border-brand hover:bg-brand-soft disabled:opacity-50"
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {mode === 'HUMAN' && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[0.68rem] leading-5 text-amber-900">
            A member of the {agencyName} team is handling this chat. The AI will not reply until the
            agent hands the conversation back.
          </div>
        )}

        {mode === 'CLOSED' && (
          <div className="rounded-xl border border-line bg-white px-3 py-2 text-[0.68rem] leading-5 text-ink-muted">
            This conversation has been closed. You can start a new chat any time.
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[0.7rem] leading-5 text-red-700">
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void send(input);
        }}
        id="pf-chat-form"
        className="border-t border-line bg-white px-3 py-3"
      >
        <div className="flex items-end gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            disabled={loading || mode === 'CLOSED'}
            placeholder={
              mode === 'HUMAN' ? 'Message the agent…' : 'Ask about a home, area or viewing…'
            }
            className="input !rounded-2xl !py-2.5 text-[0.8rem]"
            maxLength={2000}
            aria-label="Chat message"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending || loading || mode === 'CLOSED'}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-white transition-transform hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-40"
            style={{ backgroundColor: brandColor }}
            aria-label="Send message"
          >
            <Send size={16} />
          </button>
        </div>
        <p className="mt-2 px-1 text-[0.6rem] leading-4 text-ink-muted">
          AI answers from this agency&apos;s live listings and approved knowledge. It never
          negotiates or confirms a deal — a human agent always does.
        </p>
      </form>
    </div>
  );
}

/** Any page can open the floating chat widget by rendering this button. */
export function OpenChatButton({
  children,
  className = 'btn btn-brand',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event('pf:open-chat'))}
    >
      {children}
    </button>
  );
}
