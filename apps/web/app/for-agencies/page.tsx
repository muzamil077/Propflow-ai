import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  Ban,
  Bot,
  Building2,
  CalendarCheck,
  Check,
  Clock,
  Eye,
  Inbox,
  LineChart,
  MapPin,
  MessageSquare,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Zap,
} from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { serverApiSafe } from '@/lib/api';
import type { PublicAgency } from '@/lib/types';

export const dynamic = 'force-dynamic';

const FALLBACK_AGENCIES: PublicAgency[] = [
  {
    id: 'marina',
    name: 'Marina & Co.',
    slug: 'marina-and-co',
    description:
      'Boutique waterfront specialists for Dubai Marina, JLT and Bluewaters — with an AI assistant that qualifies and books around the clock.',
    brandColor: '#0E9F6E',
    city: 'Dubai',
    areasServed: ['Dubai Marina', 'JLT', 'Bluewaters', 'Downtown'],
    propertyCount: 8,
    teamSize: 4,
  },
  {
    id: 'palm',
    name: 'Palm Gate Properties',
    slug: 'palm-gate-properties',
    description:
      'Palm Jumeirah villa and beachfront specialists pairing discreet, relationship-led service with always-on AI follow-up.',
    brandColor: '#0B6E69',
    city: 'Dubai',
    areasServed: ['Palm Jumeirah', 'Jumeirah Bay', 'Al Sufouh'],
    propertyCount: 4,
    teamSize: 4,
  },
];

