
from typing import Annotated, TypedDict
import os
from app.ai.agents.document_understanding_agent import analyze_document
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, START, END

from app.ai.agents.evidence_formatter import format_evidence
from app.ai.agents.schemas import PaymentAnalysis
from app.ai.agents.evidence_validator import validate_payment_evidence
from app.ai.agents.evidence_verifier import verify_claim_sources
from app.ai.retrieval.retriever import retrieve_chunks


# --------------------------------------------------
# 1. Load environment and configure DeepSeek
# --------------------------------------------------

load_dotenv()

api_key = os.getenv("DEEPSEEK_API_KEY")

if not api_key:
    raise ValueError("DEEPSEEK_API_KEY is missing from environment variables.")

llm = ChatOpenAI(
    model="deepseek-chat",
    api_key=api_key,
    base_url="https://api.deepseek.com",
    temperature=0,
)


# --------------------------------------------------
# 2. Shared state
# --------------------------------------------------

def merge_results(existing: dict, new: dict) -> dict:
    return {**existing, **new}


class ClauseSphereState(TypedDict):
    user_query: str
    document_ids: list[str]
    selected_topics: list[str]
    retrieved_evidence: list[dict]
    document_understanding: dict
    agent_results: Annotated[dict, merge_results]
    final_response: str

def document_understanding_node(state: ClauseSphereState):
    print("Document Understanding Agent: Analyzing documents...")

    result = analyze_document(
        evidence=state["retrieved_evidence"],
        llm=llm,
    )

    print("Identified document type:", result["document_type"])
    print("Relevant topics:", result["relevant_topics"])

    return {
        "document_understanding": result
    }
# --------------------------------------------------
# 3. Retrieval node
# --------------------------------------------------

def retrieval_node(state: ClauseSphereState):
    print("Retrieval Node: Fetching contract evidence...")
    print("Document IDs:", state["document_ids"])

    evidence = retrieve_chunks(
        query=(
            "payment terms, invoice due dates, payment deadlines "
            "and late payment conditions"
        ),
        document_ids=state["document_ids"],
        top_k=5,
    )

    print(f"Retrieved {len(evidence)} evidence chunks.")

    for chunk in evidence:
        metadata = chunk.get("metadata", {})

        print("\n========== RETRIEVED CHUNK ==========")
        print("Document:", metadata.get("filename"))
        print("Section:", metadata.get("section_heading"))
        print("Chunk Index:", chunk.get("chunk_index"))
        print("Text:", chunk.get("text"))

    return {
        "retrieved_evidence": evidence
    }


# --------------------------------------------------
# 4. Supervisor node
# --------------------------------------------------

def supervisor(state: ClauseSphereState):
    print("Supervisor: Determining required agents...")
    return {}


# --------------------------------------------------
# 5. Routing function
# --------------------------------------------------

def route_agents(state: ClauseSphereState):
    return state["selected_topics"]


# --------------------------------------------------
# 6. Payment analysis agent
# --------------------------------------------------

