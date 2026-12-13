"""Logging, request tracing and Prometheus metrics.

- Every request gets an ``X-Request-ID`` (taken from the incoming header if a proxy
  already set one) that is echoed back and attached to every log line.
- Logs are one JSON object per line in production so Loki / CloudWatch / Datadog can
  index them without regex parsing; plain text in development.
- ``/metrics`` exposes Prometheus metrics. It is served on the API pod only and is
  not routed by the public Ingress (which sends ``/api`` to the backend).
"""
from __future__ import annotations

import json
import logging
import time
import uuid
from contextvars import ContextVar

from fastapi import FastAPI, Request, Response
from prometheus_client import CONTENT_TYPE_LATEST, Counter, Histogram, generate_latest
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint

request_id_var: ContextVar[str] = ContextVar("request_id", default="-")

HTTP_REQUESTS = Counter(
    "querymind_http_requests_total",
    "HTTP requests by route template, method and status code.",
    ["method", "route", "status"],
)
HTTP_LATENCY = Histogram(
    "querymind_http_request_duration_seconds",
    "HTTP request latency by route template.",
    ["method", "route"],
    buckets=(0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 20),
)
SQL_VALIDATIONS = Counter(
    "querymind_sql_validations_total",
    "SQL validation outcomes. A rising 'rejected' rate means the model is producing unsafe or invalid SQL.",
    ["source", "outcome"],
)
LLM_LATENCY = Histogram(
    "querymind_llm_call_duration_seconds",
    "Latency of LLM calls by step.",
    ["step"],
    buckets=(0.25, 0.5, 1, 2, 4, 8, 15, 30),
)


def record_validation(source: str, is_valid: bool) -> None:
    SQL_VALIDATIONS.labels(source=source, outcome="accepted" if is_valid else "rejected").inc()


class JsonFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        payload = {
            "ts": self.formatTime(record, "%Y-%m-%dT%H:%M:%S%z"),
            "level": record.levelname,
            "logger": record.name,
            "msg": record.getMessage(),
            "request_id": request_id_var.get(),
        }
        for key in ("method", "path", "route", "status", "duration_ms"):
            if hasattr(record, key):
                payload[key] = getattr(record, key)
        if record.exc_info:
            payload["exc"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


class _RequestIdFilter(logging.Filter):
    def filter(self, record: logging.LogRecord) -> bool:
        record.request_id = request_id_var.get()
        return True


def configure_logging(app_env: str) -> None:
    handler = logging.StreamHandler()
    handler.addFilter(_RequestIdFilter())
    if app_env == "production":
        handler.setFormatter(JsonFormatter())
    else:
        handler.setFormatter(logging.Formatter("%(asctime)s %(levelname)s [%(request_id)s] %(name)s: %(message)s"))
    root = logging.getLogger()
    root.handlers = [handler]
    root.setLevel(logging.INFO)
    # uvicorn's own access log would duplicate ours.
    logging.getLogger("uvicorn.access").disabled = True


def _route_template(request: Request) -> str:
    """The matched path template (/api/history/{id}), not the raw path, so label cardinality stays bounded.

    The router stores the matched route in the ASGI scope, so this is read after the request was handled.
    """
    route = request.scope.get("route")
    return getattr(route, "path", None) or "unmatched"


class RequestContextMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, logger_name: str = "querymind.access") -> None:
        super().__init__(app)
        self.log = logging.getLogger(logger_name)

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        rid = request.headers.get("x-request-id") or uuid.uuid4().hex
        token = request_id_var.set(rid)
        start = time.perf_counter()
        status = 500
        try:
            response = await call_next(request)
            status = response.status_code
            response.headers["X-Request-ID"] = rid
            return response
        finally:
            elapsed = time.perf_counter() - start
            route = _route_template(request)
            if route != "/metrics":
                HTTP_REQUESTS.labels(request.method, route, str(status)).inc()
                HTTP_LATENCY.labels(request.method, route).observe(elapsed)
                if route != "/api/health":
                    self.log.info(
                        "%s %s %s",
                        request.method,
                        request.url.path,
                        status,
                        extra={
                            "method": request.method,
                            "path": request.url.path,
                            "route": route,
                            "status": status,
                            "duration_ms": round(elapsed * 1000, 1),
                        },
                    )
            request_id_var.reset(token)


def install(app: FastAPI) -> None:
    app.add_middleware(RequestContextMiddleware)

    @app.get("/metrics", include_in_schema=False)
    def metrics() -> Response:
        return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)
