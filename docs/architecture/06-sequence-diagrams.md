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


