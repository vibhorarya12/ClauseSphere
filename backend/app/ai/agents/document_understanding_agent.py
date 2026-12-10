from langchain_core.prompts import ChatPromptTemplate

from app.ai.agents.schemas import DocumentUnderstanding


def analyze_document(
    evidence: list[dict],
    llm,
) -> dict:
    """
    Identify the document type, purpose, relevant topics,
    and provide a concise summary.
    """

    if not evidence:
        raise ValueError("Document evidence cannot be empty.")

    evidence_text = "\n\n".join(
        chunk.get("text", "")
        for chunk in evidence
        if chunk.get("text")
    )

    if not evidence_text.strip():
        raise ValueError("No usable text found in document evidence.")

    structured_llm = llm.with_structured_output(
        DocumentUnderstanding
    )

    prompt = ChatPromptTemplate.from_messages([
        (
            "system",
            """
            You are ClauseSphere's Document Understanding Agent.

            Analyze the supplied contract evidence.

            Your responsibilities:
            1. Identify the document type.
            2. Explain its primary purpose.
            3. Identify relevant contract topics.
            4. Produce a concise summary.

            Rules:
            - Use only the supplied evidence.
            - Do not invent missing information.
            - Identify only topics supported by the evidence.
            - If the document type cannot be established,
              select OTHER.
            - Do not provide legal advice.
            - Do not assume that missing retrieved evidence
              means a provision is absent.
            """
        ),
        (
            "human",
            """
            Contract evidence:

            {evidence}
            """
        ),
    ])

    chain = prompt | structured_llm

    result = chain.invoke({
        "evidence": evidence_text
    })

    return result.model_dump()