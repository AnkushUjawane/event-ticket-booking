<div align="center">

<h1>Event Ticket Booking System</h1>

<p>
  <a href="https://github.com/AnkushUjawane/event-ticket-booking/actions/workflows/ci.yml">
    <img src="https://github.com/AnkushUjawane/event-ticket-booking/actions/workflows/ci.yml/badge.svg" alt="CI status" />
  </a>
</p>

<p><strong>A full-stack event ticketing app: browse events, search, book tickets and cancel, with an admin area to manage events and seats.</strong></p>

<p>
  <a href="https://tdd-event-ticket-booking-6vb6.vercel.app/"><strong>Open the live app</strong></a>
</p>

</div>

<p>
  Users register, browse upcoming events, search and filter them, book tickets and cancel bookings. Admins create, update and delete events and add seats.
  The API is Node, Express, PostgreSQL and Prisma; the frontend is a React and Tailwind single-page app.
</p>

<p>
  This repository was built as a test-driven kata. The booking rules (no overselling, price fixed at booking time, cancellation restoring seats exactly once)
  are enforced in the API and the database and covered by automated tests, including parallel-request tests.
</p>

<h2>Live demo</h2>

<ul>
  <li><strong>App:</strong> <a href="https://tdd-event-ticket-booking-6vb6.vercel.app/">https://tdd-event-ticket-booking-6vb6.vercel.app/</a></li>
  <li><strong>API health check (through the same address):</strong> <a href="https://tdd-event-ticket-booking-6vb6.vercel.app/api/health">/api/health</a></li>
</ul>

<p>
  Register a new account to try the user features. Admin access is provided to reviewers separately, because publishing an admin password would let anyone change the demo data.
</p>

<p>
  The API runs on a free tier that sleeps when idle. If the site shows errors on the first load, open the health check link,
  wait for <code>{"status":"ok"}</code> (about a minute) and reload.
</p>

<h2>Screenshots</h2>

<table>
  <tr>
    <td align="center"><strong>Landing</strong><br /><img src="docs/screenshots/01-landing.png" alt="Landing page" width="100%" /></td>
    <td align="center"><strong>Events dashboard</strong><br /><img src="docs/screenshots/04-events.png" alt="Events dashboard" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Search and filters</strong><br /><img src="docs/screenshots/05-search.png" alt="Search results for the sports category" width="100%" /></td>
    <td align="center"><strong>Booking dialog</strong><br /><img src="docs/screenshots/06-book-dialog.png" alt="Booking dialog with ticket stepper and total" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><strong>My bookings</strong><br /><img src="docs/screenshots/07-my-bookings.png" alt="My bookings page" width="100%" /></td>
    <td align="center"><strong>Cancel confirmation</strong><br /><img src="docs/screenshots/08-cancel-dialog.png" alt="Cancel booking confirmation dialog" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Admin: manage events</strong><br /><img src="docs/screenshots/09-admin.png" alt="Admin events table" width="100%" /></td>
    <td align="center"><strong>Admin: new event</strong><br /><img src="docs/screenshots/10-admin-new-event.png" alt="Admin new event form" width="100%" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Login</strong><br /><img src="docs/screenshots/02-login.png" alt="Login page" width="100%" /></td>
    <td align="center"><strong>Register</strong><br /><img src="docs/screenshots/03-register.png" alt="Registration page" width="100%" /></td>
  </tr>
  <tr>
    <td align="center" colspan="2"><strong>Phone width</strong><br /><img src="docs/screenshots/11-mobile-events.png" alt="Events page on a phone" width="260" /></td>
  </tr>
</table>

<p>
  The screenshots are produced by <code>e2e/screenshots/capture.spec.ts</code> against a freshly seeded database. See "Reproducing the screenshots" below.
</p>

<h2>Features</h2>

<ul>
  <li>Registration and login with JWT; admin and user roles.</li>
  <li>Upcoming events list, soonest first.</li>
  <li>Search by name, venue, category, date range and price range.</li>
  <li>Booking with a ticket-count stepper and live total. The Book button is disabled when an event is sold out or has started.</li>
  <li>My Bookings with a Cancel button only where cancellation is still allowed.</li>
  <li>Admin screen to add, edit and delete events and to add seats.</li>
  <li>Responsive layout, accessible dialogs and toast feedback.</li>
