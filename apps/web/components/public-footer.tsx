'use client';

import Link from 'next/link';
import { Logo } from './logo';
import { useI18n } from './language';

export function PublicFooter() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-line bg-ink text-white">
      <div className="container-pf py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo light />
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/55">{t['footer.tagline']}</p>
            <p className="mt-5 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-white/35">
              {t['footer.market']}
            </p>
          </div>
          <FooterColumn
            title={t['footer.explore']}
            links={[
              { href: '/properties?purpose=SALE', label: t['nav.buy'] },
              { href: '/properties?purpose=RENT', label: t['nav.rent'] },
              { href: '/new-projects', label: t['nav.projects'] },
              { href: '/agents', label: t['nav.agents'] },
              { href: '/agencies', label: t['footer.agencies'] },
            ]}
          />
          <FooterColumn
            title={t['footer.company']}
            links={[
              { href: '/for-agencies', label: t['footer.forAgencies'] },
              { href: '/guides', label: t['footer.guides'] },
              { href: '/list-your-property', label: t['nav.list'] },
              { href: '/for-agencies#trust', label: t['footer.trust'] },
              { href: 'mailto:hello@propflow.ai', label: t['footer.contact'] },
            ]}
          />
          <FooterColumn
            title={t['footer.legal']}
            links={[
              { href: '/for-agencies#trust', label: t['footer.privacy'] },
              { href: '/for-agencies#trust', label: t['footer.terms'] },
              { href: '/for-agencies#trust', label: t['footer.cookies'] },
            ]}
          />
        </div>
        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-[0.7rem] text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} PropFlow AI. {t['footer.rights']}
          </p>
          <p>Dubai, United Arab Emirates · AED</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: Array<{ href: string; label: string }>;
}) {
  return (
    <div>
      <p className="text-[0.68rem] font-bold uppercase tracking-[0.16em] text-white/40">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((link) => (
          <li key={`${link.href}-${link.label}`}>
            <Link
              href={link.href}
              className="text-[0.8rem] text-white/70 transition-colors hover:text-white"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
