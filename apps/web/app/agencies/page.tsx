import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { PublicHeader } from '@/components/public-header';
import { PublicFooter } from '@/components/public-footer';
import { serverApiSafe } from '@/lib/api';
import type { PublicAgency } from '@/lib/types';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dubai agency directory',
  description:
    'Browse approved Dubai real estate agencies on PropFlow AI. Chat with an AI assistant, see live listings and book a viewing.',
};

export default async function AgenciesPage() {
  const agencies = (await serverApiSafe<PublicAgency[]>('/public/agencies')) ?? [];

  return (
    <div className="min-h-screen bg-cream">
      <PublicHeader />

      <section className="relative overflow-hidden bg-ink text-white">
        <div className="absolute inset-0 bg-grain opacity-30" />
        <div className="absolute -right-32 -top-20 h-[420px] w-[420px] rounded-full bg-brand/20 blur-3xl" />
        <div className="container-pf relative py-16 lg:py-20">
          <span className="badge bg-white/10 text-emerald-200">
            <Sparkles size={11} /> Approved Dubai agencies
          </span>
          <h1 className="mt-5 max-w-3xl text-4xl font-bold leading-[1.05] tracking-[-0.04em] sm:text-5xl">
            Find your Dubai home with an AI that
            <span className="display italic text-emerald-300"> actually knows the listings.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[0.98rem] leading-7 text-white/60">
            Every agency below runs PropFlow AI on its website. Ask a real question, get a real
            answer from the live listing book, and book a viewing against an agent&apos;s calendar.
          </p>
          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[0.78rem] text-white/60">
            <span className="flex items-center gap-2">
              <ShieldCheck size={14} className="text-emerald-300" /> Verified, approved agencies
            </span>
            <span className="flex items-center gap-2">
              <MessageSquare size={14} className="text-emerald-300" /> AI replies in seconds
            </span>
            <span className="flex items-center gap-2">
              <CalendarCheck size={14} className="text-emerald-300" /> Real viewing availability
            </span>
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-20">
        <div className="container-pf">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Agency directory</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-ink">
                {agencies.length} agencies on the marketplace
              </h2>
            </div>
            <p className="max-w-md text-[0.82rem] leading-6 text-ink-muted">
              Each microsite is powered by the agency&apos;s own listings, team and AI knowledge
              base. Agencies never see each other&apos;s leads.
            </p>
          </div>

          {agencies.length === 0 ? (
            <div className="mt-8 rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
              <Building2 size={28} className="mx-auto text-ink-muted" />
              <p className="mt-3 text-sm font-semibold text-ink">No approved agencies yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                No agencies are listed yet. Approved agencies will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {agencies.map((agency) => (
                <Link
                  key={agency.slug}
                  href={`/agencies/${agency.slug}`}
                  className="card card-lift group overflow-hidden"
                >
                  <div
                    className="relative h-36 overflow-hidden"
                    style={{
                      background: `linear-gradient(120deg, ${agency.brandColor} 0%, #0B1B26 105%)`,
                    }}
                  >
                    <div className="absolute inset-0 bg-grain opacity-30" />
                    <div className="absolute right-5 top-5 flex gap-1.5">
                      <span className="badge bg-white/15 text-white backdrop-blur">
                        {agency.propertyCount ?? 0} listings
                      </span>
                      <span className="badge bg-white/15 text-white backdrop-blur">
                        {agency.teamSize ?? 0} agents
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-5 flex items-center gap-3">
                      <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/95 text-base font-extrabold text-ink shadow">
                        {agency.name
                          .split(' ')
                          .map((part) => part[0])
                          .join('')
                          .slice(0, 2)}
                      </span>
                      <div className="text-white">
                        <p className="text-lg font-bold leading-tight">{agency.name}</p>
                        <p className="flex items-center gap-1 text-[0.7rem] text-white/70">
                          <MapPin size={11} /> {agency.city ?? 'Dubai'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5">
                    <p className="line-clamp-2 min-h-[2.6rem] text-[0.85rem] leading-6 text-ink-muted">
                      {agency.description ??
                        'A Dubai real estate agency using PropFlow AI to answer every enquiry.'}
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
                    <div className="mt-5 flex items-center justify-between border-t border-line/70 pt-4">
                      <span className="flex items-center gap-1.5 text-[0.75rem] font-semibold text-brand-dark">
                        <MessageSquare size={13} /> Chat with the AI
                      </span>
                      <span className="flex items-center gap-1.5 text-[0.75rem] font-bold text-ink">
                        Visit microsite
                        <ArrowRight
                          size={14}
                          className="transition-transform group-hover:translate-x-0.5"
                        />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-line/70 bg-sand/50 py-14">
        <div className="container-pf grid gap-6 sm:grid-cols-3">
          {[
            {
              Icon: Users,
              title: 'A real team behind the AI',
              body: 'Every conversation can be taken over by a named agent. The AI pauses the moment a human steps in.',
            },
            {
              Icon: CalendarCheck,
              title: 'Viewings, not vague callbacks',
              body: 'Slots are checked against the agent’s working hours, the viewing duration and buffer settings.',
            },
            {
              Icon: ShieldCheck,
              title: 'Consent built in',
              body: 'Email consent is recorded with its source. Every follow-up includes a one-click unsubscribe.',
            },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-brand-dark shadow-sm">
                <item.Icon size={18} />
              </span>
              <div>
                <p className="text-[0.88rem] font-bold text-ink">{item.title}</p>
                <p className="mt-1 text-[0.78rem] leading-5 text-ink-muted">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
