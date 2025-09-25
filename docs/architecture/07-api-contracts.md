## 7) API Contracts (samples)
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


