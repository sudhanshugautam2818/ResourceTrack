# ResourceTrack

ResourceTrack is a local-first inventory and asset management application for the fictional **Northstar Studio** organization. It combines a responsive React dashboard with a Java REST API and PostgreSQL persistence.

## Features

- Asset management with live dashboard totals, search, status filters, and CRUD actions.
- Unique per-asset QR codes with view, PNG download, and print options. QR payloads contain only the database UUID.
- Inventory items with reorder thresholds and low-stock reporting.
- Department, purchase request, and maintenance record management.
- Purchase request statuses for Admin review: Pending, Approved, and Rejected.
- Reports view with asset, request, maintenance, and low-stock summaries.
- Admin-only audit history for successful resource changes.
- JWT sign-in/sign-out, BCrypt password hashes, and server-enforced Admin/Employee roles.
- Account password changes from the Settings screen.
- Responsive desktop, tablet, and mobile layouts.

## Technology

| Area | Technology |
|---|---|
| Frontend | React 19, JavaScript, Vite 8, Tailwind CSS 4, `qrcode` 1.5.4 |
| Backend | Java 25, Spring Boot 4.2, Spring Security, Maven |
| Authentication | Signed JWT access tokens, BCrypt password hashing |
| Database | PostgreSQL 18, Flyway migrations |
| Tests | JUnit, Spring MockMvc, H2 test database, Oxlint |

## Architecture

```text
ResourceTrack/
├── README.md, .gitignore
├── frontend/
│   ├── src/App.jsx, api/, components/, utils/assetQr.js
│   ├── scripts/verify-qr.mjs
│   └── package.json, package-lock.json, vite.config.js
└── backend/
    ├── src/main/java/com/resourcetrack/
    │   ├── auth/, config/, common/, audit/
    │   └── asset/, inventory/, department/, request/, maintenance/
    ├── src/main/resources/db/migration/ (V1–V4)
    ├── src/test/java/ (API and security integration tests)
    └── pom.xml, .env.example
```

The browser sends JSON requests to the Spring Boot API. Spring Security checks the Bearer token and role before a controller runs. Controllers validate DTOs, services apply business rules and write audit events, and repositories persist entities through JPA. Flyway owns schema changes; Hibernate validates the resulting schema at startup. Asset QR codes are generated in the browser from the asset UUID only; they do not call the API or include account credentials.

## Roles

| Action | Admin | Employee |
|---|---:|---:|
| View assets and workspace records | Yes | Yes |
| Create, edit, or delete assets, inventory, departments | Yes | No |
| Submit purchase requests and maintenance reports | Yes | Yes |
| Edit, approve, or delete requests and maintenance records | Yes | No |
| View audit logs | Yes | No |
| Provision users through the API | Yes | No |

Permissions are enforced by Spring Security on the backend. Hiding a button in React is only a user-interface aid; the API remains the authority.

## macOS setup

### Requirements

Recommended compatible versions used by this project:

- Java 25
- Maven 3.10 or newer
- Node.js 24 LTS and npm 11
- PostgreSQL 18

Check what is installed:

```bash
java --version
mvn --version
node --version
npm --version
psql --version
```

If needed, install them with Homebrew:

```bash
brew install openjdk@25 maven node@24 postgresql@18
```

Select Java 25 for this Terminal session:

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 25)
```

### PostgreSQL and local environment

Start PostgreSQL if it is not already running:

```bash
brew services start postgresql@18
```

For a fresh local setup, create the dedicated app role and database. PostgreSQL prompts for the role password; choose a unique value and keep it private.

```bash
createuser --pwprompt resourcetrack_app
createdb --owner=resourcetrack_app resourcetrack
```

Create the local environment file and restrict its permissions:

```bash
cp backend/.env.example backend/.env
chmod 600 backend/.env
```

Edit `backend/.env` locally and set `DB_PASSWORD`, `JWT_SECRET`, `BOOTSTRAP_ADMIN_USERNAME`, and `BOOTSTRAP_ADMIN_PASSWORD`. Generate a unique JWT key with `openssl rand -base64 48`. Use a unique Admin password of at least 12 characters and no more than 72 UTF-8 bytes (BCrypt's supported limit). The first Admin is created only when the database has no Admin account; later changes to bootstrap settings do not reset an existing account. The actual `.env` file is ignored by Git. Never copy its values into source code or the frontend.

On startup, Flyway applies pending migrations. V1 creates resource tables, V2 inserts fictional Northstar Studio examples, V3 adds account/token tables, and V4 adds audit history. These migrations add schema objects and preserve existing resource rows.

### Start the complete application

Open **Terminal tab 1** for Spring Boot:

```bash
cd ~/Desktop/ResourceTrack/backend
export JAVA_HOME=$(/usr/libexec/java_home -v 25)
set -a
source .env
set +a
mvn spring-boot:run
```

The REST API listens on `http://localhost:8080`.

