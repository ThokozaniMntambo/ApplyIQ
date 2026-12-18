# ApplyIQ

A job search workspace built with React, TypeScript, Chakra UI, Lucide, Express and MongoDB. Users can track opportunities in a table or board, export filtered CSV files, schedule interviews and follow-ups, and monitor weekly goals.

## Local setup

Use Node.js 24 and MongoDB. Run npm ci separately inside Server and client. The original repository tracks Server/node_modules. Keep installation changes to that directory out of commits and use a clean dependency install in CI.

Set server secrets through the environment or an ignored Server/.env file. Run npm start inside Server and npm run dev inside client. Open http://localhost:5173.

| Variable | Purpose |
| --- | --- |
| MONGO_URI | Required server connection string. Keep this server-side. The explicit database name below overrides the URI path. |
| MONGO_DB_NAME | Required for both the API and seed. Only applyiq is accepted. |
| MONGO_DNS_SERVERS | Optional comma-separated local DNS overrides. Leave unset on Render. |
| JWT_SECRET | Required signing secret. Use at least 32 random bytes. Use a fresh production secret. |
| PORT | Optional API port, defaults to 5000. |
| NODE_ENV | Set to production when hosting. |
| CLIENT_ORIGIN | Exact frontend origin without a trailing slash. Defaults to http://localhost:5173 locally. Production requires HTTPS. |
| VITE_API_URL | Public API base including /api. Defaults to http://localhost:5000/api in development and /api in production. Never put secrets in Vite variables. |
| DEMO_PASSWORD | Seed only. Supply a unique password of at least 12 characters and up to 72 bytes. |

## Data and demo

No bulk migration is required. Existing position and dateApplied fields remain in use. New fields are optional. Missing currency defaults to ZAR and weekly goals default to five. A Saved job has no submission date. Moving it into the submitted pipeline assigns a date. Dates are calendar days. Weeks start on Monday.

Set DEMO_PASSWORD in the ignored Server/.env and run `npm run seed` from Server. Sign in as `recruiter@applyiq.example` with that password. Rerunning refreshes the 36 fictional records, password and weekly goal for the marked demo account. It leaves manually added jobs and other accounts alone. An existing unrelated login with that email blocks seeding.

Reminder completion lives on each application. Changing the corresponding date resets completion. Reminders appear in the app only. Analytics exclude Saved from submitted totals and count Applied and Interview as active. Conversion rates use current statuses. A rejection after interview cannot be distinguished from an initial rejection.

## Verification

Run npm run lint and npm run build inside client. From the repository root run node Server/check-browser.cjs after building. This starts a local preview on port 4173, launches headless Edge and routes requests to an ephemeral Express API with Mongoose collection methods replaced by a test double. Set BROWSER_CHANNEL to chrome to use installed Chrome.

Run npm test inside Server for the isolated MongoDB integration suite. It downloads a MongoDB binary on first use. Set MONGOMS_SYSTEM_BINARY to use an installed mongod. Set BROWSER_TEST=1 to include browser checks after the client build. Neither test mode uses MONGO_URI.

## Production deployment

1. Use a MongoDB credential scoped to the applyiq database. Allow network access from the backend and your trusted seed machine. Do not reuse a broad cluster administrator credential. Existing test users stay in test and cannot sign in to the separate application.
2. Choose the Vercel production origin. When deployment is approved, configure Render using render.yaml or a single Node 24 web service rooted at Server. Build with npm ci --omit=dev and start with npm start. Use /health for readiness and the platform PORT. Set NODE_ENV=production, MONGO_DB_NAME=applyiq, MONGO_URI, a new random JWT_SECRET and CLIENT_ORIGIN equal to the exact HTTPS frontend origin without a trailing slash. Verify TRUST_PROXY_HOPS=1 against the actual inbound proxy chain before allowing public access. Do not put DEMO_PASSWORD on the running web service.
3. From a trusted machine with Server dependencies installed, use the intended MongoDB URI, MONGO_DB_NAME=applyiq and a private DEMO_PASSWORD to run npm run seed inside Server. This is already done for the current cluster. Repeat to refresh dates before demonstrations. Do not seed on every start.
4. Configure Vercel with root client, Vite, Node 24, npm ci, npm run build and output dist. Set VITE_API_URL to the public HTTPS Render URL ending in /api before building. client/vercel.json routes direct dashboard and login visits to the SPA. Keep every secret out of VITE_* settings.
5. Check /health, both Try Demo buttons, a direct /dashboard refresh, sign-out and the browser network panel for origin errors. Preview domains are excluded unless configured separately. Confirm real client IP handling before relying on throttling.

Demo access uses a 30-minute signed session and an in-memory copy of the seed, including for password login. Each session allows 500 protected requests, 100 write attempts and 50 applications. Authentication allows 20 attempts per IP per 15 minutes. A process accepts at most 200 simultaneous demo sessions. Restarting clears these sessions. Use one API instance until sessions and throttling move to shared storage. Normal account data persists in MongoDB.

After building the client, run node verify-demo.cjs from Server with the seed environment and Edge installed. This test uses the configured applyiq database, checks its seed before and after, and edits temporary demo copies only. The browser test routes API calls to a local Express instance. It does not test hosted DNS or TLS.