export default async function ForAgenciesPage() {
  const agencies = (await serverApiSafe<PublicAgency[]>('/public/agencies')) ?? FALLBACK_AGENCIES;

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line/70">
        <div className="absolute inset-0 bg-grain opacity-60" />
        <div className="absolute -right-40 top-0 h-[620px] w-[620px] rounded-full bg-brand/10 blur-3xl" />
        <div className="container-pf relative grid gap-14 py-16 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:py-24">
          <div className="animate-fade-up">
            <div className="flex flex-wrap items-center gap-2">
              <span className="badge bg-ink text-white">
                <Sparkles size={11} /> AI-native real estate
              </span>
              <span className="badge border border-line bg-white text-ink-muted">
                Dubai · AED · built for the UAE
              </span>
            </div>

            <h1 className="mt-6 text-[2.7rem] font-bold leading-[1.02] tracking-[-0.045em] text-ink sm:text-6xl lg:text-[4.35rem]">
              Every lead answered.
              <span className="display mt-1 block italic text-brand-dark">
                Every viewing booked.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-[1.02rem] leading-7 text-ink-soft">
              PropFlow AI answers every enquiry in seconds, qualifies the buyer with a
              transparent score, books viewings against real availability, and follows up with
              consent. Your agents step in only when it matters.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/agencies/marina-and-co" className="btn btn-brand btn-lg">
                <MessageSquare size={17} /> Chat with the AI
              </Link>
              <Link href="/login" className="btn btn-secondary btn-lg">
                Open the agent demo <ArrowRight size={16} />
              </Link>
            </div>

            <p className="mt-4 text-[0.76rem] text-ink-muted">
              New agency?{' '}
              <Link href="/register" className="font-semibold text-brand-dark hover:underline">
                Create your account <ArrowRight size={12} className="inline align-[-1px]" />
              </Link>
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5">
                <Check size={13} className="text-brand" /> No credit card
              </span>
              <span className="flex items-center gap-1.5">
                <Check size={13} className="text-brand" /> Seeded Dubai data
              </span>
              <span className="flex items-center gap-1.5">
                <Check size={13} className="text-brand" /> Human always closes
              </span>
            </div>
          </div>

          <div className="relative animate-fade-up delay-2">
            <div className="absolute -inset-10 rounded-full bg-brand-glow blur-2xl" />
            <div className="relative mx-auto max-w-[520px]">
              <div className="rounded-[26px] border border-white/70 bg-white/95 p-3.5 shadow-lift backdrop-blur">
                <div className="flex items-center justify-between rounded-2xl bg-sand/70 px-4 py-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-white">
                      <Bot size={16} />
                    </span>
                    <div>
                      <p className="text-xs font-bold text-ink">Marina & Co. · AI assistant</p>
                      <p className="flex items-center gap-1 text-[0.64rem] text-ink-muted">
                        <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Online · replies in
                        seconds
                      </p>
                    </div>
                  </div>
                  <span className="badge bg-white text-brand-dark shadow-sm">Live demo</span>
                </div>

                <div className="space-y-3 px-1.5 py-5">
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 text-[0.78rem] leading-5 text-white">
                      Hi — looking for a 2-bed in Dubai Marina around AED 2.5M. Is Marina Heights
                      still available?
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="max-w-[88%] rounded-2xl rounded-bl-md border border-line bg-white px-3.5 py-2.5 text-[0.78rem] leading-5 text-ink-soft shadow-sm">
                      Yes — Marina Heights is available at <strong>AED 2,450,000</strong>. 2 beds,
                      3 baths, 1,320 sq ft with a full sea view. Are you buying or renting?
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pl-1">
                    {['Buying', 'Renting', 'Book a viewing'].map((reply, index) => (
                      <span
                        key={reply}
                        className={`rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold ${
                          index === 0
                            ? 'border-brand bg-brand-soft text-brand-dark'
                            : 'border-line bg-white text-ink-muted'
                        }`}
                      >
                        {reply}
                      </span>
                    ))}
                  </div>

                  <div className="rounded-xl border border-line bg-white p-2 shadow-sm">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/areas/dubai-marina.jpg"
                        alt="Marina Heights"
                        className="h-14 w-20 rounded-lg object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.72rem] font-bold text-ink">
                          Marina Heights — 2BR with full sea view
                        </p>
                        <p className="mt-0.5 text-[0.65rem] text-ink-muted">
                          Dubai Marina · 2 bed · 1,320 sq ft
                        </p>
                        <p className="mt-1 text-[0.72rem] font-bold text-brand-dark">
                          AED 2,450,000
                        </p>
                      </div>
                      <span className="badge bg-brand-soft text-brand-dark">Available</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-line bg-cream px-3 py-2.5">
                  <span className="flex-1 text-[0.72rem] text-ink-muted">
                    Ask about a home, area or viewing…
                  </span>
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-brand text-white">
                    <ArrowRight size={13} />
                  </span>
                </div>
              </div>

              <div className="absolute -right-4 -top-7 hidden rounded-2xl border border-line bg-white p-3 shadow-soft sm:block">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-50 text-amber-700">
                    <Zap size={16} />
                  </span>
                  <div>
                    <p className="text-[0.6rem] font-bold uppercase tracking-[0.12em] text-ink-muted">
                      Lead score
                    </p>
                    <p className="text-sm font-extrabold text-ink">
                      100 <span className="text-[0.62rem] font-semibold text-amber-700">HOT</span>
                    </p>
                  </div>
                </div>
              </div>

              <div className="absolute -bottom-6 -left-4 hidden items-center gap-2.5 rounded-2xl border border-line bg-white px-3.5 py-3 shadow-soft sm:flex">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-brand-dark">
                  <CalendarCheck size={15} />
                </span>
                <div>
                  <p className="text-[0.62rem] font-bold text-ink">Viewing confirmed</p>
                  <p className="text-[0.6rem] text-ink-muted">Thu 10:00 · Sarah Thompson</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-line/70 bg-white/60">
          <div className="container-pf flex flex-wrap items-center justify-between gap-4 py-5 text-[0.7rem] font-semibold uppercase tracking-[0.14em] text-ink-muted">
            <span>Built for the Dubai market</span>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
              {['Dubai Marina', 'Palm Jumeirah', 'Downtown Dubai', 'JLT', 'JVC'].map((area) => (
                <span key={area} className="flex items-center gap-1.5">
                  <MapPin size={11} className="text-brand" /> {area}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 lg:py-24" id="for-agencies">
        <div className="container-pf">
          <div className="max-w-2xl">
            <p className="eyebrow">The whole front desk, automated</p>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-ink sm:text-[2.6rem]">
              One AI teammate for the work that
              <span className="display italic text-brand-dark"> eats your day.</span>
            </h2>
            <p className="mt-4 text-[0.95rem] leading-7 text-ink-muted">
              Not a chatbot bolted onto a website. PropFlow runs the full enquiry-to-viewing
              journey with real tools, real listings and a real audit trail.
            </p>
          </div>

          <div className="mt-11 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="card card-lift p-6">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-sand text-ink">
                  <feature.Icon size={19} strokeWidth={1.8} />
                </span>
                <h3 className="mt-4 text-[0.98rem] font-bold text-ink">{feature.title}</h3>
                <p className="mt-2 text-[0.83rem] leading-6 text-ink-muted">{feature.body}</p>
                <p className="mt-4 flex items-center gap-1.5 text-[0.72rem] font-semibold text-brand-dark">
                  <Check size={12} /> {feature.proof}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-line/70 bg-sand/50 py-20 lg:py-24">
        <div className="container-pf">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow">The journey</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-[2.4rem]">
                From first question to signed viewing — in minutes.
              </h2>
            </div>
            <Link
              href="/agencies/marina-and-co"
              className="btn btn-secondary self-start md:self-auto"
            >
              Try the live journey <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-5">
            {STEPS.map((step, index) => (
              <div key={step.title} className="relative">
                {index < STEPS.length - 1 && (
                  <div className="absolute left-10 top-5 hidden h-px w-[calc(100%-1.5rem)] bg-line md:block" />
                )}
                <div className="relative">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-full text-sm font-extrabold ${
                      index === 4
                        ? 'bg-brand text-white'
                        : 'border border-line bg-white text-ink'
                    }`}
                  >
                    {index === 4 ? <BadgeCheck size={17} /> : `0${index + 1}`}
                  </span>
                  <h3 className="mt-4 text-[0.9rem] font-bold text-ink">{step.title}</h3>
                  <p className="mt-1.5 text-[0.78rem] leading-5 text-ink-muted">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Dashboard feature */}
      <section className="relative overflow-hidden bg-ink py-20 text-white lg:py-24">
        <div className="absolute -left-32 top-10 h-80 w-80 rounded-full bg-brand/20 blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-brand/10 blur-3xl" />
        <div className="container-pf relative grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <div>
            <p className="eyebrow !text-emerald-300">Built for the team, not just the bot</p>
            <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight sm:text-[2.6rem]">
              The agent inbox your team will actually use.
            </h2>
            <p className="mt-4 max-w-lg text-[0.95rem] leading-7 text-white/60">
              Every AI conversation arrives with a score, a reason and a full transcript. Take
              over with one click — the AI pauses instantly and never speaks for you again until
              you hand it back.
            </p>
            <ul className="mt-7 space-y-3.5">
              {[
                'Transparent lead scoring — every point explained',
                'Live AI transcript, tool calls and consent history',
                'Takeover, assign, add notes and change status in one place',
                'Manager view of funnel, sources, response time and AI cost',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-[0.86rem] text-white/75">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand/20 text-emerald-300">
                    <Check size={12} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/login" className="btn btn-brand mt-8">
              Open the agent inbox <ArrowRight size={15} />
            </Link>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3 shadow-2xl backdrop-blur">
            <div className="rounded-xl bg-cream p-4 text-ink">
              <div className="flex items-center justify-between border-b border-line pb-3">
                <div>
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.14em] text-ink-muted">
                    Marina & Co. · Today
                  </p>
                  <p className="mt-0.5 text-sm font-bold">Good morning, Nadia</p>
                </div>
                <span className="badge bg-brand-soft text-brand-dark">12 open leads</span>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {[
                  { label: 'Hot leads', value: '6', icon: Zap },
                  { label: 'Viewings', value: '4', icon: CalendarCheck },
                  { label: 'AI handled', value: '86%', icon: Bot },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-lg border border-line bg-white p-2.5">
                    <stat.icon size={13} className="text-brand" />
                    <p className="mt-1.5 text-lg font-extrabold leading-none">{stat.value}</p>
                    <p className="mt-1 text-[0.58rem] font-semibold uppercase tracking-wide text-ink-muted">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-1.5">
                {[
                  { name: 'Aisha Al Nuaimi', detail: 'Marina Heights · 2BR', score: 100, tone: 'bg-red-50 text-red-700' },
                  { name: 'Tom Becker', detail: 'Viewing tomorrow · 14:00', score: 100, tone: 'bg-red-50 text-red-700' },
                  { name: 'Priya Nair', detail: 'JLT 1BR · mortgage approved', score: 87, tone: 'bg-amber-50 text-amber-800' },
                ].map((lead) => (
                  <div
                    key={lead.name}
                    className="flex items-center justify-between rounded-lg border border-line bg-white px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="grid h-6 w-6 place-items-center rounded-full bg-ink text-[0.55rem] font-bold text-white">
                        {lead.name.split(' ').map((part) => part[0]).join('')}
                      </span>
                      <div>
                        <p className="text-[0.68rem] font-bold">{lead.name}</p>
                        <p className="text-[0.58rem] text-ink-muted">{lead.detail}</p>
                      </div>
                    </div>
                    <span className={`rounded-full px-1.5 py-0.5 text-[0.58rem] font-bold ${lead.tone}`}>
                      {lead.score}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-3 rounded-lg bg-ink px-3 py-2.5 text-white">
                <div className="flex items-center justify-between">
                  <p className="text-[0.62rem] font-semibold text-white/70">AI activity today</p>
                  <p className="text-[0.58rem] text-emerald-300">+18% vs last week</p>
                </div>
                <div className="mt-2 flex items-end gap-1">
                  {[30, 44, 38, 56, 48, 70, 62, 84, 74, 90, 68, 96].map((height, index) => (
                    <span
                      key={index}
                      className="flex-1 rounded-sm bg-brand/80"
                      style={{ height: `${height * 0.3}px` }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust */}
      <section id="trust" className="py-20 lg:py-24">
        <div className="container-pf">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-xl">
              <p className="eyebrow">Trust, by design</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink sm:text-[2.4rem]">
                An AI that knows what it must never do.
              </h2>
            </div>
            <p className="max-w-sm text-[0.85rem] leading-6 text-ink-muted">
              Guardrails are enforced in code and in the prompt. The demo is built to make them
              visible, not hide them.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GUARDRAILS.map((item) => (
              <div key={item.title} className="card p-5">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand-dark">
                    <item.Icon size={17} />
                  </span>
                  <div>
                    <h3 className="text-[0.88rem] font-bold text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-[0.78rem] leading-5 text-ink-muted">{item.body}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Agencies */}
      <section className="border-y border-line/70 bg-sand/40 py-20">
        <div className="container-pf">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="eyebrow">Live in the demo</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-ink">
                Two Dubai agencies. Real AI journeys.
              </h2>
            </div>
            <Link href="/agencies" className="btn btn-secondary self-start">
              View all agencies <ArrowRight size={15} />
            </Link>
          </div>

          <div className="mt-9 grid gap-5 md:grid-cols-2">
            {agencies.slice(0, 2).map((agency) => (
              <Link
                key={agency.slug}
                href={`/agencies/${agency.slug}`}
                className="card card-lift group overflow-hidden"
              >
                <div
                  className="relative h-32 overflow-hidden"
                  style={{
                    background: `linear-gradient(120deg, ${agency.brandColor} 0%, #0B1B26 100%)`,
                  }}
                >
                  <div className="absolute inset-0 bg-grain opacity-30" />
                  <div className="absolute bottom-4 left-5 flex items-center gap-3">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/95 text-sm font-extrabold text-ink shadow">
                      {agency.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)}
                    </span>
                    <div className="text-white">
                      <p className="text-base font-bold">{agency.name}</p>
                      <p className="text-[0.68rem] text-white/70">
                        {agency.city ?? 'Dubai'} · {agency.propertyCount ?? 0} listings ·{' '}
                        {agency.teamSize ?? 0} agents
                      </p>
                    </div>
                  </div>
                </div>
                <div className="p-5">
                  <p className="line-clamp-2 text-[0.84rem] leading-6 text-ink-muted">
                    {agency.description}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(agency.areasServed ?? []).slice(0, 4).map((area) => (
                      <span
                        key={area}
                        className="rounded-full border border-line bg-cream px-2.5 py-1 text-[0.66rem] font-medium text-ink-muted"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                  <p className="mt-5 flex items-center gap-1.5 text-[0.78rem] font-bold text-brand-dark">
                    Visit the microsite
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 lg:py-24">
        <div className="container-pf">
          <div className="relative overflow-hidden rounded-[28px] border border-line bg-sand px-6 py-14 text-center sm:px-12">
            <div className="absolute inset-0 bg-grain opacity-50" />
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand/15 blur-3xl" />
            <div className="relative mx-auto max-w-2xl">
              <span className="badge bg-white text-brand-dark shadow-sm">
                <Star size={11} /> Demo environment
              </span>
              <h2 className="mt-5 text-3xl font-bold tracking-tight text-ink sm:text-[2.7rem]">
                See the whole journey in
                <span className="display italic text-brand-dark"> under ten minutes.</span>
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-[0.92rem] leading-7 text-ink-muted">
                Chat with a seeded AI assistant, book a real viewing, take over as an agent, then
                switch to the manager and admin views. Every account uses the same demo password.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/login" className="btn btn-brand btn-lg">
                  Choose a demo account <ArrowRight size={16} />
                </Link>
                <Link href="/agencies/marina-and-co" className="btn btn-secondary btn-lg">
                  Start as a buyer
                </Link>
              </div>
              <p className="mt-4 text-[0.68rem] text-ink-muted">
                Password for all accounts: <strong>Demo1234!</strong> · New agency?{' '}
                <Link href="/register" className="font-semibold text-brand-dark hover:underline">
                  Create an account
                </Link>
              </p>
            </div>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

const FEATURES = [
  {
    Icon: MessageSquare,
    title: 'Answers in seconds, 24/7',
    body: 'The AI replies to every website enquiry with the agency’s own listings, areas and policies — including at 2am.',
    proof: 'Average first reply: under 5 seconds',
  },
  {
    Icon: Search,
    title: 'Real matches, never invented',
    body: 'Search runs against the live listing book. If a home is reserved, the AI says so. It never quotes a price it cannot see.',
    proof: 'Tool calls logged for every search',
  },
  {
    Icon: CalendarCheck,
    title: 'Viewings that actually book',
    body: 'Availability is checked against the agent’s calendar and the agency’s duration and buffer settings before a slot is offered.',
    proof: 'Confirmation, reminder and reschedule flow',
  },
  {
    Icon: Users,
    title: 'One-click agent takeover',
    body: 'The full transcript, score and consent history land in the agent inbox. Takeover pauses the AI instantly.',
    proof: 'No repeated questions for the buyer',
  },
  {
    Icon: Clock,
    title: 'Follow-up with consent',
    body: 'A four-touch sequence that respects quiet hours, stops on reply and includes a one-click unsubscribe in every email.',
    proof: 'Quiet hours 21:00–08:00 Dubai',
  },
  {
    Icon: LineChart,
    title: 'Manager clarity',
    body: 'Funnel, sources, agent response times, show rate and AI cost in one view — built for Monday morning, not month-end.',
    proof: 'Agency-scoped, role-aware dashboards',
  },
];

const STEPS = [
  {
    title: 'Visitor asks',
    body: 'A buyer lands on the agency microsite or a listing and asks a real question.',
  },
  {
    title: 'AI qualifies',
    body: 'Intent, budget, area, timeline and financing are captured naturally.',
  },
  {
    title: 'Live match',
    body: 'The AI searches real availability and shows only homes that fit.',
  },
  {
    title: 'Viewing booked',
    body: 'A slot is offered against the agent calendar, then confirmed by email.',
  },
  {
    title: 'Agent closes',
    body: 'Handover, follow-up and reporting take over — with the AI paused.',
  },
];

const GUARDRAILS = [
  {
    Icon: Ban,
    title: 'Never negotiates',
    body: 'Offers, discounts and terms are routed to a human agent. The AI says so explicitly.',
  },
  {
    Icon: Eye,
    title: 'No invented facts',
    body: 'Prices, availability and service charges come from the listing or a knowledge document — or are flagged for a human.',
  },
  {
    Icon: Moon,
    title: 'Quiet hours',
    body: 'Follow-ups pause between 21:00 and 08:00 Dubai time and resume at the next allowed slot.',
  },
  {
    Icon: ShieldCheck,
    title: 'Consent and opt-out',
    body: 'Email consent is recorded with source and time. One click stops every sequence.',
  },
  {
    Icon: Building2,
    title: 'Agency isolation',
    body: 'Every query is scoped by agency. Palm Gate can never see Marina & Co. leads.',
  },
  {
    Icon: Inbox,
    title: 'Full audit trail',
    body: 'Every status change, assignment, AI tool call and opt-out is written to the audit log.',
  },
];
