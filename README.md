# ShortForm

ShortForm turns long URLs into short links and tracks clicks over time.

## Requirements

- Node.js 24 or later
- PostgreSQL
- Redis
- Docker Desktop (optional)

## Run the backend with Docker

1. Create `backend/.env` with `DATABASE_URL`, `JWT_SECRET`, `BASE_URL`, and `FRONTEND_URL`.
2. Start the backend and Redis:

   ```powershell
   cd backend
   docker compose up --build
   ```

The API runs at `http://localhost:5000`.

## Run the frontend

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Set `VITE_API_URL=http://localhost:5000` in `frontend/.env` for local development.

## Check the frontend

From the `frontend` folder:

```powershell
npm run build
npm run contrast
npm run test:chart
```

## Check both applications

From the repository root in PowerShell

```powershell
npm run build --prefix frontend
npm run lint --prefix frontend
npm test --prefix frontend
npm run contrast --prefix frontend
npm run lint --prefix backend
npm test --prefix backend
```

The lint commands run syntax checks and a small set of debug-statement checks. The contrast script checks the configured token pairs and coral gradient stops.

## Deploy

1. Back up the database. On an existing database with the `urls` table, apply the SQL files in `backend/migrations` in order using your database migration process. Verify the existing table definitions before applying them. The migrations do not create the original application tables.
2. Deploy the backend to Render with `DATABASE_URL`, `REDIS_URL`, `JWT_SECRET`, `BASE_URL`, and `FRONTEND_URL` configured. Set the start command to `npm start` in the backend directory. The `/health` endpoint reports process liveness.
3. Deploy the frontend from the `frontend` directory on Vercel with `VITE_API_URL=/api`. Verify the destinations in `frontend/vercel.json` match the backend URL.
4. Check link creation, redirects and delayed analytics against the deployed services. Verify the database and Redis are connected before relying on click totals.

Keep `.env` files and production secrets private. Never commit them.
