# PropFlow AI

A working Dubai real-estate demo: a Bayut-style marketplace on the front, an AI lead desk for agencies underneath, and a platform admin console on top.

The AI is **deterministic and grounded**. It can search real listings, check availability, book viewings and score leads, but it never invents prices, never negotiates, never confirms a deal and never mentions a hidden or stale home. Fictional seeded data — not a production brokerage.

---

## What is included

**Public marketplace**

- Homepage search with Buy / Rent / New projects tabs, popular Dubai areas, featured sale and rental homes, new projects and verified agents
- Search by location, type, price, beds, baths, size, furnished, verified-only and keyword, with list/map views, sorting and pagination
- Save a search and receive a digest when a new verified listing matches; one-click manage/unsubscribe page
- Property pages with gallery, facts, features, map, dated verification, agent card, inquiry form, viewing booking and similar listings
- Agency directory, agency microsites, agent directory and agent profiles
- Owner listing form that routes to a verified agency — **nothing is published automatically**
- English and Urdu with RTL support
- AI chat bubble grounded in the agency's own live listings

**Agency workspace**

- Dashboard with lead inbox, AI transcripts, lead scoring, takeover/release and agent assignment
- Viewings calendar, reschedule/cancel, reminders and public manage links
- Properties with verification status, 30-day confirmation, featured placement, create/edit and CSV import
- Owner requests routed to the agency
- Consent-aware follow-up sequences with quiet hours and opt-out
- Knowledge base, analytics, team roles and invitations
- Agency settings and audit trail

**Platform admin**

- Approve, suspend, reject and re-activate agencies
- View every agency and user across the platform
- Support tickets and platform-wide audit log

---

## Stack

| Layer | Choice |
| --- | --- |
| API | NestJS 11, TypeScript, Prisma 6, PostgreSQL |
| Web | Next.js 16 App Router, React 19, Tailwind CSS 4 |
| Shared | `@propflow/shared` — enums, labels, money formatting |
| Auth | httpOnly `pf_session` JWT cookie, role-based guards |
| AI | Deterministic mock provider with real tool calls (listings, availability, viewings, CRM) |
| Email | Mock outbox by default; optional Resend provider |
| Tests | Jest + ts-jest policy tests |

Money is stored as **BigInt fils** (AED × 100) and serialised as strings. No floating-point rent math.

---

## Repository layout

```text
propflow/
├─ apps/
│  ├─ api/                  NestJS API, Prisma schema, migrations, seed
│  └─ web/                  Next.js marketplace, dashboard and admin
├─ packages/
│  └─ shared/               Shared constants, types and formatters
├─ .env.example
└─ package.json             npm workspaces and root scripts
```

---

## Quick start (local)

**Prerequisites:** Node.js 20.9+ and PostgreSQL 15+ (or a Neon database).

### 1. Install

```bash
npm install
```

### 2. Configure the API

Copy the root `.env.example` to `apps/api/.env` and set the database URLs and secrets:

```bash
cp .env.example apps/api/.env
```

For a local Prisma Postgres instance:

```bash
cd apps/api
npx prisma dev
```

Keep that process running. It prints the local connection details; the checked-in local values use `127.0.0.1:51214` for the app and the shadow database on the adjacent port. Any normal Postgres instance works too — only `DATABASE_URL` and `DIRECT_URL` change.

### 3. Create the schema and seed demo data

```bash
npm run db:deploy
npm run db:seed
```

`db:seed` resets the database first, so it is safe to run whenever you want the demo back to its original state.

### 4. Run

```bash
npm run dev
```

| Service | URL |
| --- | --- |
| Marketplace / dashboard | http://localhost:3001 |
| API | http://localhost:4000/api |
| API health | http://localhost:4000/api/health |

The web app proxies `/api/*` to the API, so the browser only talks to port 3001.

---

## Demo accounts

Password for every seeded account: **`Demo1234!`**

| Email | Role | Agency | Purpose |
| --- | --- | --- | --- |
| `admin@propflow.ai` | Platform admin | PropFlow | Approve agencies, tickets, audit |
| `owner@marinaandco.ae` | Agency owner | Marina & Co. | Full agency, team and billing view |
| `manager@marinaandco.ae` | Manager | Marina & Co. | Pipeline, settings, analytics |
| `sarah@marinaandco.ae` | Agent | Marina & Co. | Own leads and viewings only |
| `owner@palmgate.ae` | Agency owner | Palm Gate | Proves agency isolation |
| `owner@jvchomes.ae` | Agency owner | JVC Homes | Pending agency — private dashboard only |

JVC Homes is intentionally **pending**. It can sign in and prepare its workspace, but none of its listings appear in public search until an admin approves the agency.

---

## Seeded demo state

