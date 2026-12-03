import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarCheck,
  Clock,
  Globe2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { PropertyCard } from '@/components/property-card';
import { InquiryForm } from '@/components/inquiry-form';
import { ChatWidget, OpenChatButton } from '@/components/chat-widget';
import { serverApiSafe } from '@/lib/api';
import { initials } from '@/lib/format';
import { getDictionary } from '@/lib/i18n';
import { getLang } from '@/lib/lang-server';
import type { PublicAgent } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const agent = await serverApiSafe<PublicAgent>(`/public/agents/${id}`);
  return {
    title: agent ? `${agent.name} · Dubai agent` : 'Dubai agent',
    description: agent
      ? `${agent.name} at ${agent.agency.name} — verified Dubai property specialist.`
      : 'Verified Dubai property agent.',
  };
}

export default async function AgentPage({ params }: { params: Promise<{ id: string }> }) {
  const [{ id }, lang] = await Promise.all([params, getLang()]);
  const t = getDictionary(lang);
  const agent = await serverApiSafe<PublicAgent>(`/public/agents/${id}`);
  if (!agent) notFound();

  const agency = agent.agency;
  const listings = agent.listings ?? [];
  const mailSubject = encodeURIComponent(`Enquiry via ${agent.name} — PropFlow`);
  const mailBody = encodeURIComponent(
    `Hello ${agent.name},\n\nI found your profile on PropFlow and would like help with a property in Dubai.\n\nThank you.`,
  );

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section
        className="relative overflow-hidden text-white"
        style={{ background: `linear-gradient(120deg, ${agency.brandColor || '#0E9F6E'} 0%, #0B1B26 90%)` }}
      >
        <div className="absolute inset-0 bg-grain opacity-30" />
        <div className="container-pf relative py-10 sm:py-14">
          <Link
            href="/agents"
            className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold text-white/60 hover:text-white"
          >
            <ArrowLeft size={13} className="rtl:rotate-180" /> {t['agentsPage.back']}
          </Link>

          <div className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex items-center gap-4">
              <span className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/15 text-xl font-extrabold ring-1 ring-white/25">
                {agent.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={agent.avatarUrl} alt={agent.name} className="h-full w-full object-cover" />
                ) : (
                  initials(agent.name)
                )}
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{agent.name}</h1>
                  {agent.verified && (
                    <span className="badge bg-white/15 text-white backdrop-blur">
                      <BadgeCheck size={11} className="text-emerald-300" /> {t['agentsPage.verified']}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-white/65">
                  {agent.title ?? 'Property consultant'} ·{' '}
                  <Link href={`/agencies/${agency.slug}`} className="underline-offset-2 hover:underline">
                    {agency.name}
                  </Link>
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.68rem] text-white/55">
                  <span className="inline-flex items-center gap-1">
                    <MapPin size={11} /> {agency.areasServed?.slice(0, 2).join(' · ') || 'Dubai'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} /> {t['agentsPage.response']}: {agent.avgResponseMinutes ?? '—'} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Star size={11} className="text-amber-300" /> {agent.stats.viewings} viewings
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {agent.phone && (
                <a
                  href={`tel:${agent.phone.replace(/\s/g, '')}`}
                  className="btn btn-sm !border-white/20 !bg-white/10 !text-white hover:!bg-white/20"
                >
                  <Phone size={13} /> {t['property.call']}
                </a>
              )}
              {agent.email && (
                <a
                  href={`mailto:${agent.email}?subject=${mailSubject}&body=${mailBody}`}
                  className="btn btn-sm !border-white/20 !bg-white/10 !text-white hover:!bg-white/20"
                >
                  <Mail size={13} /> {t['property.email']}
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      <main className="container-pf grid gap-6 py-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-6">
          <section className="card p-5 sm:p-6">
            <p className="eyebrow">{t['agentsPage.about']}</p>
            <p className="mt-3 text-sm leading-7 text-ink-soft">
              {agent.bio ??
                `${agent.name} is a property consultant at ${agency.name}, helping buyers and tenants across Dubai.`}
            </p>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  {t['agentsPage.specialties']}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {agent.specialties.length > 0 ? (
                    agent.specialties.map((specialty) => (
                      <span key={specialty} className="badge bg-brand-soft text-brand-dark">
                        {specialty}
                      </span>
                    ))
                  ) : (
                    <span className="text-[0.72rem] text-ink-muted">Residential property</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[0.65rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                  {t['agents.languages']}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {agent.languages.length > 0 ? (
                    agent.languages.map((language) => (
                      <span key={language} className="badge border border-line bg-white text-ink-muted">
                        {language}
                      </span>
                    ))
                  ) : (
                    <span className="text-[0.72rem] text-ink-muted">English</span>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-4">
              <span
                className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-sm font-extrabold text-white"
                style={{ backgroundColor: agency.brandColor || '#0E9F6E' }}
              >
                {initials(agency.name)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-ink">{agency.name}</p>
                  <span className="badge bg-brand-soft text-brand-dark">
                    <ShieldCheck size={10} /> {t['property.approved']}
                  </span>
                </div>
                <p className="mt-1 text-[0.72rem] leading-5 text-ink-muted">
                  {agency.areasServed?.join(' · ') || agency.city || 'Dubai'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/agencies/${agency.slug}`} className="btn btn-ghost btn-sm">
                    <Building2 size={13} /> {t['property.approved']}
                  </Link>
                  <Link
                    href={`/agencies/${agency.slug}/properties`}
                    className="btn btn-secondary btn-sm"
                  >
                    {t['agentsPage.viewListings']} <ArrowRight size={13} className="rtl:rotate-180" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {listings.length > 0 && (
            <section>
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="eyebrow">{t['agentsPage.listings']}</p>
                  <h2 className="mt-1.5 text-xl font-bold tracking-tight text-ink">
                    {t['property.similarTitle']}
                  </h2>
                </div>
                <Link
                  href={`/agencies/${agency.slug}/properties`}
                  className="text-[0.7rem] font-bold text-brand-dark hover:underline"
                >
                  {t['property.allListings']}
                </Link>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {listings.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-3 lg:sticky lg:top-[86px] lg:self-start">
          <div className="card p-5">
            <p className="text-sm font-bold text-ink">{t['agentsPage.contact']}</p>
            <p className="mt-1 text-[0.68rem] leading-5 text-ink-muted">
              Send an enquiry and {agent.name.split(' ')[0]} or the agency team will reply.
            </p>
            <div className="mt-3 space-y-2">
              <OpenChatButton className="btn btn-brand w-full">
                <MessageCircle size={14} /> {t['quick.ai']}
              </OpenChatButton>
              {agent.phone && (
                <a
                  href={`tel:${agent.phone.replace(/\s/g, '')}`}
                  className="btn btn-secondary w-full"
                >
                  <Phone size={14} /> {agent.phone}
                </a>
              )}
              {agent.email && (
                <a
                  href={`mailto:${agent.email}?subject=${mailSubject}&body=${mailBody}`}
                  className="btn btn-ghost w-full"
                >
                  <Mail size={14} /> {agent.email}
                </a>
              )}
            </div>

            <div className="mt-5 border-t border-line/70 pt-4">
              <InquiryForm agencySlug={agency.slug} />
            </div>
          </div>

          <div className="rounded-xl border border-line bg-white p-4">
            <p className="flex items-center gap-1.5 text-[0.68rem] font-bold text-ink">
              <CalendarCheck size={13} className="text-brand" /> {t['property.book']}
            </p>
            <p className="mt-1.5 text-[0.66rem] leading-5 text-ink-muted">
              Ask the AI for live viewing slots, or request a time in your enquiry. A human agent
              confirms every appointment.
            </p>
          </div>

          <div className="rounded-xl border border-line bg-white p-4">
            <p className="flex items-center gap-1.5 text-[0.68rem] font-bold text-ink">
              <Globe2 size={13} className="text-brand" /> {t['agents.languages']}
            </p>
            <p className="mt-1.5 text-[0.66rem] leading-5 text-ink-muted">
              {agent.languages.join(' · ') || 'English'}
            </p>
          </div>

          <Link
            href="/agents"
            className="btn btn-ghost btn-sm w-full"
          >
            <ArrowLeft size={13} className="rtl:rotate-180" /> {t['agentsPage.back']}
          </Link>
        </aside>
      </main>

      <PublicFooter />
      <ChatWidget
        agencySlug={agency.slug}
        agencyName={agency.name}
        brandColor={agency.brandColor}
      />
    </div>
  );
}
