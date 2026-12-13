# All runtime deps (psycopg2-binary, bcrypt, pandas) ship manylinux wheels,
# so no compiler or apt packages are needed: smaller image, smaller attack surface.
FROM python:3.13-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    RUN_SEED=true \
    UVICORN_WORKERS=1

WORKDIR /app

# Pull in Debian security fixes published after the base image was built
# (the CI Trivy scan fails on fixable HIGH/CRITICAL OS vulnerabilities).
RUN apt-get update \
    && apt-get upgrade -y --no-install-recommends \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

# The CSV is DVC-tracked (not in git). Generate the deterministic demo dataset
# at build time if it wasn't provided, so the image is self-contained.
RUN [ -f data/superstore.csv ] || python data/generate_dataset.py

RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin app \
    && chmod +x docker-entrypoint.sh
USER 10001

EXPOSE 8000

HEALTHCHECK --interval=10s --timeout=5s --start-period=15s --retries=5 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:' + __import__('os').environ.get('PORT', '8000') + '/api/health')"

ENTRYPOINT ["./docker-entrypoint.sh"]
