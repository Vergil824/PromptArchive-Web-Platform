## 11) ADRs (Architecture Decision Records)
1. **ADR-001: Django/DRF over Node/Express** – aligns with course backend requirement, rapid CRUD, admin site
2. **ADR-002: JWT auth** – stateless, scalable with CDN/ALB; short-lived access + refresh rotation
3. **ADR-003: S3 for media** – durable object storage; presigned uploads reduce backend load
4. **ADR-004: SweepMails validation** – server-side email verification for higher account quality
5. **ADR-005: ECS Fargate** – managed containers, auto-scaling; alternative: EC2+ASG


