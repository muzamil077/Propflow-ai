import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BadgeCheck, Building2, ShieldCheck, Sparkles } from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { OwnerRequestForm } from '@/components/marketplace/owner-request-form';
import { MarketplaceAiBubble } from '@/components/marketplace/marketplace-ai-bubble';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'List your Dubai property',
  description:
    'Request a valuation or rental from an approved Dubai agency. Your property is not published until you approve a listing.',
};

export default async function ListYourPropertyPage() {
  const lang = await getLang();
  const t = getDictionary(lang);

  const steps = [
    { title: t['ownerPage.step1'], body: t['ownerPage.step1Body'] },
    { title: t['ownerPage.step2'], body: t['ownerPage.step2Body'] },
    { title: t['ownerPage.step3'], body: t['ownerPage.step3Body'] },
  ];

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative overflow-hidden bg-ink py-12 text-white sm:py-16">
        <div className="absolute inset-0 bg-grain opacity-30" />
        <div className="absolute -end-24 -top-24 h-80 w-80 rounded-full bg-brand/20 blur-3xl" />
        <div className="container-pf relative">
          <p className="eyebrow !text-emerald-300">
            <Sparkles size={12} /> {t['nav.list']}
          </p>
          <h1 className="display mt-3 max-w-2xl text-3xl leading-tight text-white sm:text-4xl lg:text-5xl">
            {t['ownerPage.title']}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/60">{t['ownerPage.subtitle']}</p>
        </div>
      </section>

      <main className="container-pf py-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          <OwnerRequestForm />

          <aside className="space-y-3">
            <div className="card p-5">
              <p className="text-sm font-bold text-ink">How it works</p>
              <ol className="mt-4 space-y-4">
                {steps.map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-[0.7rem] font-bold text-brand-dark">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-[0.78rem] font-bold text-ink">{step.title}</p>
                      <p className="mt-0.5 text-[0.68rem] leading-5 text-ink-muted">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl border border-brand/25 bg-brand-soft/40 p-4">
              <p className="flex items-center gap-1.5 text-[0.72rem] font-bold text-ink">
                <ShieldCheck size={14} className="text-brand-dark" /> Not published automatically
              </p>
              <p className="mt-1.5 text-[0.68rem] leading-5 text-ink-muted">
                {t['ownerPage.notPublished']}
              </p>
            </div>

            <div className="rounded-xl border border-line bg-white p-4">
              <p className="flex items-center gap-1.5 text-[0.72rem] font-bold text-ink">
                <BadgeCheck size={14} className="text-brand" /> Verified agencies only
              </p>
              <p className="mt-1.5 text-[0.68rem] leading-5 text-ink-muted">
                Your request is routed to an approved Dubai agency that covers your area. Agencies
                never see each other&apos;s owner leads.
              </p>
            </div>

            <div className="rounded-xl border border-line bg-white p-4">
              <p className="flex items-center gap-1.5 text-[0.72rem] font-bold text-ink">
                <Building2 size={14} className="text-brand" /> Buying instead?
              </p>
              <p className="mt-1.5 text-[0.68rem] leading-5 text-ink-muted">
                Search verified homes, or ask the AI to match you with a live listing.
              </p>
              <Link href="/properties" className="btn btn-secondary btn-sm mt-3 w-full">
                {t['quick.search']} <ArrowRight size={13} className="rtl:rotate-180" />
              </Link>
            </div>
          </aside>
        </div>

        <div className="mt-6 flex items-start gap-2 rounded-xl border border-dashed border-line bg-white/60 px-4 py-3 text-[0.68rem] leading-5 text-ink-muted">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-brand" />
          PropFlow AI is a verified marketplace, not a listing portal. Every public listing must be
          created or approved by an approved agency and reconfirmed as available every 30 days.
        </div>
      </main>

      <PublicFooter />
      <MarketplaceAiBubble />
    </div>
  );
}