- 3 agencies, 10 users, 17 properties
- **14 listings publicly live** while JVC Homes is pending: Marina & Co. 9, Palm Gate 5
- Approving JVC Homes in the admin console publishes its 2 listings, taking the marketplace to **16 live**
- 23 leads, 14 AI conversations, 10 viewings, 3 owner requests and 1 saved search
- Marina Gate is 50 days unconfirmed and hidden by policy
- Downtown Views is 40 days unconfirmed and visible with a “not recently confirmed” label
- The JLT furnished 1-bed is `RESERVED` and still visible, but the AI will not present it as available
- All seeded imagery is local under `apps/web/public/images/`

---

## Demo script (about 10 minutes)

1. **Marketplace** — search “Dubai Marina”, filter to 2 beds, switch list/map, sort by price. Save the search with your email and open the manage link from the success dialog.
2. **AI buyer chat** — open a property and ask “Is this still available?” and “What is the lowest price you can do?”. The AI cites the listing and dated confirmation, refuses to negotiate, and offers real viewing slots.
3. **Takeover** — sign in as Sarah, open the lead created by the chat, click **Take over**. The AI pauses and the agent replies. Release it to hand control back.
4. **Owner request** — open `/list-your-property`, choose a preferred agency, submit. The request is routed to the dashboard; no public listing is created.
5. **Dashboard properties** — confirm a listing, inspect the verification column, toggle a featured placement as an eligible plan, and import a small CSV.
6. **Invitations** — sign in as the Marina owner, go to **Team → Invite member**, copy the invite link and open it in a private window. Create the member account; the new agent lands in the Marina workspace only.
7. **Admin approval** — sign in as the admin, open **Agencies → JVC Homes → Approve**, then return to the marketplace. Its two JVC listings now appear and the live count becomes 16.
8. **Saved-search alerts** — new matches are emailed by a five-minute cron. For an instant demo, sign in as the admin and call `POST /api/demo/run-search-alerts`; the message is captured in the mock outbox and can be managed from `/saved-searches/[token]`.

---

## Rules the code enforces

### Listing freshness

One policy lives in `apps/api/src/common/utils/verification.ts` and is shared by the public site, the dashboard and every AI tool:

| Days since confirmed | State | Public visibility |
| --- | --- | --- |
| 0–30 | `VERIFIED` | Visible with verified badge |
| 31–45 | `NOT_RECENTLY_CONFIRMED` | Visible with warning label |
| 46+ | `HIDDEN` | Never visible, never offered by AI |

Public search also requires the listing's agency to be `APPROVED`. A pending or suspended agency cannot leak listings into search, marketplace stats, popular areas, agent pages or chat.

### AI guardrails

- Answers only from the agency's live, approved, recently confirmed listings
- Never invents a price, size, view, handover date or availability
- Never negotiates, discounts or confirms a deal
- Never claims a hidden, sold or rented home is available
- Never overrides opt-out or quiet hours
- Pauses instantly when an agent takes over a conversation
- Can create a real lead, book a real viewing and escalate a support ticket through tools

### Agency isolation

Every dashboard query is scoped by `agencyId` from the session. Agents only see their own assigned leads; managers and owners see the agency. Platform admins are a separate role and are never given agency lead access.

### Consent and follow-up

Follow-ups only run when a lead has consent, has not opted out and the agency is outside quiet hours. Every message includes an unsubscribe link that suppresses future sends.

### Paid placement

Featured placement is only available to `PROFESSIONAL` and `ENTERPRISE` agencies, with a 30-day maximum window. The API rejects attempts to feature a listing without an eligible plan.

---

## Saved-search alerts

- `SavedSearch` stores the email, optional name, purpose, filters and an alert token.
- A Nest cron runs every five minutes, finds listings published since the search's `lastAlertAt` (or creation time), applies the same public visibility rules and sends one digest per search.
- Every email links to `/saved-searches/[token]`, where alerts can be turned off or back on.
- The admin demo endpoint `POST /api/demo/run-search-alerts` runs the same job immediately.
- With `RESEND_API_KEY` empty, emails stay in the mock outbox and are visible in **Settings → Email log**. With a key, Resend is used.

---

## Invitations and registration

- Agencies can self-register at `/register`. The agency starts `PENDING`, gets a 14-day trial workspace, and stays invisible publicly until approval.
- Owners and managers invite teammates from **Dashboard → Team**. The API creates a one-time invitation, emails a link and returns the URL.
- The pending-invitation row has a copy button. The link opens `/invite/[token]`, where the invitee creates their password and joins the correct agency and role.
- Used and expired invitations are rejected; existing accounts cannot be overwritten by an invite.

