from app.ai.llm.llm_client import get_llm


def test_llm_client_creation():
    llm = get_llm()

    assert llm is not None
    assert llm.model_name == "deepseek-chat"