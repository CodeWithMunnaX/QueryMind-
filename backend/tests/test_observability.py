"""Request IDs, metrics endpoint and validation counters."""
from prometheus_client import REGISTRY


def _metric(name: str, labels: dict[str, str]) -> float:
    return REGISTRY.get_sample_value(name, labels) or 0.0


def test_request_id_is_generated_and_echoed(client):
    resp = client.get("/api/health")
    assert len(resp.headers["X-Request-ID"]) == 32

    resp = client.get("/api/health", headers={"X-Request-ID": "trace-abc"})
    assert resp.headers["X-Request-ID"] == "trace-abc"


def test_metrics_endpoint_exposes_http_counters(client):
    client.get("/api/health")
    body = client.get("/metrics").text
    assert 'querymind_http_requests_total{method="GET",route="/api/health",status="200"}' in body
    assert "querymind_http_request_duration_seconds_bucket" in body


def test_route_label_uses_template_not_raw_path(client):
    client.get("/api/does-not-exist-12345")
    body = client.get("/metrics").text
    assert "does-not-exist-12345" not in body


def test_validation_outcomes_are_counted(client, auth_headers):
    labels_ok = {"source": "query_api", "outcome": "accepted"}
    labels_bad = {"source": "query_api", "outcome": "rejected"}
    ok_before = _metric("querymind_sql_validations_total", labels_ok)
    bad_before = _metric("querymind_sql_validations_total", labels_bad)

    client.post("/api/query", json={"sql": "SELECT COUNT(*) FROM sales"}, headers=auth_headers)
    client.post("/api/query", json={"sql": "DROP TABLE sales"}, headers=auth_headers)

    assert _metric("querymind_sql_validations_total", labels_ok) == ok_before + 1
    assert _metric("querymind_sql_validations_total", labels_bad) == bad_before + 1
