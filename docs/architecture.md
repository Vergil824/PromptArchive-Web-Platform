# PromptArchive – Full‑Stack Architecture

> System Architect: ELEC3609 Group 5  
> Date: September 2025

## 1) Architecture Summary
- **Frontend:** React + TypeScript + Tailwind + shadcn/ui
- **Backend:** Django + Django REST Framework (DRF)
- **Auth:** JWT (access + refresh), role-based permissions (User, Admin)
- **DB:** PostgreSQL (prod) / SQLite (dev)
- **Storage:** S3-compatible (AWS S3/MinIO) for screenshots & attachments
- **External API:** SweepMails (email validation during signup)
- **CI/CD:** GitHub Actions → Docker images → AWS (ECS Fargate) + RDS + S3 + CloudFront
- **Observability:** Django logging → CloudWatch, request tracing ID, structured logs, health endpoints

---

## 2) System Context & Component Diagram
```mermaid
C4Context
title PromptArchive Context
Person(user, "User")
Person(admin, "Admin")
System(archive, "PromptArchive", "LLM comparison forum")
System_Ext(sweep, "SweepMails API", "Email validation")
System_Ext(cdn, "CloudFront CDN", "Static/Media delivery")
System_Ext(s3, "S3 Bucket", "Screenshots/Uploads")
System_Ext(mail, "SMTP/Email Service", "Password reset emails")

Rel(user, archive, "Uses via Web UI")
Rel(admin, archive, "Moderation & Verification")
Rel(archive, sweep, "Validate email on signup, server→server")
Rel(archive, s3, "Store/retrieve media")
Rel(archive, cdn, "Serve static/media via CDN")
Rel(archive, mail, "Send transactional emails")
```

**Runtime topology (prod)**
```mermaid
flowchart LR
subgraph Client
  A[Browser]
end
A --> CF[CloudFront]
CF --> Nginx[Nginx / ALB]
Nginx --> BE[Gunicorn+Django/DRF in ECS]
BE <-->|SQL| DB[(RDS Postgres)]
BE <-->|S3 API| S3[(S3 Bucket)]
BE --> EXT[Email Validation API]
```

---

## 3) Backend Architecture (Django/DRF)
### 3.1 Apps (modular)
- **accounts**: Account, Email, JWT auth, permissions, profile, password reset
- **posts**: Post, PostContent, Tag, PostTags; CRUD, side‑by‑side rendering data
- **community**: Comment, Vote (up/down), sort & ranking logic
- **moderation**: Admin actions, verification badge, audit logs
- **search**: Title/keyword search, tag filtering
- **core**: shared utilities, pagination, error responses, healthcheck

### 3.2 Data Models (aligns with report ≥6 tables)
- **Account**(id, username, display_name, password_hash, role, created_at)
- **Email**(email [PK], account_id [FK], is_verified, created_at)
- **Post**(id, owner_id [FK], title, prompt_text, created_at, updated_at)
- **PostContent**(id, post_id [FK], content_type {text|image|link}, text_body?, image_key?, share_link?, model_name, model_version, tokens_used, cost, latency_ms)
- **Tag**(id, name, type {model|domain})
- **PostTags**(id, post_id [FK], tag_id [FK])
- **Comment**(id, post_id [FK], author_id [FK], body, created_at, updated_at)
- **Vote**(id, post_id [FK], voter_id [FK], value {+1|-1}, created_at)  
  *(Vote is stored separately to enforce 1 vote/user/post and support edits)*

**Indexes**
- posts(title), posts(created_at DESC)
- postcontent(post_id), tag(name UNIQUE), posttags(post_id, tag_id UNIQUE)
- comment(post_id, created_at), vote(post_id, voter_id UNIQUE)

### 3.3 DRF ViewSets & Endpoints (high-level)
**Auth / Accounts**
- `POST /api/auth/register` → {username,email,password} (+ server-side SweepMails check)
- `POST /api/auth/login` → JWT {access, refresh}
- `POST /api/auth/refresh` → new access
- `POST /api/auth/logout` → blacklist refresh (optional)
- `GET /api/me` / `PATCH /api/me` → profile, change email/display_name
- `POST /api/auth/password-reset/request` → email
- `POST /api/auth/password-reset/confirm` → token, new_password

**Posts & Content**
- `GET /api/posts` → list with sort (votes|recency) + filters (tag=model/domain)
- `POST /api/posts` → create (title, prompt_text, tags[], contents[])
- `GET /api/posts/{id}` → details (includes joined contents, tags, score, comments_count)
- `PATCH /api/posts/{id}` → owner/admin only
- `DELETE /api/posts/{id}` → owner/admin only
- `POST /api/uploads` → pre-signed S3 upload; returns key/url

