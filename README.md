# QueryMind — Chat with Your Data

[![CI](https://github.com/CodeWithMunnaX/QueryMind/actions/workflows/ci.yml/badge.svg)](https://github.com/CodeWithMunnaX/QueryMind/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Ask plain-English questions about a sales dataset and get a real answer: the exact SQL that produced
it, the result data, and an auto-generated chart — computed live against PostgreSQL. Every AI-generated
query is validated (read-only, schema-checked, row/time-capped) before it ever touches the database.

![QueryMind landing page](docs/screenshots/landing.png)

## Features

- **Landing page + email/password auth** — register/login gates the app; each user's history is isolated.
- **NL → SQL → execution → insight → chart** for any question about the sales data.
- **SQL safety validation** (SQLGlot) — blocks writes, DDL, multi-statements, unknown tables/columns.
- **Hallucination & ambiguity guardrails** — refuses to guess on fields that don't exist or vague questions.
- **Conversational follow-ups** — "what about only 2025?" uses the previous question's context.
- **Auto chart selection**, validated against the actual result columns.
- **Live dashboard** and **query history** — both computed from real data, nothing hardcoded.

## Tech stack

- **Frontend:** Next.js 15 · TypeScript · Tailwind CSS · Recharts · TanStack Query
- **Backend:** FastAPI · SQLAlchemy · Pandas · LangChain · OpenAI API · SQLGlot
- **Database:** PostgreSQL (tested on [Neon](https://neon.tech))
- **Infra:** Docker (non-root) · Kubernetes (HPA, Ingress, NetworkPolicy, PDB, seed Job) · Terraform for AWS (VPC, EKS, ECR)
- **Ops:** Prometheus metrics at `/metrics`, JSON logs with request IDs, Trivy image scans, Dependabot
- **CI:** tests, Terraform validate, kind cluster deploy + smoke test on every PR, GHCR images on `main`

## Quick start

```bash
git clone <this-repo> && cd "Project 01"
cp .env.example .env        # fill in OPENAI_API_KEY, DATABASE_URL, JWT_SECRET_KEY
```

**Backend**

```bash
cd backend
python -m venv .venv && .venv/Scripts/activate   # macOS/Linux: source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env
python data/generate_dataset.py     # generates the sample dataset
python -m app.database.seed         # creates tables + loads data
uvicorn app.main:app --reload --port 8000
```

**Frontend**

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev   # http://localhost:3000
```

Open the app, click **Get started free**, register (any email + 8-char password), and you're in.

**Docker:** `cp .env.example .env` (fill in the values) then `docker compose up --build`.

**Free hosting (Render + Vercel):**

1. API + Postgres on Render: [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/CodeWithMunnaX/QueryMind-) (uses [`render.yaml`](render.yaml); enter a free `GROQ_API_KEY` (or an `OPENAI_API_KEY`) when asked).
2. Frontend on Vercel: import the repo, set **Root Directory** to `frontend`, and add the env var `API_PROXY_TARGET=https://<your-render-service>.onrender.com`. Vercel then proxies `/api/*` to Render, so there's no CORS to configure.

Free-tier limits: the Render service sleeps after ~15 minutes idle (first request wakes it in about a minute) and a free Render Postgres expires after 30 days; use a free [Neon](https://neon.tech) database for `DATABASE_URL` if you want it to last.

**Kubernetes:** see [`k8s/README.md`](k8s/README.md) — one `kubectl apply -k k8s/overlays/local` on kind/minikube, or `k8s/base` for EKS/GKE/AKS. CI deploys every PR to a kind cluster and smoke-tests it. AWS infrastructure lives in [`infra/terraform`](infra/terraform/README.md).

## Environment variables

| Variable | Description |
|---|---|
| `GROQ_API_KEY` | Free Groq key, default model `openai/gpt-oss-120b` (`GROQ_MODEL`). |
| `OPENAI_API_KEY` | OpenAI key instead of Groq; wins if both are set. Keys never reach the frontend. |
| `DATABASE_URL` | PostgreSQL connection string. |
| `JWT_SECRET_KEY` | Signs auth tokens — generate with `python -c "import secrets; print(secrets.token_hex(32))"`. |
| `CORS_ORIGINS` | Origins allowed to call the API (default `http://localhost:3000`). |
| `NEXT_PUBLIC_API_URL` | Where the frontend finds the backend (default `http://localhost:8000`). |

Full list with defaults in `backend/.env.example` and `frontend/.env.example`.

## Example questions

- Which category generated the highest revenue in 2025?
- Show me the top 5 products by revenue in 2025.
- What are total sales by region?
- Compare sales and profit by category.
- Show me the best products. *(too vague → asks a clarifying question)*
- Show revenue by department. *(not a real column → hallucination guardrail)*

## API

Docs at **`/docs`** once the backend is running. All endpoints except `/api/auth/register`,
`/api/auth/login`, and `/api/health` require `Authorization: Bearer <token>`.

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/register` / `/api/auth/login` | Get a JWT. |
| `POST` | `/api/chat` | question → SQL → execution → summary → chart |
| `POST` | `/api/query` | Re-run a known, validated SQL string |
| `GET` | `/api/dashboard` / `/api/history` / `/api/schema` | Live metrics, your query history, live schema |

## Security highlights

- Passwords hashed with `bcrypt`; sessions are signed JWTs. Every user's data is isolated by `user_id`.
- The LLM only ever produces a SQL *string* — it's parsed, schema-checked, and restricted to
  read-only `SELECT`/`WITH` (SQLGlot) before execution, inside a read-only, time-limited transaction.
- Charts can't reference invented columns; row counts and query time are always capped.
- Secrets (`OPENAI_API_KEY`, `DATABASE_URL`, `JWT_SECRET_KEY`) stay server-side — never commit `.env`.

## Data & ML pipeline (optional, standalone)

The dataset is versioned with [DVC](https://dvc.org), and `ml/` holds a separate pipeline that
trains a small local text-to-SQL model from it (`dvc repro`). **Not used by the running app** — see
[`ml/README.md`](ml/README.md).

## Future improvements

- Streaming chat responses
- A dedicated read-only DB role (defense in depth alongside app-level validation)
- Multi-dataset support
- Password reset / email verification
- OAuth login (Google/GitHub)

## Observability

| Signal | Where |
|---|---|
| `querymind_http_requests_total`, `querymind_http_request_duration_seconds` | per route template, method, status |
| `querymind_sql_validations_total{source,outcome}` | how often generated SQL is rejected |
| `querymind_llm_call_duration_seconds{step}` | LLM latency for SQL generation and summaries |
| Logs | one JSON object per line in production, each with `request_id` (also returned as `X-Request-ID`) |

Pods carry `prometheus.io/scrape` annotations, so a standard Prometheus picks them up.

## License

MIT — see [LICENSE](LICENSE).
