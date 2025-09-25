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


