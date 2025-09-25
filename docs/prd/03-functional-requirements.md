## 3. Functional Requirements
### 3.1 Accounts & Roles
- User registration with email, username, password.
- JWT-based authentication.
- Role-based access: **User** vs **Admin**.
- Account management: edit profile, reset password, delete account.

### 3.2 Posts (Prompts + Outputs)
- Create posts with title, prompt text, outputs (text, screenshots, links).
- Attach metadata: model, version, tokens, cost, latency.
- Edit/delete posts (owner or admin only).
- Render posts with side-by-side outputs.

### 3.3 Comments
- Add comments to posts.
- Edit/delete comments (owner or admin only).
- Display threaded discussion under each post.

### 3.4 Voting & Sorting
- Upvote/downvote posts (1 active vote per user per post).
- Sort posts by vote count or recency.

### 3.5 Search & Browsing
- Filter posts by tags (model/domain).
- Search posts by title or keywords.
- Handle empty/no results gracefully.

### 3.6 Moderation & Verification
- Admins can delete unsafe/inappropriate posts or comments.
- Admins can mark posts as **Verified** if they contain valid LLM share-links.
- Verification badges displayed in UI.


