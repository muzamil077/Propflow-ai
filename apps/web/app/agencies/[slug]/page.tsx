import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  CalendarCheck,
  Clock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { ChatWidget } from '@/components/chat-widget';
import { PropertyCard } from '@/components/property-card';
import { serverApiSafe } from '@/lib/api';
import type { AgencySummary } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const agency = await serverApiSafe<AgencySummary>(`/public/agencies/${slug}`);
  return {
    title: agency ? agency.name : 'Agency',
    description:
      agency?.description ??
      'Browse live Dubai listings and chat with an AI assistant that knows the agency’s stock.',
  };
}

export default async function AgencyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const agency = await serverApiSafe<AgencySummary>(`/public/agencies/${slug}`);
  if (!agency) notFound();

  const brandColor = agency.brandColor || '#0E9F6E';
  const featured = agency.featured ?? [];

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative overflow-hidden text-white">
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(125deg, ${brandColor} 0%, #0B1B26 82%)` }}
        />
        <div className="absolute inset-0 bg-grain opacity-25" />
        <div className="absolute -right-24 top-10 h-80 w-80 rounded-full bg-white/10 blur-3xl" />

        <div className="container-pf relative py-10 lg:py-14">
          <nav className="flex items-center gap-2 text-[0.7rem] text-white/55">
            <Link href="/" className="hover:text-white">
              Home
            </Link>
            <span>/</span>
            <Link href="/agencies" className="hover:text-white">
              Agencies
            </Link>
            <span>/</span>
            <span className="text-white/80">{agency.name}</span>
          </nav>

          <div className="mt-8 grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
            <div className="animate-fade-up">
              <div className="flex items-center gap-3">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-white text-lg font-extrabold text-ink shadow-lg">
                  {agency.name
                    .split(' ')
                    .map((part) => part[0])
                    .join('')
                    .slice(0, 2)}
                </span>
                <div>
                  <span className="badge bg-white/15 text-white">
                    <BadgeCheck size={11} /> Approved agency
                  </span>
                  <p className="mt-1.5 flex items-center gap-1 text-[0.72rem] text-white/65">
                    <MapPin size={11} /> {agency.address ?? agency.city ?? 'Dubai'}
                  </p>
                </div>
              </div>

              <h1 className="mt-6 text-4xl font-bold leading-[1.05] tracking-[-0.04em] sm:text-5xl">
                {agency.name}
              </h1>
              <p className="mt-4 max-w-xl text-[0.95rem] leading-7 text-white/70">
                {agency.description ??
                  'A Dubai real estate agency using PropFlow AI to answer every enquiry, qualify every buyer and book viewings around the clock.'}
              </p>

              <div className="mt-7 grid max-w-md grid-cols-3 gap-3">
                {[
                  { label: 'Live listings', value: agency.counts?.properties ?? featured.length },
                  { label: 'Team', value: agency.counts?.team ?? agency.team?.length ?? 0 },
                  { label: 'Viewing', value: `${agency.viewingDurationMinutes ?? 45} min` },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-xl border border-white/15 bg-white/[0.07] px-3 py-3 backdrop-blur"
                  >
                    <p className="text-xl font-extrabold leading-none">{stat.value}</p>
                    <p className="mt-1.5 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-white/55">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-1.5">
                {(agency.areasServed ?? []).map((area) => (
                  <span
                    key={area}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1 text-[0.68rem] font-medium text-white/70"
                  >
                    {area}
                  </span>
                ))}
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href={`/agencies/${agency.slug}/properties`}
                  className="btn bg-white text-ink hover:bg-sand"
                >
                  Browse all listings <ArrowRight size={15} />
                </Link>
                <a
                  href="#chat"
                  className="btn border border-white/25 bg-white/10 text-white hover:bg-white/15"
                >
                  <CalendarCheck size={15} /> Book a viewing
                </a>
              </div>

              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[0.68rem] text-white/50">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={12} /> Human agents close every deal
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock size={12} /> AI replies 24/7
                </span>
              </div>
            </div>

            <div id="chat" className="animate-fade-up delay-2">
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-white/50">
                  Live AI assistant
                </p>
                <span className="flex items-center gap-1.5 text-[0.66rem] font-semibold text-emerald-300">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-300" />
                  Online now
                </span>
              </div>
              <ChatWidget
                agencySlug={agency.slug}
                agencyName={agency.name}
                brandColor={brandColor}
                variant="inline"
                className="shadow-2xl"
              />
              <p className="mt-3 px-1 text-center text-[0.62rem] leading-4 text-white/40">
                AI assistant · answers from this agency&apos;s approved listings and approved
                knowledge. Never negotiates or invents prices.
              </p>
            </div>
          </div>
        </div>
      </section>

      {featured.length > 0 && (
        <section className="py-14 lg:py-18">
          <div className="container-pf">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Featured homes</p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
                  Handpicked by the {agency.name} team
                </h2>
              </div>
              <Link
                href={`/agencies/${agency.slug}/properties`}
                className="btn btn-secondary btn-sm self-start"
              >
                View all {agency.counts?.properties ?? featured.length} listings{' '}
                <ArrowRight size={14} />
              </Link>
            </div>
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.slice(0, 6).map((property) => (
                <PropertyCard key={property.id} property={property} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="border-y border-line/70 bg-sand/40 py-14">
        <div className="container-pf grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="eyebrow">About the agency</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              Local expertise, backed by an always-on assistant.
            </h2>
            <p className="mt-4 text-[0.9rem] leading-7 text-ink-muted">
              {agency.description ??
                `${agency.name} works across ${(agency.areasServed ?? ['Dubai']).join(', ')}. The team uses PropFlow AI to answer enquiries instantly, qualify buyers transparently and keep every follow-up compliant.`}
            </p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {[
                {
                  Icon: Building2,
                  title: 'Live listing book',
                  body: 'Every answer is grounded in the agency’s own availability and pricing.',
                },
                {
                  Icon: CalendarCheck,
                  title: 'Real viewing slots',
                  body: `Viewings run ${agency.viewingDurationMinutes ?? 45} minutes, checked against agent availability.`,
                },
                {
                  Icon: Users,
                  title: 'Human takeover',
                  body: 'A named agent can join any conversation and pause the AI instantly.',
                },
                {
                  Icon: ShieldCheck,
                  title: 'Consent-first follow-up',
                  body: 'Quiet hours, consent records and one-click unsubscribe are built in.',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-brand-dark shadow-sm">
                    <item.Icon size={16} />
                  </span>
                  <div>
                    <p className="text-[0.82rem] font-bold text-ink">{item.title}</p>
                    <p className="mt-1 text-[0.75rem] leading-5 text-ink-muted">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-6">
            <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-ink-muted">
              Contact
            </p>
            <div className="mt-4 space-y-3.5">
              {agency.phone && (
                <a
                  href={`tel:${agency.phone.replace(/\s/g, '')}`}
                  className="flex items-center gap-3 text-[0.85rem] text-ink-soft hover:text-ink"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-sand text-ink">
                    <Phone size={15} />
                  </span>
                  {agency.phone}
                </a>
              )}
              {agency.email && (
                <a
                  href={`mailto:${agency.email}`}
                  className="flex items-center gap-3 text-[0.85rem] text-ink-soft hover:text-ink"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-lg bg-sand text-ink">
                    <Mail size={15} />
                  </span>
                  {agency.email}
                </a>
              )}
              <div className="flex items-center gap-3 text-[0.85rem] text-ink-soft">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-sand text-ink">
                  <MapPin size={15} />
                </span>
                {agency.address ?? agency.city ?? 'Dubai'}
              </div>
            </div>
            <div className="mt-5 rounded-xl bg-brand-soft/70 p-3.5">
              <p className="text-[0.72rem] font-bold text-brand-dark">Prefer to chat?</p>
              <p className="mt-1 text-[0.7rem] leading-5 text-ink-muted">
                The AI assistant answers instantly, then hands you to a human when you ask.
              </p>
              <a href="#chat" className="btn btn-brand btn-sm mt-3 w-full">
                Open the AI chat
              </a>
            </div>
          </div>
        </div>
      </section>

      {agency.team && agency.team.length > 0 && (
        <section className="py-14">
          <div className="container-pf">
            <p className="eyebrow">The team</p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
              People behind the assistant
            </h2>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {agency.team.map((member) => (
                <div key={member.id} className="card flex items-center gap-3 p-4">
                  {member.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={member.avatarUrl}
                      alt={member.name}
                      className="h-11 w-11 rounded-full object-cover"
                    />
                  ) : (
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-ink text-xs font-bold text-white">
                      {member.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-[0.82rem] font-bold text-ink">{member.name}</p>
                    <p className="truncate text-[0.68rem] text-ink-muted">
                      {member.title ?? member.role.replaceAll('_', ' ').toLowerCase()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="pb-16">
        <div className="container-pf">
          <div className="relative overflow-hidden rounded-2xl bg-ink px-6 py-10 text-white sm:px-10">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/25 blur-3xl" />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[0.68rem] font-bold uppercase tracking-[0.14em] text-emerald-300">
                  Ready when you are
                </p>
                <h2 className="mt-2 text-2xl font-bold tracking-tight">
                  Tell the AI what you&apos;re looking for.
                </h2>
                <p className="mt-1.5 text-[0.82rem] text-white/60">
                  It will match live listings, answer questions and book a viewing with a real
                  agent.
                </p>
              </div>
              <a href="#chat" className="btn btn-brand shrink-0">
                Start the chat <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
