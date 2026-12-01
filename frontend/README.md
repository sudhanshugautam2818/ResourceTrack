# ResourceTrack frontend

React 19 dashboard built with Vite 8, Tailwind CSS 4, and JavaScript. The frontend talks to the Spring Boot API; it never connects directly to PostgreSQL.

## Run locally

From `frontend/`:

```bash
npm ci
npm run dev
```

Open `http://localhost:5173`. For later starts, `npm run dev` is enough unless `package-lock.json` changes.

The API base URL defaults to `http://127.0.0.1:8080`. To use another local API URL, copy `.env.example` to `.env` and set `VITE_API_BASE_URL`. Only a public API URL belongs in a `VITE_` variable. Never put database, JWT, or account passwords in frontend environment variables.

## Frontend checks

```bash
npm run lint
npm run test:qr
npm run build
```

`test:qr` checks that asset QR codes render as PNG, differ for different asset UUIDs, and encode only the ResourceTrack asset type and UUID.

See the [root README](../README.md) for project setup, API details, roles, and browser testing instructions.
