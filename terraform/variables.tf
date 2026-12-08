variable "region" { 
  type = string 
  default = "eu-north-1"
}

variable "cluster_name" { 
  type = string 
  default = "eshopeks"
}


variable "kubernetes_version" {
  type    = string
  default = "1.36"
}

variable "hosted_zone_name" {
  description = "Existing Route 53 public hosted zone, e.g. example.com"
  type        = string
  default = "nodowntime.online"
}

variable "app_host" {
  description = "Hostname for the app, e.g. shop.example.com"
  type        = string
  default = "shop.nodowntime.online"
}

variable "certificate_domain" {
  description = "Domain name of the existing ACM cert, e.g. shop.example.com or *.example.com"
  type        = string
  default = "nodwntime.online"
}

variable "lbc_version" {
  description = "AWS Load Balancer Controller app version (git tag) used to fetch its IAM policy. Must match the Helm chart's appVersion."
  type        = string
  default     = "v2.13.0"
}
