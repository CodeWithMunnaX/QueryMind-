#!/bin/sh
# Seeds the database (idempotent) unless RUN_SEED=false, then starts the API.
# In Kubernetes, seeding runs once as a Job and the Deployment sets RUN_SEED=false
# so several replicas never race to load the same table.
set -e

if [ "${RUN_SEED}" = "true" ]; then
  python -m app.database.seed
fi

exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}" \
  --workers "${UVICORN_WORKERS:-1}" --proxy-headers --forwarded-allow-ips='*'
