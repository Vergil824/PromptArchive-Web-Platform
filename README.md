# PromptArchive

A modern full‑stack forum for sharing and comparing LLM prompts and outputs. Built with Django REST Framework (backend) and React + Vite + TypeScript (frontend).

## Project Overview

- **Title**: PromptArchive
- **Objective**: Provide an educational, community‑driven space to post prompts, attach multiple model outputs (with tokens/cost/latency), discuss results, and compare models side‑by‑side.
- **Main Features**:
  - User registration, login (JWT), logout, profile view/update, account deletion
  - Create/edit/delete posts with multiple outputs (text/images) and performance metadata
  - Comments (add/delete) and voting (upvote/downvote)
  - Post list with pagination, search (title/prompt/author), and filtering by models/domains (tags)
  - Admin functions: list users, delete user (and cascade), verify/unverify posts
  - Optional Supabase Storage for image uploads (fallback to local media storage)

---

## Installation Instructions

### Prerequisites

- Python 3.12+
- Node.js 18+ and npm 9+
- PostgreSQL (optional; SQLite is default for local dev)

### 1) Backend Setup (Django)

```bash
# From project root
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt

# Apply migrations
python manage.py migrate

# (Optional) create superuser for admin login
python manage.py createsuperuser

# Initialize permission groups used by the app (Regular Users, Administrators)
python manage.py setup_permission_groups

# Run dev server
python manage.py runserver 0.0.0.0:8000
```

### 2) Frontend Setup (React + Vite)

```bash
cd frontend
npm install

# Start dev server (http://localhost:5173)
npm run dev
```

### 3) Access

- Frontend Dev: http://localhost:5173
- Backend API: http://localhost:8000/api/

> Note: In development, the frontend talks to the backend at http://localhost:8000 and the backend is configured with CORS + credentials for localhost:5173.

---

## Configuration and Environment Setup

> Check the [.env] file

### Backend (Django)

- `SECRET_KEY`: Django secret key
- `DEBUG`: Enable/disable debug mode (`True/False`)
- `ALLOWED_HOSTS`: Comma‑separated hosts allowed to serve the app
- `CORS_ALLOWED_ORIGINS`: Origins allowed for cross‑site requests (include frontend dev URL)
- `CSRF_TRUSTED_ORIGINS`: Trusted origins for CSRF (include frontend dev URL)
- `USE_SUPABASE`: Use Supabase Postgres instead of SQLite (`true/false`)
- `SUPABASE_DB_*`: Database credentials if using Supabase Postgres
- `USE_SUPABASE_STORAGE`: Use Supabase Storage for media (`true/false`)
- `SUPABASE_URL` / `SUPABASE_SERVICE_KEY` / `SUPABASE_STORAGE_BUCKET_NAME`: Supabase Storage configuration
- `PURECHECKER_API_URL` / `PURECHECKER_USERID` / `PURECHECKER_API_TOKEN`: External email validation

JWT lifetimes and throttling are configured in `Elec_website/settings.py`:

- `SIMPLE_JWT.ACCESS_TOKEN_LIFETIME = 15 minutes`
- `SIMPLE_JWT.REFRESH_TOKEN_LIFETIME = 3 days`
- Throttling scopes: `register: 15/hour`, `login: 15/min`

### Frontend (Vite)

- `VITE_API_BASE_URL`: Base URL for the API (e.g. `http://localhost:8000/api` or `/api` in prod behind the same domain)

> The frontend reads this via `frontend/src/lib/config.ts` as `appConfig.apiBaseUrl`.

---

## API Documentation

All endpoints are prefixed with `/api/`. Authentication uses JWT access tokens in the `Authorization: Bearer <access>` header and a refresh token stored in memory and also a `httpOnly` cookie named `refresh_token`.

### Auth & Profile

- `POST /api/user/` — Register

  - Request (JSON):
    ```json
    {
      "username": "alice",
      "email": "alice@example.com",
      "password": "StrongPassw0rd!"
    }
    ```
  - Response (201):
    ```json
    { "access": "<jwt>", "username": "alice", "display_name": null }
    ```
  - Side‑effect: sets `refresh_token` cookie (httpOnly)

- `POST /api/auth/session` — Login

  - Request (JSON):
    ```json
    { "username": "alice", "password": "StrongPassw0rd!" }
    ```
  - Response (200):
    ```json
    { "access": "<jwt>", "username": "alice", "display_name": null }
    ```
  - Side‑effect: sets `refresh_token` cookie

