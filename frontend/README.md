# Shortform frontend

React 19, Vite, and Tailwind CSS 4 frontend for the URL shortener API.

## Run it

1. Start the backend from `backend` with `npm run dev` (API: `http://localhost:5050`).
2. From this folder, run `npm install` and `npm run dev`.
3. Set `FRONTEND_URL=http://localhost:5173` in the backend environment so credentialed browser requests are accepted.
4. The frontend uses `/api` by default. Vite proxies it to `http://localhost:5000` in development. Set `BACKEND_PROXY_URL` in `frontend/.env` if your local backend uses another port.

On Vercel, set `VITE_API_URL=/api` and redeploy. The rewrites in `vercel.json` forward requests to the Render backend.

The frontend uses the backend's HTTP-only session cookie. Visitors can create links without an account; link management and analytics require signing in.