Open **Terminal tab 2** for React:

```bash
cd ~/Desktop/ResourceTrack/frontend
npm ci
npm run dev
```

Open `http://localhost:5173` and sign in with the Admin account configured on first startup.

### Stop the application

In the backend and frontend terminal tabs, press **Control+C** to stop each app. PostgreSQL can remain running. To also stop its Homebrew service:

```bash
brew services stop postgresql@18
```

To start again, start PostgreSQL if needed and repeat the two terminal commands above. Run `npm ci` only for the first setup or after changing the frontend lockfile; normal starts only need `npm run dev`.

## API overview

| Resource | Base route |
|---|---|
| Authentication and account provisioning | `/api/auth` |
| Assets | `/api/assets` |
| Inventory | `/api/inventory` |
| Departments | `/api/departments` |
| Purchase requests | `/api/requests` |
| Maintenance | `/api/maintenance` |
| Audit logs (Admin only) | `/api/audit-logs` |

Resource routes support `GET` list/detail, `POST` create, `PUT` update, and `DELETE`. Incoming request DTOs are validated and API errors use JSON responses.

An Admin creates an Employee account with `POST /api/auth/users`, authenticated with an Admin Bearer token:

```json
{
  "username": "employee-name",
  "password": "choose-a-unique-password-of-at-least-12-chars",
  "role": "EMPLOYEE"
}
```

Login is `POST /api/auth/login`; `GET /api/auth/me` returns the current user and role; `POST /api/auth/logout` revokes the current token. Tokens last 20 minutes by default and are held in browser memory. Users can update their password in Settings or through `PUT /api/auth/password` with the current and new password.

## Run checks

Frontend production build and lint:

```bash
cd frontend
npm run build
npm run lint
npm run test:qr
```

Install frontend dependencies from `package-lock.json` with `npm ci`. The QR code generator is the `qrcode` package; no backend or database dependency was added for QR support. `npm run test:qr` checks PNG generation, per-asset uniqueness, and the QR payload's allowed fields.

Backend tests use H2 and do not require PostgreSQL:

```bash
cd backend
export JAVA_HOME=$(/usr/libexec/java_home -v 25)
mvn test
```

## Security and data

- PostgreSQL, JWT, and bootstrap Admin credentials belong only in `backend/.env`.
- `.env` files, build output, dependency folders, and local secrets are excluded by the root `.gitignore`.
- Passwords are stored as BCrypt hashes; JWT signing keys and database passwords are never sent to the React application.
- PostgreSQL is configured for SCRAM password authentication on local TCP connections.
- QR images encode only `{"type":"resourcetrack.asset","id":"<asset UUID>"}`. Asset name, serial number, password, JWT, and database credentials are excluded.
- All sample organization data is fictional.

### Container image scan and open security items