</ul>

<h2>Architecture</h2>

<h3>System overview</h3>

<p>
  The browser only ever talks to one origin. Vercel serves the static React build and forwards every <code>/api/*</code> request to the Express API on Render,
  which reads and writes a PostgreSQL database on Neon. Because of that, the frontend needs no API address and no CORS configuration.
</p>

<pre>
┌──────────────┐     HTTPS      ┌─────────────────────────┐   rewrite /api/*   ┌──────────────────────┐   SQL (TLS)   ┌───────────────┐
│   Browser    │ ─────────────▶ │   Vercel                │ ─────────────────▶ │   Render             │ ────────────▶ │   Neon        │
│  React SPA   │ ◀───────────── │   static React build    │ ◀───────────────── │   Express + Prisma   │ ◀──────────── │  PostgreSQL   │
│  JWT in      │                │   SPA fallback to       │                    │   JWT auth, rules,   │               │  constraints, │
│  localStorage│                │   index.html            │                    │   transactions       │               │  transactions │
└──────────────┘                └─────────────────────────┘                    └──────────────────────┘               └───────────────┘
</pre>

<h3>Backend layers</h3>

<p>
  A request passes through the same layers in every feature module. Each layer has one job, and a change to the API contract,
  a business rule or the response shape touches exactly one file.
</p>

<pre>
HTTP request
   │
   ▼
 corsMiddleware ──▶ express.json ──▶ authenticate (JWT) ──▶ requireAdmin (admin routes only)
   │
   ▼
 routes        parse the request with a Zod schema, call a service, send the response
   │
   ▼
 schemas       validation rules and the input types derived from them
   │
   ▼
 services      business rules and transactions; the only layer that talks to Prisma
   │
   ▼
 serializers   shape rows for the API (Decimal to number, derived canCancel flag)
   │
   ▼
 Prisma ──▶ PostgreSQL        errors of any layer ──▶ shared error handler ──▶ consistent JSON
</pre>

<table>
  <thead>
    <tr><th>Module</th><th>Responsibility</th><th>Files</th></tr>
  </thead>
  <tbody>
    <tr>
      <td><code>modules/auth</code></td>
      <td>Registration, login, current user, JWT verification, admin guard</td>
      <td><code>auth.routes</code>, <code>auth.schemas</code>, <code>auth.service</code>, <code>auth.middleware</code></td>
    </tr>
    <tr>
      <td><code>modules/events</code></td>
      <td>Event CRUD, search, add seats</td>
      <td><code>event.routes</code>, <code>event.schemas</code>, <code>event.service</code>, <code>event.serializer</code></td>
    </tr>
    <tr>
      <td><code>modules/bookings</code></td>
      <td>Booking, cancellation, a user's bookings</td>
      <td><code>booking.routes</code>, <code>booking.schemas</code>, <code>booking.service</code></td>
    </tr>
    <tr>
      <td><code>shared</code></td>
      <td>HTTP error types, error handler, async wrapper, CORS, seed credential rules</td>
      <td><code>errors</code>, <code>errorHandler</code>, <code>asyncHandler</code>, <code>cors</code>, <code>seedCredentials</code></td>
    </tr>
  </tbody>
</table>

<h3>How a booking works</h3>

<p>
  Booking is the one place where two users can compete for the same row. The seat claim is a single conditional <code>UPDATE</code>, so the check
  and the decrement cannot be separated by another request.
</p>

<pre>
POST /api/events/:id/book  { "tickets": 2 }
   │
   ├─ authenticate ............ verify the JWT, attach user id and role
   ├─ bookSchema .............. tickets must be a whole number of at least 1   (else 400)
   │
   └─ transaction ──────────────────────────────────────────────────────────────────────
        1. load the event ............ not found (404), already started (409)
        2. UPDATE Event SET seatsAvailable = seatsAvailable - n
           WHERE id = ? AND seatsAvailable >= n
              ├─ 0 rows changed ...... sold out or too few seats (409), nothing is written
              └─ 1 row changed ....... the row is now locked until commit
        3. re-read the price ......... taken under the lock, so it is the price at booking time
        4. INSERT Booking ............ user, event, tickets, total = price x tickets, status CONFIRMED
   ──────────────────────────────────────────────────────────────────────────────────────
   │
   └─ 201 with the booking, its event and a canCancel flag
</pre>

<p>
  Cancellation follows the same idea. The status flips with <code>UPDATE ... WHERE status = 'CONFIRMED'</code> in the same transaction that returns the seats,
  so two simultaneous cancels return the tickets only once.
</p>

<h3>Data model</h3>

<pre>
┌──────────────────────┐          ┌──────────────────────────┐          ┌──────────────────────────────┐
│ User                 │ 1      * │ Booking                  │ *      1 │ Event                        │
├──────────────────────┤──────────├──────────────────────────┤──────────├──────────────────────────────┤
│ id (uuid)            │          │ id (uuid)                │          │ id (uuid)                    │
│ name                 │          │ userId  ──▶ User         │          │ code        UNIQUE           │
│ email      UNIQUE    │          │ eventId ──▶ Event        │          │ name, venue, category        │
│ passwordHash         │          │ tickets      CHECK &gt;= 1   │          │ startsAt                     │
│ role  USER | ADMIN   │          │ totalPrice   Decimal     │          │ price        Decimal, CHECK  │
│ createdAt            │          │ status CONFIRMED|CANCELLED│         │ seatsAvailable  CHECK &gt;= 0   │
└──────────────────────┘          │ bookedAt, cancelledAt    │          │ createdAt                    │
                                  └──────────────────────────┘          └──────────────────────────────┘
</pre>

<p>
  Foreign keys use <code>ON DELETE RESTRICT</code>, so an event or user with bookings cannot be deleted by accident.
  Money columns are <code>NUMERIC</code>, never floats. The CHECK constraints sit behind the application rules as a second line of defence.
</p>

<h3>Frontend structure</h3>

<pre>
App
 └─ AuthProvider ............ session: restore from stored token, login, register, logout, auto-logout on 401
     └─ ToastProvider ....... success and error messages
         └─ Shell
             ├─ Navbar ...... links depend on the user's role
             └─ Routes
                 ├─ /            LandingPage (guests)  |  EventsPage (signed in)
                 │                 ├─ search form  ──▶ api.search / api.events
                 │                 ├─ EventCard ...... Book button disabled when sold out or started
                 │                 └─ BookModal ...... TicketPicker, live total, server errors
                 ├─ /login, /register          AuthPage ──▶ AuthForm
                 ├─ /bookings   (RequireAuth)  BookingsPage ──▶ ConfirmDialog before cancelling
                 └─ /admin      (RequireAdmin) AdminPage ──▶ EventForm, AddSeatsDialog, ConfirmDialog
</pre>

<table>
  <thead>
    <tr><th>Concern</th><th>Where it lives</th></tr>
  </thead>
  <tbody>
    <tr><td>All network calls, token handling, error mapping</td><td><code>src/api</code>, a single fetch wrapper that attaches the JWT and throws a typed <code>ApiError</code></td></tr>
    <tr><td>Session state and route guards</td><td><code>src/auth</code> and <code>components/RouteGuards</code></td></tr>
    <tr><td>Loading, error and reload for page data</td><td><code>hooks/useLoader</code>, which ignores responses that a newer request has replaced</td></tr>
    <tr><td>Rules that decide what the user sees</td><td>pure functions in <code>lib/</code> (event status, ticket clamping, filters, form validation), each with its own tests</td></tr>
    <tr><td>Shared interface pieces</td><td><code>ErrorBanner</code>, <code>ConfirmDialog</code>, <code>Toast</code>, <code>PageSpinner</code></td></tr>
  </tbody>
</table>

<p>
  The interface is a convenience and not a security boundary: the disabled Book button and capped stepper mirror the rules, but the API enforces every one of them again
  and the interface shows the API's own message when it refuses something.
</p>

<h3>Security</h3>

<ul>
  <li>Passwords are hashed with bcrypt; the hash is never returned.</li>
  <li>Tokens carry the user id and role, expire after one day and are verified on every protected route. A forged, malformed or expired token gets a 401.</li>
  <li>Registration ignores any role in the request, so nobody can promote themselves to admin. Admins come from the seed or a database update.</li>
  <li>Login gives the same error for an unknown email and a wrong password, so accounts cannot be enumerated.</li>
  <li>Admin-only routes are guarded by middleware and return 403 for normal users. Only the owner of a booking can cancel it.</li>
  <li>Every request body and query string is validated with Zod before it reaches a service.</li>
  <li>Unexpected errors return a generic 500 and are logged on the server, so internals never reach the client.</li>
  <li>CORS is off unless <code>CORS_ORIGIN</code> lists origins, and the production seed refuses weak or missing admin credentials.</li>
</ul>

<h3>Test strategy</h3>

<pre>
            ┌──────────────────────┐
            │  End to end          │   Playwright: real browser, real API, real database
            │  (15 scenarios)      │   registration, booking, cancelling, a two-browser race, the admin workflow
            ├──────────────────────┤
            │  Integration         │   Jest + Supertest against PostgreSQL: every endpoint, business rule,
            │                      │   concurrency case, plus Vitest page flows with only fetch replaced
            ├──────────────────────┤
            │  Unit                │   Zod schemas, pure logic, hooks and components, no database or network
            └──────────────────────┘
</pre>

<p>
  The risky code, the transactions and constraints, is only trusted when it runs against a real PostgreSQL, so the API tests and the end-to-end suite never mock the database.
  UI tests replace only the network edge, so the real API client, auth provider, router and pages all run together.
</p>

<h3>Delivery pipeline</h3>

<pre>
 git push ──▶ GitHub Actions ──────────────────────────────────────────────────────────────┐
                │  quality ....... lint, format, type checks, production builds           │
                │  backend ....... migrations + Jest on a PostgreSQL service container    │
                │  frontend ...... Vitest with coverage thresholds                        │
                │  e2e ........... Playwright, only after the three jobs above pass       │
                ▼                                                                         │
          all checks green ──▶ Render builds and deploys the API (migrations run in build)
 git push ───────────────────▶ Vercel builds and deploys the frontend
</pre>

<h3>Key decisions</h3>

<table>
  <thead>
    <tr><th>Decision</th><th>Why</th><th>Alternative considered</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>One conditional <code>UPDATE</code> to claim seats</td>
      <td>Check and decrement are atomic, so parallel requests cannot oversell</td>
      <td>Read, compare in JavaScript, then write: two requests can both see one seat</td>
    </tr>
    <tr>
      <td>Stored <code>totalPrice</code> on each booking</td>
      <td>Later price edits never change booking history</td>
      <td>Computing the total from the event price on every read</td>
    </tr>
    <tr>
      <td>Edit form never sends seat counts</td>
      <td>It cannot overwrite bookings made since the form loaded; seats change only through atomic add-seats</td>
      <td>A single full-update form</td>
    </tr>
    <tr>
      <td>Vercel rewrite to the API</td>
      <td>One origin: no CORS surface, no environment-specific API address in the frontend</td>
      <td>Calling the API cross-origin with CORS enabled</td>
    </tr>
    <tr>
      <td>Prisma used directly in services</td>
      <td>Prisma already is the data-access layer, and tests run against real PostgreSQL</td>
      <td>A repository layer, which would add indirection with no second implementation behind it</td>
    </tr>
    <tr>
      <td>Feature folders with tests beside the code</td>
      <td>Everything for one feature is in one place</td>
      <td>Folders by file type (<code>components/</code>, <code>services/</code>, <code>tests/</code>)</td>
    </tr>
    <tr>
      <td>JWT in <code>localStorage</code></td>
      <td>Simple, survives a refresh, no CSRF handling needed</td>
      <td>An httpOnly cookie, which is safer against XSS but needs CSRF protection</td>
    </tr>
  </tbody>
</table>

<h2>Tech stack</h2>

<table>
  <thead>
    <tr><th>Area</th><th>Tools</th></tr>
  </thead>
  <tbody>
    <tr><td>Backend</td><td>Node 22, TypeScript, Express, Prisma, PostgreSQL, Zod, bcryptjs, jsonwebtoken</td></tr>
    <tr><td>Frontend</td><td>React, TypeScript, Vite, Tailwind CSS v4, React Router</td></tr>
    <tr><td>Tests</td><td>Jest and Supertest (API), Vitest and Testing Library (UI), Playwright (end to end)</td></tr>
    <tr><td>Quality</td><td>ESLint, Prettier, EditorConfig, GitHub Actions</td></tr>
    <tr><td>Hosting</td><td>Neon (database), Render (API), Vercel (frontend)</td></tr>
  </tbody>
</table>

<h2>Project structure</h2>

<pre>
event-ticket-booking/
├── backend/              Express and Prisma API
│   ├── prisma/           schema, migrations, seed script
│   └── src/
│       ├── modules/      auth, events, bookings: routes, services, schemas and tests together
│       ├── shared/       errors, error handler, CORS, seed credentials
│       └── testing/      test environment and helpers
├── frontend/             React single-page app
│   └── src/
│       ├── components/   one folder per component, with its tests
│       ├── pages/        one folder per page, with its tests
│       ├── api/ auth/    API client and auth context
│       ├── hooks/ lib/   reusable hooks and pure logic
│       └── flows/        tests that span several pages
├── e2e/                  Playwright suites and the screenshot capture
├── scripts/              test report generators and a smoke test
├── docs/                 test-report/ and screenshots/
├── prompts/              links to the AI conversations
└── .github/              CI workflow and shared setup action
</pre>

<h2>Business rules and where they are enforced</h2>

<table>
  <thead>
    <tr><th>Rule</th><th>Enforced by</th><th>Tests</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>Event code is unique (create and update)</td>
      <td>Unique index; the service maps the violation to a 409 with a clear message</td>
      <td><code>event.test.ts</code>, <code>db.test.ts</code></td>
    </tr>
    <tr>
      <td>Ticket count is a whole number from 1 up to the seats available</td>
      <td>Zod schema, then an atomic conditional update; seats never change on rejection</td>
      <td><code>booking.schemas.test.ts</code>, <code>booking.test.ts</code></td>
    </tr>
    <tr>
      <td>Past or started events cannot be booked</td>
      <td>Checked inside the booking transaction</td>
      <td><code>booking.test.ts</code></td>
    </tr>
    <tr>
      <td>A booking stores user, event, tickets, total, booking time and status</td>
      <td><code>Booking</code> model; total is the price at booking time times tickets</td>
      <td><code>booking.test.ts</code>, <code>db.test.ts</code></td>
    </tr>
    <tr>
      <td>Only the owner can cancel, only before the event starts, only once</td>
      <td>Ownership, start-time and status checks plus a conditional status update</td>
      <td><code>booking.test.ts</code></td>
    </tr>
    <tr>
      <td>Cancelling returns the tickets to the seats available</td>
      <td>Same transaction as the status change</td>
      <td><code>booking.test.ts</code></td>
    </tr>
    <tr>
      <td>Only admins create, update or delete events and add seats</td>
      <td><code>requireAdmin</code> middleware; roles are never accepted from the request</td>
      <td><code>event.test.ts</code>, <code>auth.middleware.test.ts</code></td>
    </tr>
  </tbody>
</table>

<h2>API reference</h2>

<p>All routes except register, login and the health check need the header <code>Authorization: Bearer &lt;token&gt;</code>.</p>

<table>
  <thead>
    <tr><th>Method and path</th><th>Access</th><th>Notes</th></tr>
  </thead>
  <tbody>
    <tr><td><code>GET /api/health</code></td><td>public</td><td>liveness check</td></tr>
    <tr><td><code>POST /api/auth/register</code></td><td>public</td><td><code>{ name, email, password }</code>; 201, 400, 409</td></tr>
    <tr><td><code>POST /api/auth/login</code></td><td>public</td><td><code>{ email, password }</code>; returns <code>{ token, user }</code></td></tr>
    <tr><td><code>GET /api/auth/me</code></td><td>token</td><td>current user</td></tr>
    <tr><td><code>GET /api/events</code></td><td>token</td><td>upcoming events, soonest first</td></tr>
    <tr><td><code>GET /api/events/search</code></td><td>token</td><td><code>name</code>, <code>venue</code>, <code>category</code>, <code>from</code>, <code>to</code>, <code>minPrice</code>, <code>maxPrice</code></td></tr>
    <tr><td><code>POST /api/events</code></td><td>admin</td><td>201, 400, 403, 409 (duplicate code)</td></tr>
    <tr><td><code>PUT /api/events/:id</code></td><td>admin</td><td>partial update; 404, 409</td></tr>
    <tr><td><code>DELETE /api/events/:id</code></td><td>admin</td><td>204; 409 if the event has bookings</td></tr>
    <tr><td><code>POST /api/events/:id/book</code></td><td>token</td><td><code>{ "tickets": 2 }</code>; 201, 400, 404, 409</td></tr>
    <tr><td><code>POST /api/events/:id/add-seats</code></td><td>admin</td><td><code>{ "seats": 50 }</code></td></tr>
    <tr><td><code>GET /api/bookings/me</code></td><td>token</td><td>newest first, with event details and <code>canCancel</code></td></tr>
    <tr><td><code>POST /api/bookings/:id/cancel</code></td><td>owner</td><td>403 for other users; 409 if already cancelled or started</td></tr>
  </tbody>
</table>

<p>
  Status codes: 400 invalid input, 401 missing or invalid token, 403 wrong role or not the booking owner, 404 unknown id,
  409 a conflict with current state (duplicate code, sold out, too many tickets, event started, already cancelled, event with bookings).
</p>

<h2>Running it locally (WSL2 Ubuntu)</h2>

<p>
  Prerequisites: WSL2 with Ubuntu 24.04, Git, Node 22 (via nvm) and PostgreSQL.
  Work inside the Linux filesystem (<code>~/</code>), not <code>/mnt/c</code>.
</p>

<pre>
nvm install 22 &amp;&amp; nvm use 22

sudo apt update &amp;&amp; sudo apt install -y postgresql postgresql-contrib
sudo service postgresql start
sudo -u postgres psql -c "CREATE USER ticket WITH PASSWORD 'ticket' CREATEDB;"
sudo -u postgres psql -c "CREATE DATABASE ticket_dev OWNER ticket;"
sudo -u postgres psql -c "CREATE DATABASE ticket_test OWNER ticket;"
</pre>

<p>Install and configure:</p>

<pre>
git clone https://github.com/AnkushUjawane/event-ticket-booking.git
cd event-ticket-booking
npm ci &amp;&amp; npm ci --prefix backend &amp;&amp; npm ci --prefix frontend &amp;&amp; npm ci --prefix e2e

cp backend/.env.example backend/.env
# edit backend/.env and set JWT_SECRET to a long random value
</pre>

<p>
  Migrate and seed the development database. This creates <code>admin@example.com</code> and <code>user@example.com</code>,
  both with the password <code>Password123</code>, for local use only:
</p>

<pre>
cd backend
npm run db:migrate
npm run seed
</pre>

<p>Start both servers in two terminals:</p>

<pre>
cd backend &amp;&amp; npm run dev      # http://localhost:4000
cd frontend &amp;&amp; npm run dev     # http://localhost:5173
</pre>

<p>After a WSL restart, run <code>sudo service postgresql start</code> again if PostgreSQL is not running.</p>

<h2>Testing</h2>

<pre>
cd backend &amp;&amp; npm run db:test:migrate        # once, prepares the ticket_test database
cd backend &amp;&amp; npm test                       # Jest with coverage thresholds
cd frontend &amp;&amp; npm test                      # Vitest
cd e2e &amp;&amp; npx playwright install --with-deps chromium   # once
cd e2e &amp;&amp; npm test                           # end to end, own database and ports
npm run lint &amp;&amp; npm run format:check         # from the repository root
</pre>

<p>
  The end-to-end suite starts its own backend (port 4100) and frontend (port 5174) against a <code>ticket_e2e</code> database
  that it creates, migrates, empties and seeds.
</p>

<h3>Test report</h3>

<p>
  The committed report is the unedited output of the three suites, including the per-file coverage tables.
  Coverage thresholds are enforced in <code>backend/jest.config.js</code> and <code>frontend/vite.config.ts</code>, so CI fails if coverage drops.
</p>

<table>
  <thead>
    <tr><th>Suite</th><th>Command</th><th>Output</th></tr>
  </thead>
  <tbody>
    <tr>
      <td>Backend (Jest and Supertest)</td>
      <td><code>cd backend &amp;&amp; npm test</code></td>
      <td><a href="docs/test-report/backend-test-output.txt">docs/test-report/backend-test-output.txt</a></td>
    </tr>
    <tr>
      <td>Frontend (Vitest and Testing Library)</td>
      <td><code>cd frontend &amp;&amp; npx vitest run --coverage</code></td>
      <td><a href="docs/test-report/frontend-test-output.txt">docs/test-report/frontend-test-output.txt</a></td>
    </tr>
    <tr>
      <td>End to end (Playwright)</td>
      <td><code>cd e2e &amp;&amp; npm test</code></td>
      <td><a href="docs/test-report/e2e-output.txt">docs/test-report/e2e-output.txt</a></td>
    </tr>
  </tbody>
</table>

<p>
  Regenerate all of it with <code>./scripts/test-report.sh</code> and <code>./scripts/e2e-report.sh</code>.
  The HTML coverage pages are generated locally and are not committed.
</p>

<h2>Development process</h2>

<p>
  Backend features and most frontend features were built red-green-refactor: a failing test is committed first (<code>test:</code>),
  then the minimum implementation (<code>feat:</code>), then cleanups (<code>refactor:</code>). Browse the history with <code>git log --oneline</code>.
</p>

<p>
  Some work was not test-first, and the commit messages say so: tooling and configuration, characterization tests that pin down
  behaviour that already worked, and the Playwright suite, which was written as an acceptance layer after the features.
  One real defect was found by reading the booking flow rather than by a test: after a failed attempt the dialog could be confirmed
  again with no seats left. It has a red test, then a fix.
</p>

<h2>Deployment</h2>

<ul>
  <li><strong>Database:</strong> Neon PostgreSQL, using the direct (not pooled) connection because booking relies on interactive transactions.</li>
  <li><strong>API:</strong> Render, described in <code>render.yaml</code>. The build installs dependencies, generates the Prisma client, applies migrations and compiles TypeScript. Deploys wait for CI checks to pass.</li>
  <li><strong>Frontend:</strong> Vercel, with <code>frontend/vercel.json</code> forwarding <code>/api/*</code> to Render and falling back to <code>index.html</code> so refreshing on a route works.</li>
  <li><strong>Smoke test:</strong> <code>scripts/smoke.sh &lt;url&gt;</code> checks health, that events need a token, login and the events list.</li>
</ul>

<h2>Reproducing the screenshots</h2>

<pre>
psql "postgresql://ticket:ticket@localhost:5432/postgres" -c "DROP DATABASE IF EXISTS ticket_shots" -c "CREATE DATABASE ticket_shots"

# terminal 1: backend on the throwaway database
cd backend
export DATABASE_URL=postgresql://ticket:ticket@localhost:5432/ticket_shots
npx prisma migrate deploy &amp;&amp; npm run seed
JWT_SECRET=screenshots-secret PORT=4200 npm run dev

# terminal 2: frontend pointed at it
cd frontend
VITE_API_TARGET=http://localhost:4200 npx vite --port 5175 --strictPort

# terminal 3: capture
cd e2e
npx playwright test -c playwright.screenshots.config.ts
</pre>

<h2>Known limitations</h2>

<ul>
  <li>The admin list shows upcoming events only, because the specification defines no endpoint for past events.</li>
  <li>The JWT is stored in <code>localStorage</code>; an httpOnly cookie would be safer but needs CSRF protection. A role change only applies once the old token expires.</li>
  <li>There is no rate limiting on login or registration, and no pagination on lists.</li>
  <li>A short window exists between the "event has started" check and the seat claim inside the booking transaction; putting the time check into the same SQL condition would close it.</li>
  <li>Vercel deploys in parallel with CI, so only the API deploy waits for the checks. Required checks on pull requests would close that gap.</li>
  <li>The free hosting tiers sleep when idle, so the first request can be slow.</li>
</ul>

<h2>My AI Usage</h2>

<p>This section was drafted with Claude's help from the conversation history, which is linked from <a href="prompts/README.md">prompts/README.md</a>.</p>

<h3>Tools used</h3>

<p>
  Claude (Anthropic), through the claude.ai chat, used as a pair-programming mentor.
  The complete, unedited conversation is linked in <code>prompts/</code>.
</p>

<h3>How I used it</h3>

<ul>
  <li>I asked for a strict step-by-step workflow instead of one generated project: ten phases, each split into small tasks with a failing test first, then the minimum implementation, then a refactor and a commit.</li>
  <li>I ran every command in my own WSL terminal and pasted the output back. Failures were debugged from that real output.</li>
  <li>Claude drafted the tests, the implementation, the Prisma schema, the CI workflow, the Render and Vercel configuration, the end-to-end suite and the screenshot script.</li>
  <li>Claude also wrote throwaway scripts for mechanical edits, such as the folder restructure and replacing three copies of the error banner with one component.</li>
  <li>Every commit where Claude helped carries a <code>Co-authored-by</code> trailer.</li>
</ul>

<h3>What I decided and directed</h3>

<ul>
  <li>I asked for the project to be built one task at a time, and for fast mode with code that has no comments.</li>
  <li>I found the original file layout noisy and asked for one folder per component or module, with its tests next to it. The restructure followed from that.</li>
  <li>After reading the evaluation criteria I asked for CI/CD and a clean-code pass, and the work was planned around those criteria.</li>
  <li>I kept secrets out of the chat: database strings and passwords were entered through silent prompts and the hosting dashboards.</li>
</ul>

<h3>Where it went wrong and how it was caught</h3>

<ul>
  <li>At the start the assistant behaved as if it could run commands in my WSL environment. It cannot, because it works in its own sandbox. I stopped that, and we restarted as a guided process where I run each command.</li>
  <li>A refactor script assumed a markup layout that my pages did not have. Its safety check stopped it before it changed any file, I pasted the error, and it was redone with a tolerant pattern that verifies all three files before writing.</li>
  <li>A shell command used a glob that my shell rejected until it was quoted.</li>
  <li>A plain <code>git commit -m</code> would have left out the AI co-author trailer, so commits use a message file that keeps it.</li>
  <li>Reading the booking flow turned up a real bug: a dialog could be confirmed again after the event sold out. It got a failing test first and then the fix.</li>
</ul>

<h3>Reflection</h3>

<p>
  The AI saved the most time on repetitive work: test scaffolding, configuration, mechanical refactors and documentation structure.
  Asking for a failing test first kept the process honest, because the red output showed what each step was meant to prove.
</p>

<p>
  It was not reliable on its own. It overstated what it could do, and it wrote scripts and commands against files it had not seen, so running
  everything myself and reading the output was the only protection. I would not hand it secrets, account setup or anything I could not verify.
</p>

<p>
  The part that needs real understanding, and not trust, is the booking transaction: one conditional update that claims seats,
  a status flip that makes cancellation idempotent and a database constraint behind both. The parallel-request tests are what
  show those rules hold, which is why I kept them as the main proof.
</p>

<h3>Attribution</h3>

<p>
  The conversation begins with an exploratory build that Claude produced inside its own sandbox. None of that repository is part of this one.
  This repository was built step by step from the commands I ran in my own WSL environment, although some design decisions carried over from that first exploration.
</p>
