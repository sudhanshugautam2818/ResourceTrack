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

### Local container image scan

The selected runtime is the maintained [Eclipse Temurin 25 Alpine JRE image](https://hub.docker.com/_/eclipse-temurin), pinned to the Alpine 3.24 tag. The Dockerfile upgrades available Alpine security packages during each build and runs the app as UID 10001. This avoids the Ubuntu `glibc` and `systemd` packages from the earlier runtime; OpenSSL is updated as part of the Alpine upgrade.

On 2026-12-02, OSV-Scanner 2.7.1 scanned the final `linux/arm64` and `linux/amd64` images. Each scan reported **0 known advisory IDs**, including 0 HIGH and 0 CRITICAL findings. The earlier Ubuntu image had OpenSSL, systemd, and glibc advisory findings; those findings are not present in the selected image scan. No findings were suppressed or allowlisted. A separate Java SBOM scan of 126 components also reported no known vulnerabilities.

This is a point-in-time scan, not a guarantee that the image has no security risk. Rebuild and scan again if the Dockerfile or base image changes. No cloud image or hosted runtime has been tested because this project is being kept local for portfolio use.

## Portfolio presentation

ResourceTrack is a personal portfolio project built around a fictional organization, Northstar Studio. It demonstrates a React dashboard connected to a Spring Boot REST API and PostgreSQL. No real organization data or production users are included. This project is documented and tested for local use; it has not been cloud-deployed.

### Resume or portfolio summary

> Built ResourceTrack, a responsive inventory and asset management system using React, Tailwind CSS, Spring Boot, Spring Security, and PostgreSQL. Implemented REST APIs and CRUD workflows for assets, inventory, departments, purchase requests, and maintenance; added JWT authentication, server-side role checks, Flyway migrations, audit logs, and asset QR codes.

Keep claims tied to the code and tests. Do not add user counts, performance numbers, business outcomes, or deployment claims unless you have measured or completed them.

### Screenshots

These screenshots show the local dashboard using only the fictional Northstar Studio records. The desktop, tablet, and mobile images were captured from the running app; the smaller table keeps its own horizontal scroll area on narrow screens.

**Desktop — 1440 px**

![ResourceTrack dashboard at desktop width, showing fictional Northstar Studio records](docs/screenshots/dashboard-desktop.png)

**Tablet — 768 px**

![ResourceTrack dashboard at tablet width, showing fictional Northstar Studio records](docs/screenshots/dashboard-tablet.png)

**Mobile — 390 px**

![ResourceTrack dashboard at mobile width, showing fictional Northstar Studio records](docs/screenshots/dashboard-mobile.png)

To capture updated images on macOS, start the app with the local commands above, sign in using your own local Admin account, set the browser zoom to 100%, then press **Command+Shift+4** and drag over the browser. Keep only fictional records visible; never include passwords, tokens, real people, or private account details. Save images in `docs/screenshots/` and update the links above.

QR generation, PNG download, scanning, and print preview were manually verified. Safari responsive layout, navigation, forms, and dashboard checks passed at 1440 px, 768 px, and 390 px. Recheck screenshots after any UI changes.

## Interview practice

**1. What problem does ResourceTrack solve?**
It gives a fictional organization one place to track assets, stock, departments, purchase requests, and maintenance work.

**2. How does a dashboard action reach the database?**
React sends an HTTP request to a Spring controller. The service applies rules, the repository uses JPA, and PostgreSQL stores the data.

**3. Why use DTOs?**
DTOs define which fields the API accepts and returns. They also let the backend validate input without exposing database entities directly.

**4. How is access controlled?**
Spring Security checks the signed JWT and the user role on the server. The React UI can hide buttons, but the server makes the permission decision.

**5. How are passwords stored?**
The backend stores BCrypt password hashes. It never stores or returns a user's original password.

**6. What happens when a user signs out?**
The frontend asks the API to revoke the current token. The token is held in browser memory, so a page reload requires signing in again.

**7. Why use Flyway?**
Flyway applies numbered SQL migrations in order and records which ones have run. Hibernate validates the schema instead of creating production tables automatically.

**8. How do the tests use a database without changing local data?**
Automated API tests use an in-memory H2 database. They do not need the developer's PostgreSQL service.

**9. What information is inside an asset QR code?**
It contains the asset UUID only. It does not contain a password, JWT, database credential, or other account secret.

**10. How are frontend secrets kept private?**
The browser receives only the API URL. Database credentials and the JWT signing key belong in the backend's ignored local `.env` file, never in React code.

**11. What does the health endpoint check?**
`GET /healthz` runs a small database query. It returns `UP` when the API can reach PostgreSQL and HTTP 503 when the database is unavailable.

**12. What would you improve next?**
I would add automated browser tests and more monitoring after agreeing on the requirements. I would keep deployment separate until the hosting and security requirements are clear.

## Repository privacy and secret review

The GitHub repository is currently private. This project has not been deployed. Before choosing to make the repository public, review the complete commit history as well as the current changes. `.env`, build output, dependency folders, and local secret files are excluded by `.gitignore`; the checked-in `.env.example` files contain blank values only.

On December 2, 2026, a local pattern-based check reviewed all 3 Git commits and tracked files for private keys, common GitHub/AWS tokens, JWT-shaped strings, credential-bearing URLs, and non-empty assignments to common secret variables. It found 0 matches. `backend/.env` is ignored and not tracked. Gitleaks, TruffleHog, and detect-secrets were not installed, so this was not a dedicated secret-scanner result; run a dedicated scanner and review findings before making the repository public. The screenshot files were also checked visually and show only fictional sample records.

Local checks used for this review:

```bash
git status --short --ignored
git check-ignore -v backend/.env frontend/.env
git diff --check
```

Also inspect screenshots, documentation examples, and every tracked file for credentials before publishing. A `.gitignore` rule does not remove a secret that was committed earlier. Do not paste secret values into GitHub issues, chat, screenshots, or a portfolio page. Repository visibility has not been changed.

## Project limitations

- Local app use requires PostgreSQL and private values in `backend/.env`; the frontend does not contain the database credentials.
- Backend automated tests use H2. Manual PostgreSQL integration was tested with an isolated, temporary database.
- Demo data represents only the fictional Northstar Studio organization.
- No cloud service or production deployment is part of this portfolio project.
