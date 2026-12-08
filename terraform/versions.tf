terraform {
  required_version = ">= 1.10"

  required_providers {
    aws  = { source = "hashicorp/aws", version = "~> 6.0" }
    http = { source = "hashicorp/http", version = "~> 3.4" }
  }

  # bucket / key / region are passed by the pipeline (-backend-config)
  backend "s3" {
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = var.region
  default_tags {
    tags = { Project = "ecomm", ManagedBy = "terraform" }
  }
}
