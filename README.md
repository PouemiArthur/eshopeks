# ecommeks: E-commerce on Amazon EKS

A full-stack e-commerce app deployed to **Amazon EKS** with **Terraform**, **GitHub Actions** and **Flux (GitOps)**. Infrastructure is code, images are scanned before they ship, and every release is a Git commit.

[![Deploy](https://github.com/PouemiArthur/eshopeks/actions/workflows/deploy.yml/badge.svg)](https://github.com/PouemiArthur/eshopeks/actions/workflows/deploy.yml)

## Highlights

- **Infrastructure as code:** VPC, EKS 1.36, spot managed node group, ECR and IAM, all in Terraform with remote state in S3.
- **Keyless CI/CD:** GitHub-hosted runners authenticate to AWS through OIDC, with no stored access keys.
- **Shift-left security:** every image is built, scanned with **Trivy** (fails on fixable HIGH/CRITICAL), and only then pushed to ECR.
- **GitOps with Flux:** the pipeline commits the new image tag, and Flux performs a zero-downtime rolling update.
- **Public HTTPS:** AWS Load Balancer Controller provisions an ALB with an ACM certificate, and Route 53 points at it.
- **Disaster-recovery tested:** database backup and restore drills are documented below.

## Architecture

```mermaid
flowchart LR
  dev[Developer] -->|push| gh[GitHub]
  gh --> ci[GitHub Actions]
  ci -->|terraform apply| aws[(AWS: VPC, EKS, ECR, IAM)]
  ci -->|build, Trivy scan, push| ecr[ECR]
  ci -->|commit image tag| gh
  gh -->|poll| flux[Flux in cluster]
  flux -->|apply k8s/| eks[EKS]
  ecr --> eks
  user[Users] -->|HTTPS| r53[Route 53] --> alb[ALB + ACM]
  alb -->|/api| be[Backend x2]
  alb -->|/| fe[Frontend x2]
  be --> pg[(PostgreSQL, EBS gp3)]
  be --> rd[(Redis)]
```

**Routing:** the ALB sends `/api` straight to the backend and everything else to the frontend (nginx serving the React build).

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router, Axios, served by nginx |
| Backend | Node.js 20, Express, JWT auth, Joi validation, Helmet, rate limiting |
| Data | PostgreSQL 15 (StatefulSet on EBS), Redis 7 |
| Platform | Amazon EKS 1.36, spot `t3.medium`/`t3.large` nodes, 30 GB gp3 root volumes |
| IaC | Terraform (AWS provider 6, `terraform-aws-modules` for VPC and EKS) |
| CI/CD | GitHub Actions (GitHub-hosted runner), Trivy, Flux |
| Edge | AWS Load Balancer Controller, ALB, ACM, Route 53 |

## Repository layout

```
.
├── backend/              Express API + Dockerfile
├── frontend/             React app + nginx Dockerfile
├── terraform/            VPC, EKS, ECR, IRSA role for the ALB controller
├── k8s/                  App manifests + kustomization.yaml (Flux watches this)
├── clusters/eks/         Flux bootstrap files and the `ecomm` Kustomization
├── .github/workflows/    deploy.yml pipeline
└── docker-compose.yml    Local development stack
```

## Run locally

```bash
docker compose up --build
```

Then open the URL shown by the frontend service in `docker-compose.yml`. Copy `backend/.env.example` (or create `backend/.env`) with `JWT_SECRET`, `REFRESH_TOKEN_SECRET` and the Postgres settings. Never commit `.env` files.

## Deploying to AWS

### Prerequisites

- An AWS account with a **public Route 53 hosted zone** and an **issued ACM certificate** in the cluster's region
- A GitHub repo with Actions enabled
- Local tools for the one-time steps: `aws`, `kubectl`, `flux`

### One-time setup

1. **State bucket:** create an S3 bucket with versioning enabled for Terraform state.
2. **GitHub OIDC:** create the IAM OIDC provider `token.actions.githubusercontent.com` (audience `sts.amazonaws.com`) and an IAM role that trusts your repository. Check the `sub` claim your repo actually sends, because it may include numeric IDs.
3. **Repository secrets** (Settings → Secrets and variables → Actions):

   | Secret | Purpose |
   |---|---|
   | `AWS_ROLE_ARN` | Role assumed through OIDC |
   | `POSTGRES_PASSWORD` | Database password |
   | `JWT_SECRET` | Access-token signing key |
   | `REFRESH_TOKEN_SECRET` | Refresh-token signing key |

4. **Repository variables:**

   | Variable | Example |
   |---|---|
   | `AWS_REGION` | `eu-north-1` |
   | `CLUSTER_NAME` | `eshopeks` |
   | `TF_STATE_BUCKET` | your bucket name |
   | `HOSTED_ZONE_NAME` | `example.com` |
   | `APP_HOST` | `shop.example.com` |
   | `CERT_DOMAIN` | primary domain name of the ACM certificate |

### Bring it up

1. Push to `main`, or run the workflow manually (**Actions → ecomm-eks → Run workflow → deploy**). This creates the infrastructure, builds and scans the images, installs the load balancer controller and the app secrets, and wires DNS.
2. Bootstrap Flux once from your machine, after pointing `kubectl` at the cluster:

   ```bash
   aws eks update-kubeconfig --name <cluster> --region <region>
   export GITHUB_TOKEN=<token with repo access>
   flux bootstrap github --owner=<user> --repository=<repo> \
     --branch=main --path=clusters/eks --personal \
     --components=source-controller,kustomize-controller
   ```

3. Open `https://<APP_HOST>`.

## CI/CD pipeline

| Stage | What happens |
|---|---|
| `infra` | `terraform validate` and `apply`, outputs passed to later jobs |
| `images` | Build backend and frontend, **Trivy scan**, push to ECR tagged with the commit SHA |
| `deploy` | Install the ALB controller with Helm, create secrets and the Postgres init ConfigMap, commit the new image tag, wait for the rollout, upsert the Route 53 alias |
| `destroy` | Manual only: removes the ALB and volumes, then `terraform destroy` |

Changes under `k8s/` and `clusters/` skip the build and go straight to Flux.

## GitOps and rolling updates

Flux watches `k8s/` and applies it every minute. A release works like this:

1. Code changes land on `main`, and the pipeline builds and scans new images.
2. The pipeline sets the new tag in `k8s/kustomization.yaml` and commits it.
3. Flux applies it, and Kubernetes replaces pods one at a time (`maxSurge: 1`, `maxUnavailable: 0`), so capacity never drops.

**Rollback:** revert the deploy commit and push. Do not use `kubectl rollout undo`, because Flux would restore the Git version.

```bash
flux get kustomizations
kubectl rollout status deploy/backend
```

## Database backup and restore

Postgres runs as a single-replica StatefulSet on an EBS volume, so back it up regularly.

```bash
# backup
kubectl exec postgres-0 -- sh -c 'pg_dump -U $POSTGRES_USER -d $POSTGRES_DB --clean --if-exists' > backup.sql
aws s3 cp backup.sql s3://<backup-bucket>/

# restore
kubectl exec -i postgres-0 -- sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB' < backup.sql
```

Practised scenarios: dropped table (restore from dump), and loss of the pod and PVC (recreate the StatefulSet, then restore). Do not store dumps in this repository.

## Security notes

- No long-lived AWS keys: GitHub OIDC, plus IRSA for the load balancer controller.
- Secrets come from GitHub secrets and are created in-cluster by the pipeline, never stored in Git.
- Images are scanned with Trivy before they reach ECR, and ECR scans on push.
- `.env` files, database dumps and password files are gitignored. Check `git ls-files` before you push.
- The ALB redirects HTTP to HTTPS using an ACM certificate.

## Cost

Roughly **$0.25/hour (about $175/month)** while running, dominated by the EKS control plane and the NAT gateway. Run the `destroy` workflow when you are not using it.

## Teardown

1. `flux uninstall --silent`
2. Run the workflow with **destroy**.
3. Delete the Route 53 alias record, the S3 buckets, and the IAM role if no longer needed.

## Known limitations

- Single Postgres instance on spot capacity: expect downtime on interruption. Use RDS for production.
- Single NAT gateway: one AZ is a single point of failure for outbound traffic.
- The deploy role uses broad permissions for simplicity; scope it down for real use.

## Author

**Pouemi Arthur** ("PJrArthur"), DevOps engineer. [GitHub](https://github.com/PouemiArthur) · [LinkedIn](https://linkedin.com/in/pouemi-arthur-157562392) · [X](https://x.com/PJrArthur1)
