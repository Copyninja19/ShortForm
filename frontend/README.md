# Shortform frontend

React 19, Vite, and Tailwind CSS 4 frontend for the URL shortener API.

## Run it

1. Start the backend from `backend` with `npm run dev` (API: `http://localhost:5050`).
2. From this folder, run `npm install` and `npm run dev`.
3. Set `FRONTEND_URL=http://localhost:5173` in the backend environment so credentialed browser requests are accepted.
4. If your API uses another origin, set `VITE_API_URL=http://your-api-origin` in a frontend `.env` file. The default is `http://localhost:5050`.

The frontend uses the backend's HTTP-only session cookie. Visitors can create links without an account; link management and analytics require signing in.