**Comments**
- `GET /api/posts/{id}/comments`
- `POST /api/posts/{id}/comments`
- `PATCH /api/comments/{id}` (owner/admin)
- `DELETE /api/comments/{id}` (owner/admin)

**Votes**
- `POST /api/posts/{id}/vote` → {value: +1|-1}
- `DELETE /api/posts/{id}/vote` → remove user vote

**Tags & Search**
- `GET /api/tags?type=model|domain` → autocomplete
- `GET /api/search?q=...` → title/keyword search (ILIKE, trigram optional)

**Moderation**
- `POST /api/moderation/posts/{id}/verify` → Admin only (toggle)
- `DELETE /api/moderation/posts/{id}` → remove post + cascade
- `DELETE /api/moderation/comments/{id}` → remove comment
- `GET /api/audit` → admin audit trail (optional)

### 3.4 Serializers (selected)
- AccountSerializer (safe fields only)
- PostSerializer (write)
- PostDetailSerializer (read; nested contents, tags, score)
- CommentSerializer
- VoteSerializer
- TagSerializer

### 3.5 Permissions
- **IsAuthenticated** for write operations; **IsOwnerOrAdmin** for edit/delete
- **IsAdmin** for moderation and verification endpoints
- Anonymous read-only for listings & details

### 3.6 Validation & Business Rules
- Required fields on post creation: title, prompt_text, ≥1 PostContent
- PostContent metadata constraints: model_name, model_version; numbers non-negative
- Share-link format validation for verification eligibility
- One active vote per (user, post)

### 3.7 Security Controls (meets rubric: baseline + 2 simple + 1 advanced)
- **Baseline:** Username/email + password (strong hash via PBKDF2/Argon2)
- **Simple #1:** Email syntax + SweepMails validation on signup (server-side)
- **Simple #2:** Rate limiting (DRF throttle) on login/reset endpoints
- **Advanced:** JWT with short‑lived access + refresh rotation + optional IP/device claim; HTTP‑only cookies; CSRF protection for cookie mode
- Input sanitisation (bleach) for comment/body; file type/size checks for uploads
- HTTPS everywhere; secure headers (CSP, HSTS via Nginx)

### 3.8 Error Handling
Standard error envelope:
```json
{ "error": { "code": "VALIDATION_ERROR", "message": "...", "fields": {"title":"required"} }, "trace_id": "uuid" }
```

### 3.9 Testing Strategy (backend)
- Unit tests: models (constraints), serializers, permissions
- API tests: happy paths + edge cases (auth failures, invalid metadata)
- Property tests for vote idempotency
- Test data factories (factory_boy)

---

## 4) Frontend Architecture (React/TS)
### 4.1 Project Structure
```
src/
  app/            # routing, providers
  pages/
    Home.tsx     # listings, sort & filters
    PostView.tsx # details, side-by-side outputs
    CreatePost.tsx
    EditPost.tsx
    Login.tsx / Register.tsx / ResetPassword.tsx
    Profile.tsx
    AdminPanel.tsx
  components/
    PostCard.tsx, VoteButton.tsx, TagPicker.tsx, ContentViewer.tsx
    CommentThread.tsx, VerifiedBadge.tsx, Uploader.tsx
  lib/
    api.ts       # fetch wrappers, axios/fetch with interceptors
    auth.ts      # JWT handling, refresh flow
    store/       # tanstack-query or zustand for local state
  styles/
  tests/
```

### 4.2 State & Data Fetching
- **TanStack Query** for server state (caching, retries, mutations)
- Optimistic update for votes, comments
- URL params drive sorting and filters

### 4.3 UI/UX Principles
- Side-by-side **ContentViewer** supports text, image (S3 URL), link preview
- Responsive grid; keyboard focus states; skip links; color contrast checks
- AJAX everywhere for snappy UX (create/edit post, vote, comment)

### 4.4 Frontend Testing
- Unit tests (Vitest/Jest) for components
- Integration tests with MSW (mock API)
- E2E (Cypress) smoke flows: register → create post → vote → search → verify (admin)

---

## 5) DevOps & Deployment
### 5.1 Environments
- **Local:** Docker Compose (web, api, db, minio)
- **Staging:** ECS Fargate, RDS (t3), S3, CloudFront, SES/SMTP sandbox
- **Prod:** ECS Fargate (2+ tasks), RDS Multi‑AZ, S3, CloudFront, SES/SMTP

### 5.2 CI/CD (GitHub Actions)
- Lint & test on PRs (backend + frontend)
- Build Docker images; push to ECR
- Migrate DB on deploy; collectstatic; invalidate CloudFront

### 5.3 Observability
- Healthchecks: `/healthz`, `/readiness`
- Structured logs (JSON) with `trace_id`
- Error aggregation (Sentry optional)
- Metrics: request latency, error rates, top queries

---

