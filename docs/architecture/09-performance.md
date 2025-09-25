## 9) Performance & Scalability
- N+1 prevention with select_related/prefetch_related
- Pagination everywhere (cursor/page)
- Caching: tag lists, home listings (keyed by sort/filter) with short TTL
- DB: connection pooling, sensible indexes
- Media via CDN; aggressive client-side caching with ETags


