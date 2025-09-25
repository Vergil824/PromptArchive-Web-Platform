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


