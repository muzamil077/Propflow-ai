import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, Clock, MessageCircle } from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import {
  MarketplaceAiBubble,
  OpenMarketplaceChatButton,
} from '@/components/marketplace/marketplace-ai-bubble';
import { GUIDES, getGuide } from '@/lib/guides';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = getGuide(slug);
  return {
    title: guide ? guide.title : 'Dubai property guide',
    description: guide?.excerpt,
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, lang] = await Promise.all([params, getLang()]);
  const t = getDictionary(lang);
  const guide = getGuide(slug);
  if (!guide) notFound();

  const related = GUIDES.filter(
    (item) => item.slug !== guide.slug && item.category === guide.category,
  );
  const suggestions = (related.length > 0 ? related : GUIDES.filter((item) => item.slug !== guide.slug)).slice(
    0,
    3,
  );

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <article>
        <header className="relative overflow-hidden bg-ink py-10 text-white sm:py-14">
          <div className="absolute inset-0 bg-grain opacity-30" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={guide.image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/90 to-ink/40" />
          <div className="container-pf relative max-w-3xl">
            <Link
              href="/guides"
              className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold text-white/60 hover:text-white"
            >
              <ArrowLeft size={13} className="rtl:rotate-180" /> {t['guidesPage.back']}
            </Link>
            <p className="mt-5 flex flex-wrap items-center gap-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-emerald-300">
              <span>{guide.category}</span>
              <span className="text-white/30">·</span>
              <span className="inline-flex items-center gap-1 text-white/60">
                <Clock size={11} /> {guide.readMinutes} {t['guidesPage.minRead']}
              </span>
              <span className="text-white/30">·</span>
              <span className="text-white/60">
                {t['guidesPage.updated']} {guide.updated}
              </span>
            </p>
            <h1 className="display mt-3 text-3xl leading-tight text-white sm:text-4xl">
              {guide.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-white/60">{guide.excerpt}</p>
          </div>
        </header>

        <div className="container-pf grid gap-8 py-10 lg:grid-cols-[1fr_300px]">
          <div className="card p-6 sm:p-8">
            <div className="prose-pf max-w-none">
              {guide.sections.map((section) => (
                <section key={section.heading} className="mb-8 last:mb-0">
                  <h2 className="text-xl font-bold tracking-tight text-ink">{section.heading}</h2>
                  {section.body.map((paragraph, index) => (
                    <p key={index} className="mt-3 text-[0.9rem] leading-7 text-ink-soft">
                      {paragraph}
                    </p>
                  ))}
                </section>
              ))}
            </div>

            <div className="mt-8 flex items-start gap-2 rounded-xl bg-sand/60 px-4 py-3 text-[0.68rem] leading-5 text-ink-muted">
              <BookOpen size={14} className="mt-0.5 shrink-0 text-brand-dark" />
              This guide is general information, not legal or financial advice. Fees, visa rules and
              regulations change — confirm current requirements with the relevant authority before you
              commit.
            </div>
          </div>

          <aside className="space-y-3 lg:sticky lg:top-[86px] lg:self-start">
            <div className="card p-5">
              <p className="text-sm font-bold text-ink">Talk it through</p>
              <p className="mt-1 text-[0.7rem] leading-5 text-ink-muted">
                Ask the AI about a building, a fee or the buying process. A human agent takes over
                when you are ready.
              </p>
              <OpenMarketplaceChatButton className="btn btn-brand btn-sm mt-3 w-full">
                <MessageCircle size={13} /> {t['property.askAi']}
              </OpenMarketplaceChatButton>
              <Link href="/properties" className="btn btn-ghost btn-sm mt-2 w-full">
                Search homes <ArrowRight size={13} className="rtl:rotate-180" />
              </Link>
            </div>

            <div className="rounded-xl border border-line bg-white p-4">
              <p className="text-[0.68rem] font-bold text-ink">Selling or renting out?</p>
              <p className="mt-1 text-[0.66rem] leading-5 text-ink-muted">
                An approved agency can value your home. Nothing is published without your approval.
              </p>
              <Link href="/list-your-property" className="btn btn-secondary btn-sm mt-3 w-full">
                {t['owner.cta']}
              </Link>
            </div>

            {suggestions.length > 0 && (
              <div className="rounded-xl border border-line bg-white p-4">
                <p className="text-[0.68rem] font-bold text-ink">{t['guidesPage.related']}</p>
                <ul className="mt-2 space-y-2">
                  {suggestions.map((item) => (
                    <li key={item.slug}>
                      <Link
                        href={`/guides/${item.slug}`}
                        className="text-[0.7rem] font-medium leading-5 text-ink-soft hover:text-brand-dark"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </article>

      <PublicFooter />
      <MarketplaceAiBubble />
    </div>
  );
}
