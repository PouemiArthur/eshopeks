# ecommeks on EKS: setup

Copy `terraform/`, `k8s/` and `.github/` into the repo root and delete the old root
`*-deployment.yaml` files (replaced by `k8s/`).

## One-time bootstrap (manual)
1. S3 bucket for Terraform state (versioning on).
2. GitHub OIDC provider in IAM (`token.actions.githubusercontent.com`) and a role that trusts
   `repo:PouemiArthur/<repo>:ref:refs/heads/main`. AdministratorAccess is fine to start; tighten later.
3. GitHub repo settings:
   - Secrets: `AWS_ROLE_ARN`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`
   - Variables: `AWS_REGION`, `CLUSTER_NAME`, `TF_STATE_BUCKET`, `HOSTED_ZONE_NAME`,
     `APP_HOST`, `CERT_DOMAIN`

## Pipeline
push to main -> terraform apply -> build + Trivy scan + push (backend/frontend) -> install LBC
-> secrets -> kubectl apply -> Route 53 alias to the ALB.
Manual run with `destroy` tears everything down.
