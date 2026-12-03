# PropFlow AI

A working Dubai real-estate demo: a verified property marketplace on the front, and an AI-assisted lead engine for agencies behind it. The AI answers from real listings, qualifies buyers, books viewings, and hands over to a human the moment an agent takes control.

Built for the UAE market: AED pricing, Dubai communities, English and Urdu with RTL, and a listing-freshness policy that hides anything an agency has not confirmed recently.

---

## Stack

| Layer | Technology |
| --- | --- |
| Web | Next.js 16 (App Router), React 19, Tailwind CSS 4 |
| API | NestJS 11, TypeScript, Prisma 6 |
| Database | PostgreSQL (local Prisma Postgres or Neon) |
| Auth | httpOnly `pf_session` JWT cookie, roles `PLATFORM_ADMIN`, `AGENCY_OWNER`, `MANAGER`, `AGENT` |
| AI | Deterministic mock provider with real backend tools (search, detail, knowledge, booking, escalation) |
| Tests | Jest + ts-jest |

**Ports**

| Service | URL |
| --- | --- |
| Marketplace / dashboards | http://localhost:3001 |
| API | http://localhost:4000/api |
| API health | http://localhost:4000/api/health |
| Local Prisma Postgres | `127.0.0.1:51214` (API `51213`, shadow `51215`) |

The web app proxies `/api/:path*` to the API, so browser requests stay same-origin.

---

## Repository layout

```
propflow/
├─ apps/
│  ├─ api/                 NestJS API, Prisma schema, migrations, seed data
│  │  ├─ prisma/           schema, migrations, seed scripts
│  │  ├─ src/modules/      auth, public, properties, ai, leads, scheduling, follow-ups, admin…
│  │  └─ test/             policy unit tests
│  └─ web/                 Next.js marketplace + agency/platform dashboards
│     ├─ app/              public routes and /dashboard, /admin
│     ├─ components/       marketplace, dashboard and chat UI
│     └─ public/images/    local Dubai property, area and hero imagery
├─ packages/shared/        shared types, AED helpers, lead scoring, templates
├─ .env.example
└─ package.json            npm workspaces
```

---

## Quick start

### 1. Prerequisites

- Node.js 20.9+ (22 LTS recommended)
- npm 10+
- No external database needed for the demo; Prisma can run a local Postgres.

### 2. Install

```bash
npm install
```

### 3. Configure the API

```bash
cp .env.example apps/api/.env
```

The checked-in local defaults are already set up for Prisma's local Postgres. For production, replace the two database URLs with Neon pooled/direct strings (see [Production](#production-build-and-deploy)).

### 4. Start the local database

In a **persistent terminal**:

```bash
cd apps/api
npx prisma dev
```

Leave it running. It prints the connection URL and keeps the local server alive. On Windows, avoid starting it with a detached one-shot command; the server can exit when its parent shell closes.

### 5. Create the schema and seed demo data

From the repo root, in a second terminal:

```bash
npm run db:migrate
npm run db:seed
```