## 6) Sequence Diagrams (key flows)
**Signup with email validation**
```mermaid
sequenceDiagram
participant U as User
participant FE as Frontend
participant API as Django/DRF
participant V as SweepMails
U->>FE: Submit signup form
FE->>API: POST /auth/register
API->>V: Validate email
V-->>API: valid:true
API-->>FE: 201 Created {tokens}
FE-->>U: Signed in
```

**Create Post (with S3 upload)**
```mermaid
sequenceDiagram
U->>FE: Add title, prompt, outputs
FE->>API: POST /uploads (get pre-signed)
API-->>FE: {url, key}
FE->>S3: PUT file to pre-signed URL
FE->>API: POST /posts {title,prompt,contents[keys,...]}
API-->>FE: 201 Created {post}
```

**Vote & Re-rank**
```mermaid
sequenceDiagram
U->>FE: Click upvote
FE->>API: POST /posts/{id}/vote {+1}
API->>DB: upsert vote, recompute score
API-->>FE: 200 OK (score)
FE-->>U: Optimistic UI update
```

---

## 7) API Contracts
### /post
Handles everything to do with showing a specific, single post
#### /post/<post_id>
post_id is the id field of the Post entity (FR-2.2.4, FR-2.6.1)

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| GET | retrieves the post content associated with the given post_id. <br> <br> Comments attached to this page are also delivered in the returned payload; May need pagination using AJAX | 201: Given when the post is successfully liked <br> <br> 404: Given when the given post ID is invalid/doesn’t exist |
| DELETE | removes the post associated with the given post_id. <br> (@login_required) | 205: Given when the post is successfully deleted. <br> <br> 401: Given when the session is not logged in nor has the authorization to delete this post |


#### /post/<post_id>/edit
Endpoint to handle editing posts (FR-2.2.3)

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
POST | retrieves the post content associated with the given post_id <br> <br> Comments attached to this page are also delivered in the returned payload; May need pagination using AJAX | 201: Given when the post is successfully liked <br> <br> 404: Given when the given post ID is invalid/doesn’t exist
DELETE | Removes the given account’s dislike to the given post. <br> An account can only un-like one dislike provided they have previously liked it (@login_required) | 201: Given when the post is successfully un-liked <br> <br> 401: Given when the session is not logged in nor has the authorization to un-like this post

#### /post/{post_id}/vote/like
Handles likes for the given post (FR-2.4.1)
| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| POST | Adds the given account’s like to the given post. <br> An account can only add one like to each post (@login_required) | 201: Given when the post is successfully liked <br> <br> 401: Given when the session is not logged in nor has the authorization to like this post
DELETE | Removes the given account’s dislike to the given post. An account can only un-like one dislike provided they have previously liked it (@login_required)| 201: Given when the post is successfully un-liked<br><br>401: Given when the session is not logged in nor has the authorization to un-like this post

#### /post/<post_id>/vote/dislike
Handles dislikes for the given post (FR-2.4.1)
| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| POST | Adds the given account’s dislike to the given post. <br>An account can only add one dislike to each post (@login_required) | 201: Given when the post is successfully disliked<br><br>401: Given when the session is not logged in nor has the authorization to dislike this post
DELETE|Removes the given account’s dislike to the given post.<br>An account can only un-dislike one dislike provided they have previously disliked it (@login_required)| 201: Given when the post is successfully un-disliked<br><br>401: Given when the session is not logged in nor has the authorization to un-dislike this post

#### /post/<post_id>/comments
Handles creating comments under the given post. Comments are shown via AJAX so this just serves as an endpoint to create comments

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
POST | Creates a comment under the given post using a provided form (@login_required) (FR-2.3.1) | 201: Given when the comment is successfully created<br><br>400: Given when the comment form has invalid data in it (missing or otherwise)<br><br>401: Given when the session is not logged in nor does it have authorization to create a comment

#### /post/<post_id>/comments/<comment_id>
References a specific comment for precise manipulation
| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| POST|Edits the given comment using the form provided when prompted. (@login_required) (FR-2.3.2)| 201: Given when the post is successfully created<br><br>400: Given when the post form has invalid data in it (missing or otherwise)<br><br>401: Given when the session is not logged in nor does it have authorization to edit this comment
DELETE|Removes the given comment. Can only be used if an authenticated user has permission to delete the given comment (@login_required) (FR-2.3.2, FR-2.6.1)|205: When the comment is successfully deleted. Resets the presentation of the page when the client receives this request<br><br>401: Given when the session is not logged in nor does it have authorization to delete this comment

#### /post/create
Endpoint to handle creating a new post. Displays a form to specify the contents of the post

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
| POST | Upload the contents of the form to the backend (@login_required)<br><br>User is provided using the session_id contained in the user’s cookie; no session that hasn’t been logged in can successfully post the contents of the form<br><br>The form contains the title (required), body; every other field (votes, creator, etc.) are filled in automatically by the system|201: Given when the post is successfully created<br><br>400: Given when the post form has invalid data in it (missing or otherwise)<br><br>401: Given when the session is not logged in nor does it have authorization to create posts

