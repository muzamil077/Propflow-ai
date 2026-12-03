import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { MarketplaceAiBubble } from '@/components/marketplace/marketplace-ai-bubble';
import { GUIDES } from '@/lib/guides';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dubai property guides',
  description:
    'Plain-language guides to buying, renting and investing in Dubai property — fees, service charges, off-plan risk, Ejari and more.',
};

export default async function GuidesPage() {
  const lang = await getLang();
  const t = getDictionary(lang);
  const categories = Array.from(new Set(GUIDES.map((guide) => guide.category)));
  const [featured, ...rest] = GUIDES;

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative overflow-hidden bg-ink py-12 text-white sm:py-16">
        <div className="absolute inset-0 bg-grain opacity-30" />
        <div className="container-pf relative">
          <p className="eyebrow !text-emerald-300">
            <BookOpen size={12} /> {t['nav.guides']}
          </p>
          <h1 className="display mt-3 max-w-2xl text-3xl leading-tight text-white sm:text-4xl lg:text-5xl">
            {t['guidesPage.title']}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/60">
            {t['guidesPage.subtitle']}
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {categories.map((category) => (
              <span
                key={category}
                className="rounded-full border border-white/15 px-2.5 py-1 text-[0.65rem] text-white/65"
              >
                {category}
              </span>
            ))}
          </div>
        </div>
      </section>

      <main className="container-pf py-8">
        {featured && (
          <Link
            href={`/guides/${featured.slug}`}
            className="card card-lift group grid overflow-hidden lg:grid-cols-[1.1fr_1fr]"
          >
            <div className="relative h-56 overflow-hidden bg-sand lg:h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={featured.image}
                alt={featured.title}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8">
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-brand-dark">
                {featured.category} · {featured.readMinutes} {t['guidesPage.minRead']}
              </p>
              <h2 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-ink group-hover:text-brand-dark sm:text-[1.7rem]">
                {featured.title}
              </h2>
              <p className="mt-3 text-sm leading-6 text-ink-muted">{featured.excerpt}</p>
              <p className="mt-5 inline-flex items-center gap-1 text-[0.72rem] font-bold text-brand-dark">
                {t['guides.read']} <ArrowRight size={13} className="rtl:rotate-180" />
              </p>
            </div>
          </Link>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((guide) => (
            <Link
              key={guide.slug}
              href={`/guides/${guide.slug}`}
              className="card card-lift group flex flex-col overflow-hidden"
            >
              <div className="relative h-40 overflow-hidden bg-sand">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={guide.image}
                  alt={guide.title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="absolute start-3 top-3 badge bg-white/95 text-ink shadow-sm">
                  {guide.category}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="flex items-center gap-1 text-[0.62rem] font-semibold uppercase tracking-[0.1em] text-ink-muted">
                  <Clock size={10} /> {guide.readMinutes} {t['guidesPage.minRead']} ·{' '}
                  {guide.updated}
                </p>
                <h3 className="mt-1.5 line-clamp-2 text-sm font-bold leading-snug text-ink group-hover:text-brand-dark">
                  {guide.title}
                </h3>
                <p className="mt-1.5 line-clamp-3 text-[0.72rem] leading-5 text-ink-muted">
                  {guide.excerpt}
                </p>
                <p className="mt-auto pt-3 inline-flex items-center gap-1 text-[0.68rem] font-bold text-brand-dark">
                  {t['guides.read']} <ArrowRight size={12} className="rtl:rotate-180" />
                </p>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-3 rounded-2xl border border-line bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-ink">Still deciding?</p>
            <p className="mt-1 text-[0.72rem] leading-5 text-ink-muted">
              Ask the AI about a specific building or area — it only answers from verified listings.
            </p>
          </div>
          <Link href="/properties" className="btn btn-primary btn-sm shrink-0">
            Search homes <ArrowRight size={13} className="rtl:rotate-180" />
          </Link>
        </div>
      </main>

      <PublicFooter />
      <MarketplaceAiBubble />
    </div>
  );
}