def payment_agent(state: ClauseSphereState):
    print("Payment Agent: Analyzing retrieved contract evidence...")

    evidence = state["retrieved_evidence"]

    if not evidence:
        return {
            "agent_results": {
                "payment": {
                    "error": "No payment-related evidence was retrieved."
                }
            }
        }

    evidence_text = format_evidence(evidence)

    structured_llm = llm.with_structured_output(PaymentAnalysis)

    response = structured_llm.invoke(
        f"""
        You are ClauseSphere's Payment Terms Analysis Agent.

        Analyze ONLY the contract evidence provided below.

        User request:
        {state["user_query"]}

        Contract evidence:
        {evidence_text}

        Extract the following:

        1. Payment amount
           - Extract the payment amount and its applicable basis.
           - Populate payment_amount_sources.

        2. Payment schedule
           - Extract invoice frequency, payment deadlines,
             and payment conditions.
           - Populate payment_schedule_sources.

        3. Late payment penalty
           - Extract interest, penalties, or other consequences
             of late payment.
           - Populate late_payment_penalty_sources.

        4. Missing information
           - List relevant payment information that is not
             specified or cannot be established from the evidence.

        5. Evidence sources
           - Populate evidence_sources with all source references
             used in your analysis.

        EVIDENCE ATTRIBUTION RULES:

        - Every factual finding must be supported by supplied evidence.
        - Associate each finding with its own supporting sources.
        - Use only metadata explicitly present in the evidence.
        - Never invent document IDs, filenames, sections,
          page numbers, or chunk indexes.
        - Do not cite a chunk merely because it belongs to
          the same document.
        - If no supporting evidence exists for a field,
          return an empty source list for that field.
        - Keep information from different documents separate.
        - Never assume two documents represent the same agreement.
        - Explicitly identify conflicting or ambiguous values.
        - Do not interpret missing retrieved evidence as proof
          that a contract provision is absent.

        Do not invent information.

        If a field is unsupported, use "Not specified".
        If evidence is ambiguous, do not assume an interpretation.
        """
    )

    payment_result = response.model_dump()

    # Step 1: Validate source metadata.
    payment_result = validate_payment_evidence(
        payment_result=payment_result,
        retrieved_evidence=evidence,
    )

    # Step 2: Verify whether each cited source supports its finding.
    claims_to_verify = {
        "payment_amount": "payment_amount_sources",
        "payment_schedule": "payment_schedule_sources",
        "late_payment_penalty": "late_payment_penalty_sources",
    }

    semantic_verification = {}

    for claim_field, source_field in claims_to_verify.items():
        claim = payment_result.get(claim_field)
        sources = payment_result.get(source_field, [])

        if (
            not claim
            or str(claim).strip().lower() == "not specified"
            or not sources
        ):
            semantic_verification[claim_field] = []
            continue

        assessments = verify_claim_sources(
            claim=str(claim),
            source_references=sources,
            retrieved_evidence=evidence,
            llm=llm,
        )

        semantic_verification[claim_field] = assessments

    payment_result["semantic_verification"] = semantic_verification

    return {
        "agent_results": {
            "payment": payment_result
        }
    }


# --------------------------------------------------
# 7. Liability analysis agent (mock for now)
# --------------------------------------------------

def liability_agent(state: ClauseSphereState):
    print("Liability Agent: Analyzing liability terms...")

    return {
        "agent_results": {
            "liability": "Liability analysis is currently mocked."
        }
    }


# --------------------------------------------------
# 8. Final response node
# --------------------------------------------------

def final_response(state: ClauseSphereState):
    print("Final Response: Combining agent findings...")

    findings = state.get("agent_results", {})

    if not findings:
        summary = "No agent produced any findings."
    else:
        summary = "\n\n".join(
            f"{topic.upper()}:\n{result}"
            for topic, result in findings.items()
        )

    return {
        "final_response": summary
    }


# --------------------------------------------------
# 9. Build LangGraph
# --------------------------------------------------

builder = StateGraph(ClauseSphereState)

builder.add_node("retrieval", retrieval_node)
builder.add_node("supervisor", supervisor)
builder.add_node("payment_agent", payment_agent)
builder.add_node("liability_agent", liability_agent)
builder.add_node("final_response", final_response)
builder.add_node(
    "document_understanding",
    document_understanding_node
)


# --------------------------------------------------
# 10. Connect graph
# --------------------------------------------------

builder.add_edge(START, "retrieval")
builder.add_edge("retrieval", "document_understanding")
builder.add_edge("document_understanding", "supervisor")

builder.add_conditional_edges(
    "supervisor",
    route_agents,
    {
        "payment_terms": "payment_agent",
        "liability": "liability_agent",
    },
)

builder.add_edge("payment_agent", "final_response")
builder.add_edge("liability_agent", "final_response")

builder.add_edge("final_response", END)


# --------------------------------------------------
# 11. Compile graph
# --------------------------------------------------

graph = builder.compile()


# --------------------------------------------------
# 12. Execute graph
# --------------------------------------------------

if __name__ == "__main__":
    result = graph.invoke({
        "user_query": "Compare payment terms between the contracts.",

        "document_ids": [
            "e816b1c6-1b26-41da-a801-3e5894732e8e",
            "e6cd8fa2-4cf8-4806-a99a-b622e2cdf1e9",
        ],

        "selected_topics": ["payment_terms"],

        "retrieved_evidence": [],

        "agent_results": {},

        "final_response": "",

        "document_understanding": {},
    })

    # --------------------------------------------------
    # 13. Display final output
    # --------------------------------------------------

    print("\n========== FINAL ANSWER ==========\n")
    print(result["final_response"])