### /profile
#### /profile/<account_id>
Identifies a specific user’s account. Most of these operations are locked to a User that a session is associated with

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
GET|Retrieves the user’s information. Can be used by any session|200: If the account ID is valid and exists in data<br><br>400: If the account ID is invalid<br><br>404: If the account ID does not exist in the data
POST|Updates the given account with the form’s information. Can only be accepted if the session is logged in and has privileges to modify this profile. (@login_requred)|205: When the account is successfully updated. 205 also requests the client reset its view on receiving<br><br>401: If the user is not logged in nor has permission to modify this account
DELETE|Removes the given account from the system. Can only be used if the account associated with this session has permission to do so. (@login_required)|200: When the account is successfully deleted. Will log out the session.<br><br>401: If the user is not logged in nor has permission to delete this account


#### /profile/create
Handles creating new accounts. 
| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
POST| Registers a new account. Page that invokes this route uses a form with the required info:<br> - Username <br> - Password (Transmitted as plaintext)<br> - Email|201: If the username is valid, email is available (or security questions are provided) <br><br>400: If any data is missing in the form or the username is invalid<br><br>503: If the email validation API is unavailable


### /auth

#### /auth/login

| Operation | Description | Status codes |
| --------- | ----------- | ------------ |
POST| Authenticates a user with provided credentials (username/email and password) and returns JWT access and refresh tokens.| 200: If authentication is successful, returns access and refresh tokens.<br><br>400: If authentication fails due to invalid credentials (e.g., incorrect username/password) or missing required data.




**Create Post (request)**
```json
{
  "title": "Compare GPT-4o vs Claude 3 for summarization",
  "prompt_text": "Summarize the article...",
  "tags": ["model:claude-3", "model:gpt-4o", "domain:education"],
  "contents": [
    {"type":"text", "text_body":"...", "model_name":"gpt-4o","model_version":"2025-05-01","tokens_used":1321,"cost":0.0071,"latency_ms":2300},
    {"type":"image", "image_key":"uploads/abc.png","model_name":"claude-3","model_version":"opus-2025-04","tokens_used":987,"cost":0.0062,"latency_ms":1900}
  ]
}
```
**Create Post (response)**
```json
{ "id": 42, "verified": false, "created_at": "2025-09-20T12:00:00Z" }
```

**Search**
`GET /api/search?q=claude summarization&tag=model:gpt-4o&sort=votes`

**Verify Post (admin)**
`POST /api/moderation/posts/{id}/verify` → `{ verified: true }`

---

## 8) Security, Privacy & Compliance
- Passwords hashed (PBKDF2/Argon2), no plaintext; minimum complexity rules
- JWT rotation; revoke on logout; throttling on auth endpoints
- Input sanitization (HTML whitelist) for comments/posts
- File validation: MIME/extension whitelist, size limit, virus scan optional (clamav sidecar)
- HTTPS, HSTS, CSP (script-src self), secure cookies
- **Data deletion:** account delete cascades posts/comments; GDPR-like export/delete endpoints optional

---

## 9) Performance & Scalability
- N+1 prevention with select_related/prefetch_related
- Pagination everywhere (cursor/page)
- Caching: tag lists, home listings (keyed by sort/filter) with short TTL
- DB: connection pooling, sensible indexes
- Media via CDN; aggressive client-side caching with ETags

---

## 10) Implementation Plan & Milestones
- **Milestone 1:** Skeleton (apps, models, auth), migrations, basic CRUD
- **Milestone 2:** Comments, votes, sorting; S3 uploads
- **Milestone 3:** Tags & search; verification flow; admin pages
- **Milestone 4:** Hardening (security, rate limits), accessibility, tests ≥70%
- **Milestone 5:** CI/CD, staging, load test, polish, documentation

---

## 11) ADRs (Architecture Decision Records)
1. **ADR-001: Django/DRF over Node/Express** – aligns with course backend requirement, rapid CRUD, admin site
2. **ADR-002: JWT auth** – stateless, scalable with CDN/ALB; short-lived access + refresh rotation
3. **ADR-003: S3 for media** – durable object storage; presigned uploads reduce backend load
4. **ADR-004: SweepMails validation** – server-side email verification for higher account quality
5. **ADR-005: ECS Fargate** – managed containers, auto-scaling; alternative: EC2+ASG

---

## 12) Definition of Ready (DoR) & Done (DoD)
**DoR:** API contract drafted, validations listed, acceptance criteria written, test stubs planned, migration impact assessed.  
**DoD:** Code reviewed, migrations applied, tests pass ≥70%, accessibility checked, logs clean, docs updated, deployed to staging.

