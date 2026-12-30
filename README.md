# PropFlow AI

A working Dubai real-estate platform: a Bayut-style marketplace on the front, an AI lead desk for agencies underneath, and a platform admin console on top.

The AI is **deterministic and grounded**. It can search real listings, check availability, book viewings and score leads, but it never invents prices, never negotiates, never confirms a deal and never mentions a hidden or stale home. The seeded marketplace data is fictional — not a production brokerage.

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

**Buyer portal**

- Self-service buyer accounts at `/register/buyer` — no agency workspace and no invitation needed
- Saved homes, enquiries with full AI transcripts, viewings and saved searches in one private portal
- Shared sign-in that redirects buyers to `/buyer`, agency users to `/dashboard` and platform admins to `/admin`
- Account page for name, phone and password changes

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
| Tests | Jest + ts-jest policy and architecture unit tests |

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

The template uses Neon placeholders by default. For a local Prisma Postgres instance, run:

```bash
cd apps/api
npx prisma dev
```

Keep that process running, then uncomment the local `DATABASE_URL` and `DIRECT_URL` lines in `apps/api/.env`. The example uses `127.0.0.1:51214` for the app and the shadow database on the adjacent port. Any normal Postgres instance works too — only `DATABASE_URL` and `DIRECT_URL` change.

### 3. Create the schema and platform admin

```bash
npm run db:deploy
```

Set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and optionally `ADMIN_NAME` in `apps/api/.env`. On startup the API creates the platform admin when that email does not exist, and promotes the account if it does. The password is only used when the account is created.

To load the fictional marketplace and demo users into a **local** database only:

```bash
npm run db:seed:demo
```

`db:seed:demo` resets the target database and prints a randomly generated demo password. `npm run db:seed` is safe by default and does nothing. Never run the demo seed against production or Neon.

### 4. Run

```bash
npm run dev
```

Run this from the repository root. `npm run dev` starts both services with prefixed `[api]` and `[web]` logs. In VS Code, open a terminal in the repository root and run the same command; use `npm run dev:api` and `npm run dev:web` in separate terminals only when you need to run or debug one service at a time.

| Service | URL |
| --- | --- |
| Marketplace / dashboard | http://localhost:3001 |
| API | http://localhost:4000/api |
| API health | http://localhost:4000/api/health |
| API liveness | http://localhost:4000/api/health/live |
| API readiness | http://localhost:4000/api/health/ready |

The web app proxies `/api/*` to the API, so the browser only talks to port 3001.

---

## Accounts and access

PropFlow does not ship shared demo logins. All accounts are real:

| Account | How it is created | Access |
| --- | --- | --- |
| Platform admin | `ADMIN_EMAIL` + `ADMIN_PASSWORD` on API startup | Agency approvals, users, tickets, platform audit |
| Agency owner | Public `/register` | New `PENDING` agency with a 14-day trial and the full agency workspace |
| Manager / agent | Invitation from an owner or manager | Agency workspace, scoped by role |
| Buyer | Public `/register/buyer` | Buyer portal only: saved homes, own enquiries, viewings, saved searches and account |

- Buyers are `CLIENT` users with `isBuyer = true` and **no agency membership**. They cannot see agency leads, properties, analytics or any other workspace data.
- `/api/buyer/*` requires a buyer session. Agency and admin sessions receive `403`; unauthenticated requests receive `401`.
- Visiting `/buyer` as an agency user redirects to `/dashboard`; visiting `/dashboard` as a buyer redirects to `/buyer`.
- The bootstrapped platform admin can change its password from **Admin console → Account**. Agency users can change theirs from **Dashboard → Settings → Account**. Buyers change theirs from **Buyer portal → Account**.
- Registration creates a `PENDING` agency. Its listings stay private until a platform admin approves it.
- Invitations are single-use and expire after seven days.
- The seeded marketplace agencies are unmanaged: they keep their listings, but no demo user can sign in to them.

JVC Homes is intentionally **pending**. It keeps its listings, but none appear in public search until an admin approves the agency.

---

## Seeded marketplace state

