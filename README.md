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

Keep `.env` files and production secrets private. Never commit them.
