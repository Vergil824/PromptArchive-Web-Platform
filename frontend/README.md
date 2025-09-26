# PromptArchive Frontend

This is the React + TypeScript + Vite frontend for PromptArchive.

## Tech

- React 19 + Vite 7
- TypeScript 5
- Tailwind CSS v4 + shadcn/ui
- React Router 7
- TanStack Query 5
- Axios

## Getting Started

```bash
cd frontend
npm i
npm run dev
```

The dev server runs at http://127.0.0.1:5173.

### API Base URL

- Default: `/api` (proxied to `http://127.0.0.1:8000` via Vite dev proxy)
- To override, create `.env` in `frontend/`:

```bash
VITE_API_BASE_URL=http://127.0.0.1:8000/api
```

### Auth

- Uses Authorization header with `Bearer <access>` token
- Access/Refresh tokens stored in `localStorage`

### Available Scripts

- `npm run dev` - start dev server
- `npm run build` - typecheck and build
- `npm run preview` - preview production build
- `npm run lint` - lint TypeScript/React files

## Project Structure (selected)

```
src/
  components/
    ui/          # shadcn/ui components
    PostCard.tsx
  lib/
    api.ts       # axios instance with JWT + refresh
    auth.ts      # token storage helpers
    config.ts    # API base URL
    types.ts
  pages/
    Home.tsx
    PostView.tsx
    CreatePost.tsx
    EditPost.tsx
    Login.tsx
    Register.tsx
    ResetPassword.tsx
    Profile.tsx
    AdminPanel.tsx
  App.tsx
  main.tsx
  index.css
```

## Notes

- Ensure Django runs at `http://127.0.0.1:8000` and serves API under `/api/...`.
- CORS: since we proxy `/api` in dev, CORS is usually not required for localhost development.
