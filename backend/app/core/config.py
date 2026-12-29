from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    database_url: str
    deepseek_api_key: str
    clerk_issuer: str

    # ---- Demo (Phase 6) limits ----
    demo_session_ttl_seconds: int = 7200          # 2 hours
    demo_max_analyses: int = 2
    demo_max_questions: int = 5
    demo_max_comparisons: int = 1
    demo_max_uploads: int = 1
    demo_token_budget: int = 20000
    demo_flat_analysis_tokens: int = 5000         # estimate per analysis
    demo_flat_question_tokens: int = 1000         # estimate per question
    demo_flat_comparison_tokens: int = 3000       # estimate per comparison
    demo_max_file_size_mb: int = 5
    demo_cookie_insecure: bool = False

    # --- Semantic cache ---
    semantic_cache_enabled: bool = True
    semantic_cache_similarity_threshold: float = 0.92
    semantic_cache_ttl_chat_seconds: int = 86400          # 24 hours
    semantic_cache_ttl_comparison_seconds: int = 604800   # 7 days
    semantic_cache_ttl_analysis_seconds: int = 604800     # 7 days


    # --- Guardrails ---
    guardrail_enabled: bool = True
    guardrail_max_answer_chars: int = 4000
    guardrail_grounding_threshold: float = 0.5
    guardrail_verifier_enabled: bool = True

    # --- Guardrails: input ---
    guardrail_max_query_chars: int = 1000
    guardrail_input_injection_check: bool = True

    # --- Qdrant ---
    qdrant_url: str = "http://localhost:6333"
    qdrant_api_key: str | None = None

    # --- Embeddings (Jina) ---
    jina_api_key: str | None = None
    jina_embedding_model: str = "jina-embeddings-v3"
    jina_embedding_dimensions: int = 1024

settings = Settings()