<div align="center">

<h1>Event Ticket Booking System</h1>

<p>
  <a href="https://github.com/AnkushUjawane/event-ticket-booking/actions/workflows/ci.yml">
    <img src="https://github.com/AnkushUjawane/event-ticket-booking/actions/workflows/ci.yml/badge.svg" alt="CI status" />
  </a>
</p>

<p>A full-stack event ticketing app: browse events, search, book tickets and cancel, with an admin area to manage events and seats.</p>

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
  <li><strong>App:</strong> TODO: Vercel URL</li>
  <li><strong>API health check:</strong> TODO: Render URL/api/health</li>
</ul>

<p>
  The API runs on a free tier that sleeps when idle. If the site shows errors on the first load, open the health check link,
  wait for <code>{"status":"ok"}</code> (about a minute) and reload.
</p>

<p>TODO: decide on demo accounts, then fill in or delete this table. Do not publish a password you use anywhere else.</p>

<table>
  <thead>
    <tr><th>Role</th><th>Email</th><th>Password</th></tr>
  </thead>
  <tbody>
    <tr><td>User</td><td>TODO</td><td>TODO</td></tr>
    <tr><td>Admin</td><td>TODO</td><td>TODO</td></tr>
  </tbody>
</table>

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
├── prompts/              exported AI conversations
└── .github/              CI workflow and shared setup action
</pre>

<p>
  Each feature lives in one place: a component or module folder holds its code, its tests and an index file.
  Inside the backend, routes handle HTTP, services hold business rules, schema files hold validation and serializers shape responses.
</p>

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

<h2>Design decisions</h2>

<ul>
  <li>
    <strong>No overselling:</strong> seats are claimed with one conditional SQL update (<code>seatsAvailable &gt;= tickets</code>) inside a transaction,
    so parallel requests cannot both take the last seat. A parallel-request test and a two-browser end-to-end test cover it.
    A database CHECK constraint stops seats going negative even if application code had a bug.
  </li>
  <li>
    <strong>Cancellation restores seats once:</strong> the booking status flips with <code>WHERE status = 'CONFIRMED'</code>,
    so two simultaneous cancels cannot both return the tickets.
  </li>
  <li>
    <strong>Price at booking time:</strong> the total is calculated from the locked event row and stored on the booking,
    so later price edits never change history. Money uses <code>Decimal</code>, not floats.
  </li>
  <li>
    <strong>Seat changes are atomic:</strong> add-seats increments in the database. The admin edit form never sends seat counts,
    so it cannot overwrite bookings made in the meantime.
  </li>
  <li>
    <strong>Auth:</strong> passwords are hashed with bcrypt, tokens carry user id and role, registration ignores any client-supplied role,
    and login returns the same error for an unknown email and a wrong password.
  </li>
  <li>
    <strong>Deployment:</strong> the Vercel site forwards <code>/api/*</code> to the Render API, so the browser talks to a single origin.
    CORS is off unless <code>CORS_ORIGIN</code> is set.
  </li>
  <li>
    <strong>Production seed:</strong> it refuses to run without an admin email and a password of at least twelve characters,
    so the public demo password can never reach production.
  </li>
</ul>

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

<h3>Latest results</h3>

<p>
  Generated by <code>scripts/test-report.sh</code> and <code>scripts/e2e-report.sh</code>.
  The raw output is in <a href="docs/test-report">docs/test-report</a>.
</p>

<table>
  <thead>
    <tr><th>Suite</th><th>Result</th><th>Coverage (statements)</th></tr>
  </thead>
  <tbody>
    <tr><td>Backend (Jest and Supertest)</td><td>TODO: tests passed, suites</td><td>TODO: %</td></tr>
    <tr><td>Frontend (Vitest and Testing Library)</td><td>TODO: tests passed, files</td><td>TODO: %</td></tr>
    <tr><td>End to end (Playwright)</td><td>TODO: passed</td><td>not measured</td></tr>
  </tbody>
</table>

<p>Coverage thresholds are enforced in both packages, so CI fails if coverage drops.</p>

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

<h2>CI and deployment</h2>

<p>GitHub Actions (<code>.github/workflows/ci.yml</code>) runs on every push and pull request:</p>

<ol>
  <li>Lint, format check, type checks and production builds.</li>
  <li>Backend tests against a PostgreSQL service container.</li>
  <li>Frontend tests.</li>
  <li>End-to-end tests, only after the first three pass.</li>
</ol>

<p>
  Render builds and deploys the API from <code>render.yaml</code> after CI checks pass; Vercel deploys the frontend from <code>frontend/</code>.
  Both redeploy on pushes to <code>main</code>. <code>scripts/smoke.sh &lt;url&gt;</code> checks a deployed environment.
</p>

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

<p>TODO: rewrite this whole section in your own words. The notes below are facts from the conversation to start from. Delete what is untrue and add what is missing.</p>

<h3>Tools used</h3>

<ul>
  <li>Claude (Anthropic), in the claude.ai chat, as a pair-programming mentor. The full, unedited conversation is in <code>prompts/</code>.</li>
  <li>TODO: list every other AI tool you used (Copilot, ChatGPT, Gemini, others), or state that you used none.</li>
</ul>

<h3>How I used them</h3>

<ul>
  <li>Claude proposed the phase plan, the folder structure and the technology setup.</li>
  <li>For each backend and frontend feature Claude drafted the failing tests first, then the implementation, then refactors. I ran the commands in WSL, pasted the output back and committed in small steps.</li>
  <li>Claude drafted the Prisma schema, the CI workflow, the Render and Vercel configuration, the end-to-end suite and the screenshot script.</li>
  <li>Claude wrote throwaway scripts for mechanical changes, such as the folder restructure and replacing the duplicated error banner with a shared component.</li>
  <li>Every commit where an AI helped has a <code>Co-authored-by</code> trailer.</li>
  <li>TODO: say which parts you wrote or changed yourself, with concrete examples.</li>
</ul>

<h3>Where the AI was wrong, or I had to step in</h3>

<ul>
  <li>A refactor script used a pattern that did not match my actual page markup, so it stopped without changing anything; I pasted the error and we corrected the approach.</li>
  <li>A shell command used a glob that my shell rejected, and I had to quote it.</li>
  <li>TODO: add your own examples (anything that failed, anything you disagreed with or changed).</li>
</ul>

<h3>Reflection</h3>

<p>
  TODO: write four to six honest sentences. Suggested questions: What did the AI speed up? What did you have to verify or fix?
  What would you not trust it with? What did you learn about transactions, concurrency or testing that you could not have skipped?
</p>

<h3>History and attribution</h3>

<p>
  The first part of the Claude conversation also contains an exploratory build that Claude produced inside its own sandbox.
  TODO: confirm this is true for you, then keep this line: I did not use that code or repository; everything here was created in my own WSL environment.
</p>
