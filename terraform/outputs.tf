output "cluster_name" { value = module.eks.cluster_name }
output "vpc_id" { value = module.vpc.vpc_id }
output "lbc_role_arn" { value = aws_iam_role.lbc.arn }
output "acm_arn" { value = data.aws_acm_certificate.this.arn }
output "zone_id" { value = data.aws_route53_zone.this.zone_id }
output "ecr_registry" { value = split("/", aws_ecr_repository.app["backend"].repository_url)[0] }
