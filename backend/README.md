# ResourceTrack backend

Spring Boot 4.2 REST API for the fictional **Northstar Studio** workspace.

## Requirements

- Java 25 (the current project JDK)
- Apache Maven 3.10 or newer (used for this project)
- PostgreSQL 18.7 is used for local development.

## Run the tests

From this directory, run:

```bash
mvn test
```

The tests use an in-memory H2 database. H2 exists only in the test scope; it is not the application's production database.

## Run the API

The local `backend/.env` file contains the database password, JWT signing key, and first-admin settings. It is excluded from Git and has owner-only file permissions. Never copy these values into source code, chat, the frontend, or Git. `.env.example` contains blank placeholders only.

In Terminal, from this folder, run:

```bash
export JAVA_HOME=$(/usr/libexec/java_home -v 25)
set -a
source .env
set +a
mvn spring-boot:run
```

`export JAVA_HOME=...` selects the Java 25 installation. `source .env` loads the local values, and `set -a` makes them available to Spring Boot as environment variables. The API listens on port `8080`.

On first start, Flyway runs numbered SQL files in `src/main/resources/db/migration`. V1 creates resource tables, V2 inserts fictional Northstar Studio demo records, V3 adds user accounts and revoked-token storage, and V4 adds audit history. These migrations preserve existing resource rows. Flyway records applied versions in `flyway_schema_history`, so applied migrations are not repeated. Hibernate checks that the Java entities match the migrated schema.

Set a unique `JWT_SECRET` (at least 32 random bytes, base64 encoded) and choose `BOOTSTRAP_ADMIN_USERNAME` plus a unique password of 12 or more characters and no more than 72 UTF-8 bytes before the first start. This upper limit matches BCrypt's supported input size. If no administrator exists, the application hashes that password with BCrypt and creates the first Admin account. Once an Admin exists, changing those environment values does not change the saved account. Keep `.env` private. There is no default or hardcoded account.

The browser shows a sign-in page. Access tokens are short-lived (20 minutes by default), held in memory by the frontend, and sent as Bearer tokens. Sign out revokes the token in PostgreSQL. If the page reloads, sign in again. Passwords are never sent back in responses. Signed-in users can change their password through `PUT /api/auth/password`; passwords must be at least 12 characters and no more than 72 UTF-8 bytes for BCrypt.

Roles are enforced by Spring Security on the server. Admins can create, edit, and delete all resources. Employees can view resources and submit purchase requests or maintenance reports, but cannot edit or delete resources or approve requests. On employee submissions, the server forces request status to Pending and maintenance status to Open, and takes the submitter name from the authenticated account. An Admin can provision an account using `POST /api/auth/users` with a JSON body such as `{"username":"employee-name","password":"a-unique-password-of-at-least-12-chars","role":"EMPLOYEE"}`; protect the password and send the request with an Admin Bearer token.

To inspect the database tables, open another Terminal window and run:

```bash
psql -h 127.0.0.1 -U resourcetrack_app -d resourcetrack -c '\dt'
```

PostgreSQL will prompt for a password if host authentication requires it. Never paste the password into a command that gets saved in shell history.

## API routes

Each resource supports `GET /api/{resource}`, `GET /api/{resource}/{id}`, `POST /api/{resource}`, `PUT /api/{resource}/{id}`, and `DELETE /api/{resource}/{id}`.

| Resource | Route | Example fields |
|---|---|---|
| Assets | `/api/assets` | `assetTag`, `name`, `category`, `status` |
| Inventory | `/api/inventory` | `sku`, `name`, `quantityOnHand`, `reorderLevel` |
| Departments | `/api/departments` | `name`, `code`, `location` |
| Purchase requests | `/api/requests` | `requestNumber`, `itemName`, `quantity`, `status` |
| Maintenance | `/api/maintenance` | `ticketNumber`, `assetId`, `issue`, `status` |
| Audit history | `/api/audit-logs` | Admin-only recent change events |

| Authentication | Route | Purpose |
|---|---|---|
| Login | `POST /api/auth/login` | Verify username/password and issue a short-lived token |
| Current user | `GET /api/auth/me` | Return the signed-in account and role |
| Create account | `POST /api/auth/users` | Admin-only account provisioning |
| Logout | `POST /api/auth/logout` | Revoke the current token |
| Change password | `PUT /api/auth/password` | Verify current password and save a new BCrypt hash |

## Layers

- **Controller** receives HTTP requests and returns HTTP responses.
- **DTO** (Data Transfer Object) defines the JSON shape and validates incoming values.
- **Service** applies business rules and coordinates work.
- **Repository** reads and writes entities through Spring Data JPA.
- **Entity** maps a Java class to a PostgreSQL table.
- **ApiExceptionHandler** converts validation, missing-record and duplicate-record problems into consistent JSON errors.

The app role is separate from the macOS account and does not have superuser, role-management, or database-creation privileges. The database itself is owned by that app role so it can use its schema for application migrations.