The selected runtime is the maintained [Eclipse Temurin 25 Alpine JRE image](https://hub.docker.com/_/eclipse-temurin), pinned to the Alpine 3.24 tag. The Dockerfile upgrades available Alpine security packages during each build and runs the app as UID 10001. This avoids the Ubuntu `glibc` and `systemd` packages from the earlier runtime; OpenSSL is updated as part of the Alpine upgrade.

On 2026-12-02, OSV-Scanner 2.7.1 scanned the final `linux/arm64` and `linux/amd64` images. Each scan reported **0 known advisory IDs**, including 0 HIGH and 0 CRITICAL findings. The earlier Ubuntu image had OpenSSL, systemd, and glibc advisory findings; those findings are not present in the selected image scan. No findings were suppressed or allowlisted. A separate Java SBOM scan of 126 components also reported no known vulnerabilities.

This is a point-in-time scan, not a guarantee that the image has no security risk. Rebuild and scan again before each release, and scan the image produced by the hosting provider. Hosted deployment and provider-specific runtime validation have not been performed. Do not deploy if a later scan reports unresolved HIGH or CRITICAL findings without an explicit security review and documented mitigation.

## GitHub preparation

Before creating a first commit, verify the local environment files are ignored and review what Git will include:

```bash
git check-ignore -v backend/.env frontend/.env
git status --short --ignored
```

The checked-in `.env.example` files contain blank secret values. Keep the real `.env` files, credentials, `node_modules`, frontend `dist`, and Maven `target` out of commits. The repository is prepared locally; hosted deployment is a separate manual step.

## Browser checks

QR generation, PNG download, scanning, and print preview were manually verified. Safari responsive layout, navigation, forms, and dashboard checks also passed at desktop (1440px), tablet (768px), and mobile (390px) widths. To repeat print preview locally, allow pop-ups for the development site if Safari blocks the Print button.

Do not commit or push secrets. Review `git status` before creating any commit. This project has not been deployed.

## Free-tier portfolio deployment preparation

Deployment files are prepared for Vercel (React/Vite), Render (Spring Boot Docker service), and Neon (PostgreSQL). This repository does not create hosted resources. The Render Blueprint uses the free plan and `autoDeploy: false`; its `/healthz` readiness check verifies database connectivity. Choose a manual deploy only after reviewing the settings. Existing local development continues to use `backend/.env` and the Vite development fallback.

1. Create a Neon PostgreSQL project and database. Copy its direct connection hostname, database name, and role username. In Render, set `DB_URL` to `jdbc:postgresql://<neon-host>/<database>?sslmode=require`, and set `DB_USERNAME` and `DB_PASSWORD` separately. Keep these values only in Render's private environment settings. A direct endpoint is used because Flyway applies schema migrations during backend startup.
2. In Render, create a Blueprint from this repository and review `render.yaml`. Confirm `resourcetrack-api` is on the Free plan. Enter a unique `JWT_SECRET` (at least 32 random bytes; generate one locally with `openssl rand -base64 48`), and unique initial Admin username/password. The bootstrap credentials are only used when the database has no Admin. Render supplies `PORT`; do not hardcode it. Never put secret values in YAML, Git, Vercel settings, or shell commands saved in history.
3. Create a Vercel project with the `frontend` directory as the project root. Vercel detects Vite automatically; use `npm ci` to install, `npm run build` as the build command, and `dist` as the output directory. Set `VITE_API_BASE_URL` to the HTTPS URL assigned to the Render service (for example, `https://<render-service>.onrender.com`) in Production, then manually deploy the frontend. Configure Preview builds only if you also intend to allow their exact site origin in backend CORS.
4. Once Vercel shows the exact production site URL, set Render's `CORS_ALLOWED_ORIGINS` to that origin (for example, `https://<your-project>.vercel.app`, without a path or trailing slash). Add multiple comma-separated origins only for stable domains you intend to allow; avoid broad wildcard CORS. Manually redeploy the Render service after changing environment values, then test login and API requests from the deployed site.

Render's free service can sleep when idle, so its first request may be delayed. HTTPS terminates at the Vercel/Render edges; Spring is configured to honor Render's forwarded HTTPS headers. Existing Flyway migrations run against Neon on startup, including the fictional Northstar Studio sample rows from V2. Use a fresh portfolio database and fictional data only. There is no default Admin account; configure the first Admin through Render's private environment settings.

To locally build the same backend Docker image used by Render, run this from the repository root:

```bash
docker build -f backend/Dockerfile -t resourcetrack-api:local .
```

For a local Docker run, create and secure `backend/.env` as described above, then set `DB_URL` in that file to `jdbc:postgresql://host.docker.internal:5432/resourcetrack` if PostgreSQL is running directly on your Mac. Point it only at a disposable/test database if you are testing container behavior. Then run:

```bash
docker run --rm --name resourcetrack-api \
  --env-file backend/.env \
  -e PORT=10000 \
  -p 10000:10000 \
  resourcetrack-api:local
```

The API is available at `http://localhost:10000`; `GET /healthz` returns `UP` only while the database connection works and returns HTTP 503 when it is down. Stop the container with **Control+C**. The command does not create or remove a database and does not persist database data inside Docker.