---

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Run API and web together |
| `npm run dev:api` | API only (`:4000`) |
| `npm run dev:web` | Web only (`:3001`) |
| `npm run build` | Build shared, API and web |
| `npm run typecheck` | Typecheck API and web |
| `npm test` | Jest policy tests |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:migrate` | Create a new migration in development |
| `npm run db:seed` | Reset and reseed demo data |
| `npm run db:reset` | Drop, migrate and reseed |
| `npm run db:studio` | Open Prisma Studio |

---

## Neon setup

When you are ready to move off the local database:

1. Create a Neon project and database.
2. Copy the **pooled** connection string (host contains `-pooler`) into `DATABASE_URL`, and the **direct** string into `DIRECT_URL`:

   ```env
   DATABASE_URL="postgresql://user:password@ep-xxx-pooler.region.aws.neon.tech/propflow?sslmode=require&pgbouncer=true"
   DIRECT_URL="postgresql://user:password@ep-xxx.region.aws.neon.tech/propflow?sslmode=require"
   ```

3. Apply the schema and optionally seed:

   ```bash
   npm run db:deploy
   npm run db:seed        # demo data only
   ```

4. Set the deployment URLs:

   ```env
   # API service
   WEB_URL=https://your-web-domain
   API_PORT=4000

   # Web service
   API_URL=https://your-api-domain
   NEXT_PUBLIC_WEB_URL=https://your-web-domain
   ```

5. Build and start:

   ```bash
   npm run build
   npm run start -w @propflow/api
   npm run start -w @propflow/web
   ```

6. Production cookies are `secure` when `NODE_ENV=production`. The API CORS origin and every emailed link use `WEB_URL`, so set it before sending invites or alerts.

The browser calls the web origin's `/api/*` proxy. `API_URL` is server-side only; do not expose database credentials or `JWT_SECRET` to the web bundle.

---

## Environment variables

| Variable | Used by | Notes |
| --- | --- | --- |
| `DATABASE_URL` | API | Pooled Postgres/Neon URL, `pgbouncer=true` for Neon |
| `DIRECT_URL` | Prisma CLI | Direct URL for migrations |
| `API_PORT` | API | Default `4000` |
| `WEB_URL` | API | Web origin for CORS, invite links, alerts and emails |
| `JWT_SECRET` | API | Long random string; rotate before production |
| `JWT_EXPIRES_IN` | API | Default `7d` |
| `AI_PROVIDER` | API | `mock` by default |
| `AI_MODEL` | API | `mock-propflow-v1` by default |
| `RESEND_API_KEY` | API | Empty = mock outbox |
| `EMAIL_FROM` | API | Sender name/address for Resend |
| `API_URL` | Web | Server-side API origin; local default `http://localhost:4000` |
| `NEXT_PUBLIC_WEB_URL` | Web | Canonical public site URL; local default `http://localhost:3001` |

**Local development needs no web env file.** Both web variables have built-in localhost defaults, and browser requests use the relative `/api` proxy. Set them only on the deployed web service — never in `apps/api/.env`.

`.env` and `.env.*` are ignored by Git; only `.env.example` is committed.

---

## Tests and verification

```bash
npm test             # 16 Jest tests pass
npm run typecheck    # API + web
npm run build        # shared + API + web
```

The Jest suite covers the 30/45-day verification policy, freshness labels, featured-plan gating and AI guardrail helpers. API checks used during development also verify that pending agencies return zero marketplace listings, agency counts exclude hidden listings, invitations accept once, and saved-search alerts only deliver newly published matches.

---

## Troubleshooting

**The marketplace says 0 listings.** Run `npm run db:seed`. If you have an existing database, make sure the latest migrations are applied with `npm run db:deploy`.

**JVC Homes has no public listings.** That is correct while it is `PENDING`. Approve it in **Admin → Agencies**.

**The dashboard redirects to `/login`.** The session cookie is httpOnly and origin-scoped. Use `http://localhost:3001`, not `127.0.0.1:3001`, and keep `WEB_URL` aligned with the web origin.

**No email arrived.** With no `RESEND_API_KEY`, email is intentionally captured in the mock outbox under **Settings → Email log**. Invite links can also be copied directly from **Team**.

**Saved-search alerts are not arriving.** Alerts only cover listings published after the search was saved. Run `POST /api/demo/run-search-alerts` as the platform admin to process the queue immediately.

**Port already in use.** The API expects `4000` and the web app `3001`. Stop the conflicting process or change `API_PORT` and the web proxy together.

**Invitation link says expired or used.** Invitations are single-use and expire after seven days. Send a new one from **Team**.

---

## Demo disclaimer

All agencies, agents, properties, prices, conversations and performance numbers are fictional and seeded for demonstration. The mock AI is deterministic for repeatable demos. Do not treat any listing or price as real market advice.
