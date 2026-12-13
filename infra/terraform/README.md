# AWS infrastructure (Terraform)

Creates everything QueryMind needs on AWS:

| Piece | Why |
|---|---|
| VPC, 2 AZs, public + private subnets, 1 NAT gateway | nodes stay private; only the load balancer is public |
| EKS cluster with a managed node group (Spot `t3.medium` by default) | runs the manifests in `k8s/base` |
| EKS add-ons incl. `metrics-server` | required by the HPAs |
| Control-plane audit/API logs to CloudWatch | who changed what in the cluster |
| ECR repos `querymind/backend`, `querymind/frontend` | immutable tags, scan on push, keep last 20 images |

## Use

```bash
cd infra/terraform
cp terraform.tfvars.example terraform.tfvars    # set admin_cidrs to your IP
terraform init
terraform plan
terraform apply                                 # ~15 min

$(terraform output -raw configure_kubectl)
kubectl apply -k ../../k8s/base                 # after creating the querymind-secrets Secret
```

Use a managed Postgres (RDS or Neon) for `DATABASE_URL`; the in-cluster Postgres in
`k8s/overlays/local` is for local clusters only.

## Cost note

A dev stack (EKS control plane + 2 Spot t3.medium + 1 NAT gateway) costs roughly
USD 0.10/hour for the control plane plus node and NAT charges. Run `terraform destroy`
when you're not using it.

CI runs `terraform fmt -check` and `terraform validate` on every PR; it never applies.
