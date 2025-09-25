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
... see API section