- 3 agencies, 17 properties and 25 leads
- **14 listings publicly live** while JVC Homes is pending: Marina & Co. 9, Palm Gate 5
- Approving JVC Homes in the admin console publishes its 2 listings, taking the marketplace to **16 live**
- 16 AI conversations, 3 owner requests and 1 saved search
- Marina Gate is 50 days unconfirmed and hidden by policy
- Downtown Views is 40 days unconfirmed and visible with a “not recently confirmed” label
- The JLT furnished 1-bed is `RESERVED` and still visible, but the AI will not present it as available
- All seeded imagery is local under `apps/web/public/images/`

The agencies are unmanaged after demo-user removal, so their team sizes and public agent directory are empty until real accounts are linked. The listings, leads and conversations remain intact.

---

## Product walkthrough

1. **Marketplace** — search “Dubai Marina”, filter to 2 beds, switch list/map, sort by price. Save the search with your email and open the manage link from the success dialog.
2. **AI buyer chat** — open a property and ask “Is this still available?” and “What is the lowest price you can do?”. The AI cites the listing and dated confirmation, refuses to negotiate, and offers real viewing slots.
3. **Create an agency** — open `/register` and create an owner account. The agency starts `PENDING` with a 14-day trial, and its listings stay private until approval.
4. **Invite your team** — as the owner, go to **Team → Invite member**, copy the invite link and open it in a private window. Create the member account; the new agent lands in the same agency workspace only.
5. **Owner request** — open `/list-your-property`, choose a preferred agency, submit. The request is routed to the dashboard; no public listing is created.
6. **Dashboard properties** — confirm a listing, inspect the verification column, toggle a featured placement as an eligible plan, and import a small CSV.
7. **Admin approval** — sign in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` account, open **Agencies → JVC Homes → Approve**, then return to the marketplace. Its two JVC listings now appear and the live count becomes 16.
8. **Saved-search alerts** — new matches are emailed by a five-minute cron. For an instant run, sign in as the platform admin and call `POST /api/demo/run-search-alerts`; the message is captured in the mock outbox and can be managed from `/saved-searches/[token]`.

### Buyer walkthrough

1. **Create a buyer account** — open `/register/buyer`, enter your name, email, phone and password, accept the terms and submit. You land in `/buyer`; no agency workspace is created.
2. **Save homes** — browse the marketplace and tap the heart on any listing. Guests are sent to sign in and returned to the same page; agency accounts do not see the heart at all.
3. **Start an enquiry** — open a home, ask the AI a question or send the inquiry form. The conversation appears under **Buyer portal → Enquiries** with the full transcript.
4. **Save a search** — run a marketplace search while signed in and choose **Save this search**. The search is linked to your account and listed under **Saved searches**, where you can pause alerts or delete it.
5. **Track viewings** — book a viewing through a chat or the property page. It appears under **Viewings**; open it to reschedule or cancel with the agency's manage link.
6. **Manage your account** — update your name and phone or change your password from **Buyer portal → Account**. The email is fixed because it is your sign-in and alert address.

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

### Buyer isolation

- Buyer routes and `/api/buyer/*` require role `CLIENT` with `isBuyer = true`. Buyers have no `AgencyMember` row and no agency-scoped access.
- Every buyer query filters by the signed-in user: favourites by `userId`, enquiries by `Lead.buyerId`, viewings through the linked lead, and saved searches by `SavedSearch.buyerId`.
- Requesting another buyer's enquiry returns `404`, not a redacted record.
- Public marketplace endpoints stay open to guests. When a valid buyer session is present, a new chat, enquiry or saved search is linked to that buyer; guests are unaffected.
- Linking applies only to activity created while signed in. Existing leads are not backfilled by matching email addresses.
- Agencies see a buyer's name, email and phone only when that buyer sends that agency an enquiry or starts a chat. Saving a home is private to the buyer.

### Consent and follow-up

Follow-ups only run when a lead has consent, has not opted out and the agency is outside quiet hours. Every message includes an unsubscribe link that suppresses future sends.

### Paid placement

Featured placement is only available to `PROFESSIONAL` and `ENTERPRISE` agencies, with a 30-day maximum window. The API rejects attempts to feature a listing without an eligible plan.

---

## Architecture and operations

### Startup configuration and secrets

- `ConfigModule` validates the environment at boot with `validateEnv` (`apps/api/src/common/config/env.ts`). A missing `DATABASE_URL`, malformed URL/port/origin or invalid boolean stops the API immediately instead of failing later on a request.
- With `NODE_ENV=production`, `JWT_SECRET` is required, must be at least 32 characters and must not be the example placeholder. `ENABLE_SWAGGER` defaults to `false` in production.
- `WEB_URL` is normalized (trailing slash removed) and its origin is always allowed by CORS. Add extra browser origins with the comma-separated `CORS_ORIGINS` variable.
- `TRUST_PROXY` sets how many reverse-proxy hops are trusted when resolving the client IP for rate limiting. The default `1` matches the web app's `/api/*` proxy. Set `TRUST_PROXY=false` if the API is exposed directly to clients without a trusted proxy.

### Request IDs, logging and errors

- Every request receives an `X-Request-Id` header. A valid incoming value (8–64 safe characters) is reused; otherwise a UUID is generated. Responses echo the ID.
- Each completed request emits one structured JSON access log (`event: "http_request"`) with request ID, method, route pattern, status, duration and optional user ID. Route patterns are logged instead of raw paths, so tokens in public manage/unsubscribe URLs never reach the logs. Health-probe logs are at debug level.
- The global exception filter returns a consistent JSON shape: `{ statusCode, message, code?, requestId? }`. Known Prisma errors map to `409`/`400`/`404`. When a transient PostgreSQL/Neon failure still fails after query retries, the API responds `503` with `Retry-After: 2` and a generic message. Unexpected errors return a generic `500` without internal details.
- The web client (`apps/web/lib/api.ts`) uses fetch timeouts (20s browser, 15s server-side), parses JSON defensively and exposes `ApiError.requestId`. Next.js 16 error boundaries in `apps/web/app/error.tsx` and `apps/web/app/global-error.tsx` render a retry screen using `{ error, retry }`.

### Health probes and shutdown

| Endpoint | Purpose |
| --- | --- |
| `GET /api/health` | Existing health check; runs `SELECT 1` with a 5s timeout |
| `GET /api/health/live` | Liveness probe; `200` without touching the database |
| `GET /api/health/ready` | Readiness probe; `200` with `checks.database: "up"` or `503` with `"down"` when the database is unreachable |

All three endpoints are public. `enableShutdownHooks()` is enabled so `SIGTERM`/`SIGINT` run Nest lifecycle shutdown and Prisma disconnects cleanly.

### Rate limiting

Decorated routes use an in-memory fixed-window limiter keyed by route bucket + client IP. Responses include `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`; rejected requests receive `429` with `Retry-After`.

| Route | Limit |
| --- | --- |
| `POST /api/auth/login` | 20 / minute |
| `POST /api/auth/register`, `POST /api/auth/buyer/register` | 10 / 10 minutes |
| `GET /api/auth/invitations/:token` | 60 / minute |
| `POST /api/auth/invitations/:token/accept`, `PATCH /api/auth/password` | 10 / minute |
| `POST /api/public/owner-requests` | 5 / 10 minutes |
| `POST /api/public/saved-searches` | 10 / minute |
| `PATCH /api/public/saved-searches/:token` | 20 / minute |
| `POST /api/public/agencies/:slug/inquiries` | 10 / minute |
| `POST /api/public/agencies/:slug/chat/sessions` | 10 / minute |
| `POST /api/public/chat/:token/messages` | 30 / minute |
| `POST /api/public/viewings/:token/cancel`, `POST /api/public/viewings/:token/reschedule` | 10 / minute each |
| `POST /api/public/unsubscribe/:token` | 10 / minute |

Counters are per API process. They protect a single instance and are intentionally not database-backed; use a shared gateway or edge limiter if you run multiple API replicas and need global limits.

### Scheduled jobs and distributed leases

- Cron jobs run through `JobLockService` (`apps/api/src/common/jobs/job-lock.service.ts`), which stores a lease in the existing `SystemSetting` table as `{ owner, expiresAt }`. Acquisition is one atomic `INSERT ... ON CONFLICT DO UPDATE ... WHERE` statement; release is owner-checked. A crashed instance's lease expires after its TTL, and a slow instance cannot release a newer owner's lease.
- Scheduled work: saved-search alerts (every 5 minutes), follow-up due messages (every minute), quiet-lead enrollment (every 15 minutes) and viewing reminders (every minute). Manual run endpoints share the same lease and skip work while another instance holds it, returning zeroed/locked results.
- Cron entrypoints catch and log errors so a transient Neon outage does not crash the scheduler; the next tick retries.
- Booking and reschedule conflict checks run inside a transaction after `pg_advisory_xact_lock(hashtext('viewing-schedule:<agentId>'))`, so concurrent requests for the same agent cannot double-book, even across API instances. The advisory lock releases automatically on commit or rollback. Booking also verifies the selected agent is an active member of the agency.

### Email delivery

- `EmailService` writes each message as `QUEUED` before contacting Resend, then marks it `SENT` (with the provider ID) or `FAILED` (with a bounded error). Provider requests time out after 10 seconds, subjects have CR/LF stripped, and user-supplied text is HTML-escaped when rendered.
- A provider failure throws `EmailDeliveryError` after the `FAILED` row is written. Booking/cancellation confirmations and invitations catch and log it, so an already-committed viewing, cancellation or invitation still succeeds. Follow-up messages, reminders and saved-search alerts keep their work pending and continue the rest of the batch so the next run retries.

> Cron and rate-limit safety apply to every environment, but local development still needs a reachable database. If Neon is unavailable the API stays alive and returns `503` for database-backed requests until connectivity returns.

---

## Saved-search alerts

- `SavedSearch` stores the email, optional name, purpose, filters and an alert token.
- A Nest cron runs every five minutes, finds listings published since the search's `lastAlertAt` (or creation time), applies the same public visibility rules and sends one digest per search.
- Every email links to `/saved-searches/[token]`, where alerts can be turned off or back on.
- The admin endpoint `POST /api/demo/run-search-alerts` runs the same job immediately.
- With `RESEND_API_KEY` empty, emails stay in the mock outbox and are visible in **Settings → Email log**. With a key, Resend is used.
- Searches saved while signed in to the buyer portal are linked to that account and listed under `/buyer/saved-searches`. Guests manage theirs from the emailed token link.

---

## Buyer portal

Buyers register at `/register/buyer` and sign in through the shared `/login`. Login redirects by role: buyer → `/buyer`, agency user → `/dashboard`, platform admin → `/admin`.

| Route | Purpose |
| --- | --- |
| `/register/buyer` | Buyer self-registration (name, email, phone, password, terms) |
| `/login` | Shared sign-in; role-based redirect after authentication |
| `/buyer` | Overview counts, next viewing and recent enquiries |
| `/buyer/saved-homes` | The buyer's private shortlist |
| `/buyer/enquiries` | Every enquiry and AI conversation started while signed in |
| `/buyer/enquiries/[id]` | Full transcript and the home enquired about |
| `/buyer/viewings` | Upcoming and past viewings, with links to reschedule or cancel |
| `/buyer/saved-searches` | Account-linked searches; pause/resume alerts or delete |
| `/buyer/account` | Name, phone and password; email is read-only |

**How activity is linked**

- Saving a home creates a `Favorite` row for the buyer.
- A public enquiry or AI chat started while signed in stores `Lead.buyerId`.
- A viewing is reached through its lead, so it appears in the portal only when the lead belongs to the buyer.
- A marketplace search saved while signed in stores `SavedSearch.buyerId`; alerts still go to the email on the search.
- Public endpoints accept an optional buyer session, so guests can keep browsing, chatting, enquiring and saving searches by email as before.

The portal is intentionally separate from the agency workspace: buyers never receive an `AgencyMember` row, cannot open `/dashboard` or `/admin`, and see only their own records. A network or server error shows a retry screen rather than signing the buyer out; only `401`/`403` redirects to login.

---

## Invitations and registration

- Agencies can self-register at `/register`. The agency starts `PENDING`, gets a 14-day trial workspace, and stays invisible publicly until approval.
- Buyers self-register at `/register/buyer`. Buyer registration never creates an agency or team membership.
- Owners and managers invite teammates from **Dashboard → Team**. The API creates a one-time invitation, emails a link and returns the URL. Only `AGENCY_OWNER`, `MANAGER` and `AGENT` roles can be invited.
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
| `npm test` | Jest policy and architecture unit tests |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:migrate` | Create a new migration in development |
| `npm run db:seed` | Safety no-op; demo seeding is opt-in |
| `npm run db:seed:demo` | Reset and reseed local demo data (local/staging only) |
| `npm run db:reset` | Drop and migrate without demo data |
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

3. Apply the schema and configure the platform admin:

   ```bash
   npm run db:deploy
   ```

   Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` on the API service. The admin is created on startup. Do **not** run `db:seed:demo` against Neon.

4. Set the deployment URLs:

   ```env
   # API service
   NODE_ENV=production
   WEB_URL=https://your-web-domain
   API_PORT=4000
   # Required in production: at least 32 characters, not the example placeholder.
   JWT_SECRET=<long-random-secret>
   # Optional extra browser origins (comma-separated); WEB_URL is always allowed.
   CORS_ORIGINS=
   # Set false if the API is exposed directly without a trusted reverse proxy.
   TRUST_PROXY=1
   # Swagger defaults to false when NODE_ENV=production.
   ENABLE_SWAGGER=false
   ADMIN_EMAIL=you@your-domain.com
   ADMIN_PASSWORD=a-long-random-password

   # Web service
   API_URL=https://your-api-domain
   NEXT_PUBLIC_WEB_URL=https://your-web-domain
   ```

   The API fails fast at boot if required variables are missing or if a production `JWT_SECRET` is weak or still the placeholder. Point your load balancer's health checks at `/api/health/live` and `/api/health/ready`.

5. Build and start:

   ```bash
   npm run build
   npm run start -w @propflow/api
   npm run start -w @propflow/web
   ```

6. Production cookies are `secure` when `NODE_ENV=production`. The API CORS origins and every emailed link use `WEB_URL`, so set it before sending invites or alerts. Add other trusted browser origins to `CORS_ORIGINS`.

The browser calls the web origin's `/api/*` proxy. `API_URL` is server-side only; do not expose database credentials or `JWT_SECRET` to the web bundle.

---

## Environment variables

| Variable | Used by | Notes |
| --- | --- | --- |
| `NODE_ENV` | API | `development` by default; set `production` in deployments |
| `DATABASE_URL` | API | Pooled Postgres/Neon URL, `pgbouncer=true` for Neon |
| `DIRECT_URL` | Prisma CLI | Direct URL for migrations |
| `API_PORT` | API | Default `4000` (validated at startup) |
| `WEB_URL` | API | Web origin for CORS, invite links, alerts and emails |
| `CORS_ORIGINS` | API | Optional comma-separated extra browser origins; `WEB_URL`'s origin is always included |
| `TRUST_PROXY` | API | Trusted reverse-proxy hops; default `1`, set `false` if the API is directly exposed |
| `ENABLE_SWAGGER` | API | Serve `/api/docs`; defaults to `true` outside production and `false` in production |
| `JWT_SECRET` | API | Long random string; required in production (32+ chars, non-placeholder) |
| `JWT_EXPIRES_IN` | API | Default `7d` |
| `ADMIN_EMAIL` | API | Email for the bootstrapped platform admin |
| `ADMIN_PASSWORD` | API | Used only when the admin account is first created; min 8 characters |
| `ADMIN_NAME` | API | Optional display name, default `Platform Admin` |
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
npm test             # 57 Jest tests across 10 suites pass
npm run typecheck    # API + web
npm run build        # shared + API + web
```

The Jest suite covers the 30/45-day verification policy, freshness labels, featured-plan gating and AI guardrail helpers, plus architecture tests for environment validation, global exception mapping (Prisma errors and `503` + `Retry-After`), rate limiting, DB-backed job leases, email outbox escaping/timeouts/failure signaling, `requireAgency`, follow-up agency scoping and lease skips, and booking/reschedule advisory-lock ordering. Runtime checks verify the health probes, `X-Request-Id` echo, CORS origin handling, structured logs (raw tokens are not logged), rate-limit headers, and the job-lock SQL against Neon.

API checks used during development also verify that pending agencies return zero marketplace listings, agency counts exclude hidden listings, invitations accept once, and saved-search alerts only deliver newly published matches.

Buyer-portal checks used during QA:

- Buyer registration and shared-login redirect (`/buyer` vs `/dashboard` vs `/admin`)
- Favourite add/remove, guest heart sign-in, agency and admin hearts hidden
- Saved-search prefill, account linking, pause/resume and delete
- AI chat linking to an enquiry with a full transcript
- Viewing visibility through the linked lead, manage page and cancellation
- Profile and password persistence, then sign-in with the new password
- Cross-role isolation: `401` unauthenticated, `403` for agency/admin on buyer APIs, `404` for another buyer's enquiry
- Buyer portal keeps the session on a transient API/DB error and offers **Try again**

---

## Troubleshooting

**The marketplace says 0 listings.** Seed a local database with `npm run db:seed:demo`, or create an agency account and add listings through the dashboard. If you have an existing database, make sure the latest migrations are applied with `npm run db:deploy`.

**JVC Homes has no public listings.** That is correct while it is `PENDING`. Approve it in **Admin → Agencies**.

**The dashboard redirects to `/login`.** The session cookie is httpOnly and origin-scoped. Use `http://localhost:3001`, not `127.0.0.1:3001`, and keep `WEB_URL` aligned with the web origin.

**No email arrived.** With no `RESEND_API_KEY`, email is intentionally captured in the mock outbox under **Settings → Email log**. Invite links can also be copied directly from **Team**.

**Saved-search alerts are not arriving.** Alerts only cover listings published after the search was saved. Run `POST /api/demo/run-search-alerts` as the platform admin to process the queue immediately.

**The buyer portal shows “We couldn’t open your buyer portal”.** The shell only redirects to login on `401`/`403`. A network failure or `5xx` — including a transient Neon connection reset — shows a **Try again** panel so the buyer is not logged out. Retry once the API and database are reachable.

**Port already in use (`EADDRINUSE`).** The API expects `4000` and the web app `3001`. Find and stop the process holding the port, then start PropFlow again. On Windows:

```powershell
Get-NetTCPConnection -State Listen -LocalPort 3001,4000 | Select-Object LocalPort, OwningProcess
Stop-Process -Id <PID> -Force
```

Alternatively, run the API on another port and point the web app at it: set `API_PORT=4001` for the API and `API_URL=http://localhost:4001` for the web app.

**API exits with Prisma `P1001` / can't reach Neon.** Prisma defaults to a 5-second connection timeout, which Neon cold starts can exceed. Keep `connect_timeout=20` in `DATABASE_URL` and `DIRECT_URL` (see `.env.example`). The API also retries the initial connection with backoff before exiting, and retries transient connection failures during request queries.

**A request returns `503` with `Retry-After: 2`.** The database was still unreachable after query retries. Check `/api/health/ready` and retry after a moment. Use the response's `X-Request-Id` (also returned in the JSON `requestId`) to find the matching `http_request` / `database_unavailable` log line.

**A request returns `429 Too Many Requests`.** The client hit a route rate limit (see the table under **Rate limiting**). Wait for the `Retry-After` seconds. Behind a proxy, make sure `TRUST_PROXY` matches the real proxy hop count so clients are not grouped under the proxy's IP.

**Cron jobs skipped a tick.** Only one API instance runs a given job at a time via the `SystemSetting` lease. If the holder crashed, the lease is taken over after its TTL (15–45 minutes depending on the job). Look for `Follow-up cron failed`, `Viewing reminder cron failed` or `Saved-search alert cron failed` log lines during database outages.

**Invitation link says expired or used.** Invitations are single-use and expire after seven days. Send a new one from **Team**.

---

## Marketplace data disclaimer

The seeded agencies, agents, properties, prices and performance numbers are fictional and included for demonstration. The mock AI is deterministic for repeatable local runs. Do not treat any seeded listing or price as real market advice. Replace the seeded data with real agency listings before launch.
