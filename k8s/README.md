# Deploying QueryMind on Kubernetes

```
k8s/
├── base/                  # production-shaped manifests (no secrets, no database)
│   ├── backend.yaml       # FastAPI Deployment + Service + HPA (2→6) + PodDisruptionBudget
│   ├── frontend.yaml      # Next.js Deployment + Service + HPA (2→4)
│   ├── seed-job.yaml      # one-off Job: create tables + load the sales dataset
│   ├── ingress.yaml       # /api → backend, / → frontend (ingress-nginx)
│   ├── networkpolicy.yaml # only frontend + ingress may reach the API pods
│   └── configmap.yaml     # non-secret settings
└── overlays/local/        # kind / minikube: in-cluster Postgres, local images, 1 replica
```

**How traffic flows:** browser → Ingress (or the frontend Service) → Next.js. The frontend image is
built with `NEXT_PUBLIC_API_URL=""` and `API_PROXY_TARGET=http://querymind-backend:8000`, so the
browser calls relative `/api/...` paths on a single origin and Next.js proxies them to the API
Service. No CORS setup and no backend URL baked into the browser bundle.

**Hardening:** containers run as non-root UID 10001 with all Linux capabilities dropped; the API
runs with a read-only root filesystem; secrets only ever come from a Kubernetes Secret; seeding
runs once in a Job instead of racing on every API replica start; rolling updates use
`maxUnavailable: 0` with startup/readiness/liveness probes on `/api/health`.

## Run it locally with kind

```bash
kind create cluster --name querymind

docker build -t querymind-backend:dev backend
docker build -t querymind-frontend:dev \
  --build-arg NEXT_PUBLIC_API_URL= \
  --build-arg API_PROXY_TARGET=http://querymind-backend:8000 frontend
kind load docker-image querymind-backend:dev querymind-frontend:dev --name querymind

cp k8s/overlays/local/secrets.env.example k8s/overlays/local/secrets.env   # fill in values
kubectl apply -k k8s/overlays/local
kubectl -n querymind wait --for=condition=complete job/querymind-seed --timeout=300s
kubectl -n querymind rollout status deploy/querymind-backend

kubectl -n querymind port-forward svc/querymind-frontend 8080:80
./scripts/smoke-test.sh http://localhost:8080      # in another terminal
```

Open http://localhost:8080. Chat needs `OPENAI_API_KEY` in `secrets.env`; everything else
(auth, dashboard, history, the SQL guard) works without it.

## Production (EKS / GKE / AKS)

1. CI publishes `ghcr.io/<owner>/querymind-{backend,frontend}` on every push to `main`.
2. Use a managed Postgres (RDS, Cloud SQL, Neon) and create the secret:
   ```bash
   kubectl create namespace querymind
   kubectl -n querymind create secret generic querymind-secrets \
     --from-literal=DATABASE_URL='postgresql://...' \
     --from-literal=OPENAI_API_KEY='sk-...' \
     --from-literal=JWT_SECRET_KEY="$(openssl rand -hex 32)"
   ```
3. Set your domain in `base/ingress.yaml` and `CORS_ORIGINS` in `base/configmap.yaml`, then
   `kubectl apply -k k8s/base`. Install `ingress-nginx` and `metrics-server` (needed by the HPAs)
   if your cluster doesn't have them.

## CI

`.github/workflows/ci.yml` validates the rendered manifests with kubeconform, builds both images,
deploys them to a throwaway kind cluster, waits for the seed Job and rollouts, and runs
`scripts/smoke-test.sh` against the live cluster on every pull request.
