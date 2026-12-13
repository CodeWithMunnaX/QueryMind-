terraform {
  required_version = ">= 1.7"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.60"
    }
  }

  # Remote state: create the bucket once, then uncomment.
  # backend "s3" {
  #   bucket       = "querymind-tfstate-<account-id>"
  #   key          = "eks/terraform.tfstate"
  #   region       = "ap-south-1"
  #   use_lockfile = true
  # }
}

provider "aws" {
  region = var.region

  default_tags {
    tags = {
      Project   = "querymind"
      ManagedBy = "terraform"
      Env       = var.environment
    }
  }
}