`db:migrate` is `prisma migrate dev`; on a brand-new local server it creates the `propflow` database. `db:seed` resets the demo dataset (see [Demo data](#demo-data)).

### 6. Run the apps

```bash
npm run dev
```

This starts the API on `4000` and the web app on `3001`.

Open **http://localhost:3001**.

### Useful scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API + web together |
| `npm run dev:api` | API only, watch mode |
| `npm run dev:web` | Web only, port 3001 |
| `npm run build` | Production build of shared, API and web |
| `npm test` | API policy unit tests |
| `npm run typecheck` | TypeScript checks for API and web |
| `npm run db:migrate` | Create/apply a development migration |
| `npm run db:deploy` | Apply committed migrations (production/Neon) |
| `npm run db:seed` | Reset and reseed demo data |
| `npm run db:reset` | Full Prisma reset |
| `npm run db:studio` | Prisma Studio |

---

## Demo accounts

Password for every seeded account: **`Demo1234!`**

| Role | Email | Use it to show |
| --- | --- | --- |
| Platform admin | `admin@propflow.ai` | Agency approval, users, tickets, audit log |
| Agency owner — Marina & Co. | `owner@marinaandco.ae` | 10 listings, leads, verification, team, billing, analytics |
| Sales manager — Marina & Co. | `manager@marinaandco.ae` | Inbox, takeover, viewings, follow-ups, agent performance |
| Agent — Marina & Co. | `sarah@marinaandco.ae` | Personal inbox, AI conversations, viewings |
| Agency owner — Palm Gate | `owner@palmgate.ae` | Second agency with 5 listings; proves data isolation |
| Agency owner — JVC Homes | `owner@jvchomes.ae` | Pending agency; approve it from the admin workspace |

Additional seeded users: `omar@marinaandco.ae`, `manager@palmgate.ae`, `fatima@palmgate.ae`, `hessa@palmgate.ae`. The public demo-account list is exposed at `GET /api/demo/accounts` (first five accounts only).

> These are demo credentials. Change them and disable the demo endpoint before any public deployment.

---

## What is in the demo

### Public marketplace

- **Homepage** — full-bleed Dubai hero, tabbed search (Properties / New projects / Agents / Ask AI), quick actions, popular areas, featured homes for sale and rent, new projects, verified agents, owner CTA, guides, footer.
- **Search** — buy/rent, community, property type, price range, bedrooms, bathrooms, size, furnished, verified-only and keyword filters. List/map toggle, sorting, save search with email alerts, and cards with verified badge plus Call / Email / Ask AI actions.
- **Property page** — gallery, AED price, facts, description, features, map, verification date, agent card, inquiry form, viewing booking, Ask AI, and similar listings.
- **Agents and agencies** — searchable agent directory, agent profiles, agency microsites and their listing pages.
- **New projects and guides** — off-plan projects with handover/payment details, and Dubai area/cost guides.
- **Owner intake** — `/list-your-property` records an `OwnerRequest` and routes it to an approved agency. It never publishes a listing directly.
- **Language** — English/Urdu switcher with `dir="rtl"`; the choice is stored in the `pf_lang` cookie.

### AI assistant

- Answers from the agency's live listings and approved knowledge base only.
- Quotes real prices, checks availability, asks qualification questions, scores the lead, books viewings, and escalates when it does not know.
- Never negotiates, never confirms a deal, never invents a price or availability.
- Excludes sold/rented listings and anything not confirmed within 45 days.
- An agent takeover switches the conversation from `AI` to `HUMAN`; releasing it switches back.

### Agency workspace

`/dashboard` includes overview, leads inbox and lead detail, properties (verification, featured toggle, CSV import), owner requests, viewings, follow-ups, knowledge base, analytics, team and settings. Every query is scoped to the signed-in user's agency.

### Platform admin

`/admin` includes platform overview, agency approval/suspension, agency detail, users, support tickets and audit log.

### Token pages

- `/viewing/[token]` — reschedule or cancel a viewing without logging in.
- `/unsubscribe/[token]` — one-click opt-out from follow-up email.

---

## Demo data

`npm run db:seed` resets and recreates:

- 3 agencies: **Marina & Co.** and **Palm Gate Properties** approved, **JVC Homes** pending
- 10 users
- 17 properties, 16 publicly live (15 available + 1 reserved)
- 23 leads, 14 conversations, 10 viewings, 3 owner requests, 1 saved search
- Featured inventory: 4 sale and 3 rent listings
- Local imagery under `apps/web/public/images/` (no remote image host needed at runtime)

Deliberate edge cases in the seed:

| Listing | Age since confirmation | What it demonstrates |
| --- | --- | --- |
| Marina Heights — 2BR, Dubai Marina | 1 day | Verified, featured, used in the Aisha chat |
| Bay Grove — 3BR townhouse, Dubai Islands | 1 day | Grounded AI price quote at AED 4,450,000 |
| Downtown Views — 2BR | 40 days | Visible but **Not recently confirmed** (amber) |
| Marina Gate — 1BR | 50 days | Hidden from search and never quoted by AI |
| JLT — furnished 1BR | 17 days, `RESERVED` | Reserved homes stay visible but are not treated as available |

Lead/conversation edge cases include an AI conversation (`demo-chat-aisha`), a human-handled lead, an opted-out lead with a stopped follow-up sequence, and a paused sequence.

---

## Listing verification policy

`lastConfirmedAt` is the source of truth. The policy lives in `apps/api/src/common/utils/verification.ts` and is used by public search, property detail, the AI tools and the dashboard.

| Days since last confirmation | Marketplace | Badge | AI / booking |
| --- | --- | --- | --- |
| 0–30 | Visible | **Verified** | Can quote and book; ranked above unconfirmed homes |
| 31–45 | Visible | **Not recently confirmed** | Not presented as verified; ranked lower |
| 46+ | Hidden from search and detail | — | Never offered or quoted; booking rejected |
| Never confirmed | Hidden | — | Never offered |

- Agents confirm “still available” from **Dashboard → Properties**; this resets the 30-day clock.
- After 30 days the dashboard shows **Confirm now · Nd**.
- After 45 days the listing disappears from the public marketplace automatically.
- `DRAFT`, `SOLD`, `RENTED` and `ARCHIVED` listings are never public.
- Featured placement is gated to `PROFESSIONAL`/`ENTERPRISE` plans and runs for a 30-day window.
- Verified and recently confirmed listings rank above stale ones.

The unit tests pin the 30/45-day boundaries so the marketplace, dashboard and AI cannot drift apart.

---

## AI safety rules

- **Grounded only.** The assistant may use the agency's own listings, approved knowledge entries and backend tools. Unknown questions get a clear “I don't have an approved answer for that yet” and an escalation.
- **No invented prices or availability.** It must call the listing tools; stale (>45 days), sold, rented and hidden homes are excluded.
- **No negotiation or deal confirmation.** It can discuss the asking price, but a human agent confirms any deal.
- **Takeover pauses AI.** While a lead is in `HUMAN` mode, public messages are stored for the agent and the AI does not reply. Releasing the lead restores `AI` mode.
- **Consent and opt-out.** Follow-ups respect consent flags, quiet hours (agency timezone) and unsubscribe tokens. Opted-out leads have sequences stopped.
- **Deterministic demo.** `AI_PROVIDER=mock` produces repeatable answers for demos and tests; there is no external model dependency.

---

## Suggested 12-minute demo script

1. **Homepage** — open `http://localhost:3001`. Show the hero search tabs, popular areas, featured sale/rent, new projects and agents. Switch to **اردو** and point out RTL, then switch back.
2. **Search** — open `/properties` (16 live homes). Try `?purpose=SALE&community=Dubai%20Marina` (3 sale homes) and `?purpose=RENT&community=Dubai%20Marina` (1 rental). Toggle the map, change sort, and save a search with an email alert.
3. **Verified detail** — open **Marina Heights — 2BR with full sea view** (AED 2,450,000). Show the gallery, facts, map, agent card, inquiry and booking panel.
4. **Grounded AI** — click **Ask AI** (or open the property with `?ask=1`) and ask: “What is the price of this home?” It quotes AED 2,450,000 and offers a viewing.
5. **AI refusal** — ask: “What are the service charges for Marina Heights?” It refuses to guess and escalates instead of inventing a number.
6. **Hidden listing** — search for **Marina Gate**. There are 0 results, and asking the AI about it does not produce a price or availability confirmation.
7. **Verification** — log in as `owner@marinaandco.ae` → **Properties**. **Downtown Views** shows **Confirm now · 40d**. Confirm it, then refresh the marketplace and show the verified badge. **Marina Gate** is absent from the public site.
8. **Owner intake** — submit `/list-your-property`. Then open **Owner requests** in the agency dashboard: the request is `ROUTED` to an agency, and no listing was published.
9. **Agency isolation** — while signed in as Marina & Co., note 10 properties and its leads. Sign out, sign in as `owner@palmgate.ae`, and show only Palm Gate's 5 properties and its own leads.
10. **Takeover** — as Marina & Co., open the **Aisha Al Nuaimi** lead → **Take over**. Send a message, then open the public chat: only the human message appears and the AI stays quiet. **Release** the lead and the conversation returns to `AI`.
11. **Follow-ups and compliance** — open **Follow-ups**. Show the active sequences, the paused sequence, and the opted-out lead whose sequence is stopped. Point out quiet hours in **Settings**.
12. **Platform admin** — sign in as `admin@propflow.ai`, approve **JVC Homes**, and open the audit log. Optionally import the sample CSV from **Properties → Import CSV** as an agent.

After the demo, run `npm run db:seed` to restore pristine data (the takeover and test messages mutate it).

---

## Internationalisation

- English and Urdu dictionaries live in `apps/web/lib/i18n.ts`.
- The language is read from the `pf_lang` cookie in the root layout, which sets `<html lang>` and `dir`.
- Switching languages performs a full reload so the server layout re-reads the cookie and RTL applies immediately.

---

## Tests and quality checks

```bash
npm test          # 16 policy tests (verification windows, quiet hours, scoring, AED, templates)
npm run typecheck # API + web TypeScript
npm run build     # shared + API + web production builds
```

The policy tests cover:

- 0/30/31/45/46-day verification boundaries
- visibility cutoff at 45 days
- overnight and same-day quiet-hour windows
- lead scoring cap and cold-lead floor
- fils/AED round-tripping and compact formatting
- follow-up template token replacement

---

## Production build and deploy

1. Create a Neon Postgres project and copy both connection strings.
2. In `apps/api/.env` (or your host's environment):
   - `DATABASE_URL` = pooled Neon URL, with `pgbouncer=true`
   - `DIRECT_URL` = direct Neon URL (migrations)
   - `WEB_URL` = the public web origin
   - long random `JWT_SECRET` and `COOKIE_SECRET`
   - `AI_PROVIDER=mock` (or wire a real provider later)
   - optional `RESEND_API_KEY` and `EMAIL_FROM`
3. Apply migrations and seed if you want the demo dataset:

```bash
npm run db:deploy
npm run db:seed   # optional; wipes existing data
```

4. Build and start:

```bash
npm run build
npm run start -w @propflow/api
npm run start -w @propflow/web
```

The API listens on `API_PORT` (default 4000) under `/api`. The web app expects `/api` to be proxied to it; `next.config.ts` uses `API_URL` (default `http://localhost:4000`). If web and API are on different origins, set `WEB_URL` so CORS allows the web origin, and keep cookies same-site.

Before going public: rotate the demo password, remove or protect `/api/demo/accounts`, use real secrets, and replace the mock AI provider if you need live model output.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| API returns `P1001` | Local Postgres is not running. Start `npx prisma dev` in `apps/api` and keep the terminal open. |
| `42P05` prepared-statement error | Keep `pgbouncer=true` on the pooled `DATABASE_URL` and restart the API. |
| `prisma dev` exits when the shell closes | Run it in a persistent terminal/background shell, not a detached one-shot command. |
| `database "propflow" does not exist` | Run `npm run db:migrate` (Prisma creates the dev database), or create it manually and run `npm run db:deploy`. |
| Web loads but data is empty | Check `http://localhost:4000/api/health`, then the web proxy at `/api/public/marketplace`. |
| Port 3000 is taken | The web app is configured for `3001`; use that URL. |
| Language switch does not flip RTL | A full reload is required after the cookie changes; the switcher does this automatically. |
| Broken property images | Confirm `apps/web/public/images/` is present; all demo imagery is local. |
| Migration file has a BOM | Save SQL as UTF-8 **without** BOM; Prisma can reject a BOM-prefixed migration. |
| Need a clean demo | `npm run db:seed` resets agencies, users, listings, leads, conversations, viewings and follow-ups. |

---

## Intentional demo limits

- The AI provider is deterministic and local; it is designed to prove tool use and guardrails, not general conversation.
- Payments, billing and real email delivery are simulated (email is captured in the outbox when `RESEND_API_KEY` is empty).
- The map is a stylised Dubai map with real listing coordinates, not a third-party map SDK.
- Prices are stored as integer fils (`AED × 100`) and serialised as strings to avoid floating-point and BigInt JSON issues.
- There is deliberately no “TruEstimate”-style valuation feature.
- Imagery is bundled locally for offline demos; replace it with licensed agency photography for production.
#   P r o p f l o w - a i  
 