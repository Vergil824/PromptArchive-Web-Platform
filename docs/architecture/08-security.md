## 8) Security, Privacy & Compliance
- Passwords hashed (PBKDF2/Argon2), no plaintext; minimum complexity rules
- JWT rotation; revoke on logout; throttling on auth endpoints
- Input sanitization (HTML whitelist) for comments/posts
- File validation: MIME/extension whitelist, size limit, virus scan optional (clamav sidecar)
- HTTPS, HSTS, CSP (script-src self), secure cookies
- **Data deletion:** account delete cascades posts/comments; GDPR-like export/delete endpoints optional


