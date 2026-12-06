
from app.ai.llm.llm_client import get_llm


def test_deepseek_api_connection():
    llm = get_llm()

    response = llm.invoke(
        "Reply with exactly: DeepSeek API connection successful"
    )

    print("\nDeepSeek response:", response.content)

    assert response.content
