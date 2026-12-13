"""Provider selection for the LLM client. Pure config, no network."""
from app.config import Settings


def test_groq_key_selects_groq_endpoint():
    s = Settings(openai_api_key="", groq_api_key="gsk_test")
    assert s.llm_provider == "groq"
    assert s.llm_base_url == "https://api.groq.com/openai/v1"
    assert s.llm_model == "openai/gpt-oss-120b"


def test_openai_wins_when_both_set():
    s = Settings(openai_api_key="sk-test", groq_api_key="gsk_test")
    assert s.llm_provider == "openai"
    assert s.llm_base_url is None
    assert s.llm_model == "gpt-4o-mini"


def test_no_key_means_no_provider():
    s = Settings(openai_api_key="", groq_api_key="")
    assert s.llm_provider is None
    assert s.llm_api_key == ""
