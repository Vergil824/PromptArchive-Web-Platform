## 1) Architecture Summary
- **Frontend:** React + TypeScript + Tailwind + shadcn/ui
- **Backend:** Django + Django REST Framework (DRF)
- **Auth:** JWT (access + refresh), role-based permissions (User, Admin)
- **DB:** PostgreSQL (prod) / SQLite (dev)
- **Storage:** S3-compatible (AWS S3/MinIO) for screenshots & attachments
- **External API:** SweepMails (email validation during signup)
- **CI/CD:** GitHub Actions → Docker images → AWS (ECS Fargate) + RDS + S3 + CloudFront
- **Observability:** Django logging → CloudWatch, request tracing ID, structured logs, health endpoints


