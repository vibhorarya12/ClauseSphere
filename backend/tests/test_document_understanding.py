import os

from dotenv import load_dotenv
from langchain_openai import ChatOpenAI

from app.ai.agents.document_understanding_agent import analyze_document


load_dotenv()

llm = ChatOpenAI(
    model="deepseek-chat",
    api_key=os.getenv("DEEPSEEK_API_KEY"),
    base_url="https://api.deepseek.com",
    temperature=0,
)

sample_evidence = [
    {
        "text": """
        VENDOR SERVICE AGREEMENT

        The Vendor shall provide software development
        and maintenance services to the Customer.

        The Vendor shall invoice the Customer quarterly
        in advance at ₹3,00,000 per invoice.

        Each invoice must be paid within thirty days.

        Either party may terminate this agreement
        by providing 30 days written notice.
        """
    }
]

result = analyze_document(
    evidence=sample_evidence,
    llm=llm,
)

def test_document_understanding_node_returns_marker_on_empty_evidence():
    from supervisor_basics import document_understanding_node

    result = document_understanding_node({
        "retrieved_evidence": [],
    })

    understanding = result["document_understanding"]

    assert understanding["document_type"] == "OTHER"
    assert understanding["relevant_topics"] == []
    assert "evidence" in understanding["summary"].lower()
    assert "no evidence" in understanding["document_purpose"].lower()


print("\n========== DOCUMENT UNDERSTANDING ==========\n")
print(result)