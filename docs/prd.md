# Product Requirements Document (PRD) – PromptArchive

## 1. Overview
**Product Name:** PromptArchive  
**Prepared by:** ELEC3609 Group 5  
**Date:** September 2025  

**Product Vision:**  
PromptArchive is an educational, community-driven platform where users can submit, compare, and analyze outputs from different Large Language Models (LLMs). The goal is to foster learning of prompt engineering by providing reproducible examples, side-by-side comparisons, and performance metadata.

**Target Users:**
- **Standard Users:** Can create accounts, post prompts + outputs, comment, vote, and search.
- **Administrators:** Manage content moderation, verification, and user roles.

**Problem Statement:**  
Existing prompt libraries and LLM benchmarking tools focus on productivity or rankings, but lack structured, educational, and community-driven learning experiences. PromptArchive bridges this gap by offering an archive with side-by-side LLM output comparisons, metadata, and community insights.

---

## 2. Goals & Non-Goals
**Goals:**
- Provide a structured forum for sharing prompts and outputs with reproducibility.
- Enable side-by-side comparison of LLM outputs.
- Support performance metrics (tokens, cost, latency).
- Enable voting, comments, and discussions.
- Provide moderation and verification tools.
- Ensure secure and scalable architecture (Django backend, React frontend).

**Non-Goals:**
- Marketplace for selling/buying prompts (out of scope).
- Real-time API execution of prompts (no live model querying).

---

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

---

## 4. Non-Functional Requirements
- **Performance:** 95% of searches under 2s.
- **Scalability:** Modular APIs, independent scaling.
- **Security:** Salted password hashing, JWT, HTTPS, input validation.
- **Privacy:** GDPR-like compliance, account deletion.
- **Usability:** WCAG 2.1 AA compliance, responsive UI.
- **Maintainability:** PEP8, unit test coverage ≥ 70%.

---

## 5. Data Model
Entities (≥6 tables as required):
- Account
- Email
- Post
- PostContent
- Comment
- Tag
- PostTags (join table)

---

## 6. Tech Stack & Architecture
- **Backend:** Django + Django REST Framework
- **Database:** SQLite (dev), PostgreSQL (prod)
- **Frontend:** React + TailwindCSS + shadcn + TypeScript
- **Authentication:** JWT
- **External API:** SweepMails for email validation
- **Deployment:** Docker + AWS (ECS/EKS, S3 for storage)
- **Testing:** Django unit tests, Jest (frontend)

---

## 7. Success Metrics
- Number of posts created with valid metadata.
- User engagement (comments, votes).
- Verified posts adoption rate.
- System reliability (uptime > 99%).
- Performance (search/query latency < 2s).

---

## 8. Risks & Mitigation
- **Low engagement** → Incentives via voting/verification.
- **Toxic content** → Moderation + admin controls.
- **Scalability bottlenecks** → Modular API, caching.
- **Data integrity issues** → Enforced schema + validation.

---

## 9. Roadmap (High-Level)
- **Sprint 1:** Authentication, roles, basic post CRUD.
- **Sprint 2:** Comments, voting, search & browse.
- **Sprint 3:** Metadata, side-by-side rendering, verification.
- **Sprint 4:** Admin tools, polish UX, accessibility, testing.
- **Final Sprint:** Deployment, performance tuning, documentation.

---

## 10. Definition of Done
- Feature meets all functional & non-functional requirements.
- Code reviewed and merged.
- Automated tests pass with coverage ≥ 70%.
- UI tested for responsiveness and accessibility.
- Feature documented in README/API docs.
- Deployed to staging/production environment.

