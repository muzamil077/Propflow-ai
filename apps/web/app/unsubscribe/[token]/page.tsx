'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, BellOff, CheckCircle2, MailX, ShieldCheck } from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { Spinner } from '@/components/ui';

interface UnsubscribeInfo {
  name: string;
  email?: string | null;
  agency: { name: string; slug: string; brandColor: string; logoUrl?: string | null };
  alreadyOptedOut: boolean;
  status: string;
}

export default function UnsubscribePage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [info, setInfo] = useState<UnsubscribeInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [working, setWorking] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch(`/api/public/unsubscribe/${token}`, { cache: 'no-store' });
        const data = (await response.json()) as UnsubscribeInfo & { message?: string };
        if (!response.ok) throw new Error(data.message ?? 'This unsubscribe link is not valid.');
        setInfo(data);
        setDone(data.alreadyOptedOut);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : 'This unsubscribe link is not valid.');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [token]);

  async function unsubscribe() {
    setWorking(true);
    setError(null);
    try {
      const response = await fetch(`/api/public/unsubscribe/${token}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason || undefined }),
      });
      const data = (await response.json()) as { message?: string };
      if (!response.ok) throw new Error(data.message ?? 'The request could not be completed.');
      setDone(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The request could not be completed.');
    } finally {
      setWorking(false);
    }
  }

  const brandColor = info?.agency.brandColor ?? '#0E9F6E';

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <PublicHeader />

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-lg">
          {loading ? (
            <div className="card p-8">
              <div className="skeleton h-6 w-40" />
              <div className="skeleton mt-4 h-24 w-full" />
            </div>
          ) : !info ? (
            <div className="card p-8 text-center">
              <MailX size={30} className="mx-auto text-ink-muted" />
              <h1 className="mt-3 text-xl font-bold text-ink">Link not valid</h1>
              <p className="mt-2 text-[0.82rem] leading-6 text-ink-muted">{error}</p>
              <Link href="/" className="btn btn-secondary mt-5">
                Back to PropFlow AI
              </Link>
            </div>
          ) : (
            <div className="card overflow-hidden">
              <div
                className="px-7 py-7 text-white"
                style={{
                  background: `linear-gradient(120deg, ${brandColor} 0%, #0B1B26 115%)`,
                }}
              >
                <span className="badge bg-white/15 text-white">
                  <ShieldCheck size={11} /> Email preferences
                </span>
                <h1 className="mt-3 text-2xl font-bold tracking-tight">
                  {done ? 'You’re unsubscribed' : `Unsubscribe from ${info.agency.name}`}
                </h1>
                <p className="mt-1.5 text-[0.8rem] text-white/65">
                  {info.email ? `Sent to ${info.email}` : `Hi ${info.name}`}
                </p>
              </div>

              <div className="p-7">
                {done ? (
                  <div className="text-center">
                    <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-soft text-brand-dark">
                      <CheckCircle2 size={26} />
                    </span>
                    <h2 className="mt-4 text-lg font-bold text-ink">
                      You will not receive further follow-ups
                    </h2>
                    <p className="mx-auto mt-2 max-w-sm text-[0.82rem] leading-6 text-ink-muted">
                      {info.agency.name} has been notified. Your record is marked as opted out,
                      pending follow-ups are cancelled and your email consent is withdrawn.
                    </p>
                    <div className="mt-5 rounded-xl bg-cream px-4 py-3 text-left">
                      <p className="text-[0.66rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                        What happens next
                      </p>
                      <ul className="mt-2 space-y-1.5 text-[0.75rem] leading-5 text-ink-soft">
                        <li>• Any scheduled follow-up emails are cancelled immediately.</li>
                        <li>• Your consent record is updated with the opt-out source and time.</li>
                        <li>• An audit entry is written for the agency and the platform.</li>
                      </ul>
                    </div>
                    <Link
                      href={`/agencies/${info.agency.slug}`}
                      className="btn btn-secondary mt-5"
                    >
                      Visit {info.agency.name}
                    </Link>
                  </div>
                ) : (
                  <>
                    <p className="text-[0.84rem] leading-6 text-ink-soft">
                      Hi {info.name} — {info.agency.name} sends occasional follow-ups about your
                      property search. If you&apos;d rather not receive them, confirm below. This
                      stops all marketing follow-ups, not just this email.
                    </p>

                    <div className="mt-5">
                      <label className="label" htmlFor="reason">
                        Reason (optional)
                      </label>
                      <select
                        id="reason"
                        value={reason}
                        onChange={(event) => setReason(event.target.value)}
                        className="select"
                      >
                        <option value="">Prefer not to say</option>
                        <option value="No longer looking">I&apos;m no longer looking</option>
                        <option value="Found a property">I found a property</option>
                        <option value="Too many emails">Too many emails</option>
                        <option value="Did not request this">I didn&apos;t request this</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {error && (
                      <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[0.75rem] text-red-700">
                        {error}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => void unsubscribe()}
                      disabled={working}
                      className="btn btn-primary mt-5 w-full"
                    >
                      {working ? <Spinner className="text-white" /> : <BellOff size={15} />}
                      {working ? 'Updating…' : 'Unsubscribe me'}
                    </button>
                    <Link
                      href={`/agencies/${info.agency.slug}`}
                      className="btn btn-ghost btn-sm mt-2 w-full"
                    >
                      <ArrowLeft size={14} /> Keep my preferences
                    </Link>

                    <p className="mt-4 text-center text-[0.64rem] leading-5 text-ink-muted">
                      This link is unique to your record. You can change these preferences at
                      any time.
                    </p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
