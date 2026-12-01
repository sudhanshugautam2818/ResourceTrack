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

## GitHub preparation

Before creating a first commit, verify the local environment files are ignored and review what Git will include:

```bash
git check-ignore -v backend/.env frontend/.env
git status --short --ignored
```

The checked-in `.env.example` files contain blank secret values. Keep the real `.env` files, credentials, `node_modules`, frontend `dist`, and Maven `target` out of commits. This workspace has not been pushed or deployed.

## Manual browser checks

QR generation, PNG download, scanning, and print preview were manually verified. Responsive checks across device sizes still need a browser pass:

1. Start PostgreSQL, backend, and frontend using the commands above, then sign in.
2. In Safari, check the dashboard and asset table at desktop, tablet, and narrow phone widths. Confirm the table scrolls horizontally and the QR dialog fits the screen.
3. If repeating print preview checks, allow pop-ups for the local development site if Safari blocks the Print button.

Do not commit or push secrets. Review `git status` before creating any commit. This project has not been deployed.
