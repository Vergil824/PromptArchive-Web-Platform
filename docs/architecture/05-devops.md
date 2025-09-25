## 5) DevOps & Deployment
### 5.1 Environments
- **Local:** Docker Compose (web, api, db, minio)
- **Staging:** ECS Fargate, RDS (t3), S3, CloudFront, SES/SMTP sandbox
- **Prod:** ECS Fargate (2+ tasks), RDS Multi‑AZ, S3, CloudFront, SES/SMTP

### 5.2 CI/CD (GitHub Actions)
- Lint & test on PRs (backend + frontend)
- Build Docker images; push to ECR
- Migrate DB on deploy; collectstatic; invalidate CloudFront

### 5.3 Observability
- Healthchecks: `/healthz`, `/readiness`
- Structured logs (JSON) with `trace_id`
- Error aggregation (Sentry optional)
- Metrics: request latency, error rates, top queries