- `DELETE /api/auth/session` — Logout

  - Header: `Authorization: Bearer <access>`
  - Response (200): `{ "detail": "Logged out" }` and clears `refresh_token` cookie

- `POST /api/auth/session/refresh` — Refresh access token

  - Body: `{}` (uses refresh cookie automatically)
  - Response (200): `{ "access": "<new_jwt>" }`

- `GET /api/user/profile` — Get profile (auth required)

  - Response (200):
    ```json
    {
      "username": "alice",
      "display_name": "Alice",
      "is_admin": false,
      "emails": [{ "email": "alice@example.com", "is_verified": true }],
      "date_joined": "..."
    }
    ```

- `PATCH /api/user/profile` — Update profile

  - Request: `{ "display_name": "Alice" }`
  - Response (200): updated profile

- `DELETE /api/user/profile` — Delete account (auth required)
  - Response (200): `{ "detail": "Account deleted" }` (also clears refresh cookie)

### Posts, Tags, Models

- `POST /api/post/` — Create post (auth + `forum.mk_post`)

  - Supports JSON or `multipart/form-data` with files
  - Minimal JSON example:
    ```json
    {
      "title": "Prompt Title",
      "prompt_text": "The prompt...",
      "contents": [
        {
          "type": "text",
          "text_body": "Model output...",
          "model_name": "gpt-4o",
          "tokens_used": 123,
          "cost": 0.005,
          "latency_ms": 820
        }
      ],
      "tags": ["Security", "Python"]
    }
    ```
  - Response (201): created post JSON

- `GET /api/posts/?page=1&search=keyword` — List posts (public, paginated)

  - Response (200):
    ```json
    {
      "next": null,
      "previous": null,
      "count": 1,
      "results": [
        {
          "id": 1,
          "title": "...",
          "score": 3,
          "models": ["gpt-4o"],
          "domains": ["Security"],
          "image_urls": ["..."],
          "user_vote": 0,
          "can_like": true,
          "can_dislike": true
        }
      ]
    }
    ```

- `GET /api/post/<id>/` — Get post detail (public)

  - Response (200): full post including `contents`, `comments`, `score`, `likes_count`, `dislikes_count`, `can_edit/delete/like/dislike`

- `PATCH /api/post/<id>/` — Update post (owner/admin)

  - Supports JSON or `multipart/form-data` (replace images)

- `DELETE /api/post/<post_id>/delete/` — Delete post (owner/admin)

  - Response (200): `{ "detail": "Post deleted successfully." }`

- `GET /api/tags/` — Public tag list (for domain pickers)

- `GET /api/ai-models/` — Public AI models
  - Tries OpenRouter; falls back to local DB cache

### Comments

- `POST /api/post/<post_id>/comments/` — Add comment (auth + permission check)

  - Request: `{ "text": "Nice result!" }`
  - Response (201): created comment

- `DELETE /api/comment/<comment_id>/delete/` — Delete comment (auth; owner/post owner/admin)

### Voting & Verification

- `POST /api/post/<post_id>/upvote` — Like (auth, not own post, has `mk_like_other`)
- `DELETE /api/post/<post_id>/upvote` — Remove like (idempotent)
- `POST /api/post/<post_id>/downvote` — Dislike (auth, not own post, has `mk_dislike_other`)
- `DELETE /api/post/<post_id>/downvote` — Remove dislike (idempotent)
- `POST /api/post/<post_id>/verify` — Toggle verification (admin only)

### Admin

- `GET /api/admin/users/` — List users (admin)

  - Response: `{ "users": [...], "count": N }`

- `DELETE /api/admin/users/<user_id>/delete/` — Delete user + cascade (admin)
  - Response: `{ "detail": "User \"<username>\" and all associated data have been permanently deleted." }`

### Image Upload (Test Utilities)

- `POST /api/test-upload/` — Upload image (auth)

  - `multipart/form-data` with `image`
  - Response (201): `{ "success": true, "filename": "...", "url": "..." }`

- `DELETE /api/test-upload/<filename>/` — Delete image (auth)

### Error Envelope (Standardized)

Errors use a consistent envelope (see `forum/utils.py`):

```json
{
  "error": {
    "code": "AUTH_INVALID_CREDENTIALS",
    "message": "...",
    "fields": {}
  },
  "trace_id": "uuid"
}
```

---

For deeper details, see:

- Backend: `forum/views/*.py`, `forum/serializers.py`, `Elec_website/settings.py`
- Frontend: `frontend/src/lib/api.ts`, `frontend/src/pages/*`, `frontend/src/components/*`
