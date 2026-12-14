from typing import Annotated, TypedDict
import os
from app.ai.comparison.clause_extractor import extract_liability_clauses
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, START, END
from langgraph.types import Send

from app.ai.agents.document_understanding_agent import analyze_document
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
    raise ValueError(
        "DEEPSEEK_API_KEY is missing from environment variables."
    )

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


# --------------------------------------------------
# 3. Document Understanding Agent
# --------------------------------------------------

def document_understanding_node(state: ClauseSphereState):
    print("Document Understanding Agent: Analyzing documents...")

    evidence = state.get("retrieved_evidence", [])

    if not evidence:
        print("No evidence retrieved; skipping document analysis.")

        return {
            "document_understanding": {
                "document_type": "OTHER",
                "document_purpose": "No evidence was retrieved for this query.",
                "relevant_topics": [],
                "summary": "No document evidence was retrieved; "
                           "no analysis could be performed.",
            }
        }

    result = analyze_document(
        evidence=evidence,
        llm=llm,
    )

    print("Identified document type:", result["document_type"])
    print("Relevant topics:", result["relevant_topics"])

    return {
        "document_understanding": result
    }


# --------------------------------------------------
# 4. Retrieval node
# --------------------------------------------------

def retrieval_node(state: ClauseSphereState):
    print("Retrieval Node: Fetching contract evidence...")
    print("Document IDs:", state["document_ids"])

    evidence = retrieve_chunks(
        query=state["user_query"],
        document_ids=state["document_ids"],
        top_k=8,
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
# 5. Supervisor node
# --------------------------------------------------

def supervisor(state: ClauseSphereState):
    print("\nSupervisor: Determining required agents...")

    user_query = state["user_query"].lower()

    document_topics = [
        topic.lower()
        for topic in state["document_understanding"].get(
            "relevant_topics", []
        )
    ]

    selected_agents = []

    # Payment analysis keywords
    payment_keywords = [
        "payment",
        "invoice",
        "invoicing",
        "late payment",
        "payment schedule",
        "payment terms",
    ]

    # Liability analysis keywords
    liability_keywords = [
        "liability",
        "indemnity",
        "indemnification",
        "damages",
        "limitation of liability",
    ]

    # Check whether payment analysis is required
    payment_requested = any(
        keyword in user_query
        for keyword in payment_keywords
    )

    payment_present = any(
        "payment" in topic or "invoic" in topic
        for topic in document_topics
    )

    if payment_requested and payment_present:
        selected_agents.append("payment_agent")

    # Check whether liability analysis is required
    liability_requested = any(
        keyword in user_query
        for keyword in liability_keywords
    )

    liability_present = any(
        "liabilit" in topic or "indemnit" in topic
        for topic in document_topics
    )

    if liability_requested and liability_present:
        selected_agents.append("liability_agent")

    print("User query:", state["user_query"])
    print("Document topics:", document_topics)
    print("Selected agents:", selected_agents)

    return {
        "selected_topics": selected_agents
    }


# --------------------------------------------------
# 6. Dynamic routing function
# --------------------------------------------------

def route_agents(state: ClauseSphereState):
    selected_agents = state.get("selected_topics", [])

    if not selected_agents:
        print("Supervisor: No relevant agents selected.")
        return "final_response"

    print("Supervisor: Routing to selected agents...")

    return [
        Send(agent, state)
        for agent in selected_agents
    ]


# --------------------------------------------------
# 7. Payment Analysis Agent
# --------------------------------------------------

def payment_agent(state: ClauseSphereState):
    print("\nPayment Agent: Analyzing retrieved contract evidence...")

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
# 8. Liability Analysis Agent
# --------------------------------------------------

def _liability_clause_claim(clause_attributes: dict) -> str:
    """
    Build a one-sentence claim describing the populated
    liability attributes, for semantic verification.
    """
    parts = []

    if clause_attributes.get("general_liability_cap_amount") is not None:
        amount = clause_attributes["general_liability_cap_amount"]
        basis = clause_attributes.get("general_liability_cap_basis")
        if basis:
            parts.append(
                f"general liability cap of {amount} calculated as {basis}"
            )
        else:
            parts.append(f"general liability cap of {amount}")

    if clause_attributes.get("enhanced_liability_cap_amount") is not None:
        amount = clause_attributes["enhanced_liability_cap_amount"]
        multiplier = clause_attributes.get(
            "enhanced_liability_cap_multiplier"
        )
        applicability = clause_attributes.get(
            "enhanced_liability_cap_applicability"
        )
        detail = []
        if multiplier is not None:
            detail.append(f"multiplier {multiplier}%")
        if applicability:
            detail.append(f"applicable to {applicability}")
        if detail:
            parts.append(
                f"enhanced liability cap of {amount} "
                f"({'; '.join(detail)})"
            )
        else:
            parts.append(f"enhanced liability cap of {amount}")

    if clause_attributes.get("indirect_loss_exclusion") is True:
        parts.append("indirect losses are excluded")
    elif clause_attributes.get("indirect_loss_exclusion") is False:
        parts.append("indirect losses are not excluded")

    if clause_attributes.get("liability_cap_exceptions"):
        parts.append(
            f"liability cap exceptions: "
            f"{clause_attributes['liability_cap_exceptions']}"
        )

    if not parts:
        return ""

    return "This clause states: " + "; ".join(parts) + "."


def _liability_clause_source_ref(clause) -> dict | None:
    """
    Adapt a LiabilityClause's source into the source-reference
    shape expected by verify_claim_sources.

    Returns None if the source has no chunk_index, since
    verify_claim_sources matches chunks on chunk_index and
    would silently return [] without a real chunk index.
    """
    source = clause.source

    if source is None or source.chunk_index is None:
        return None

    return {
        "document_id": clause.document_id,
        "filename": clause.filename,
        "section": source.section,
        "page_number": source.page_number,
        "chunk_index": source.chunk_index,
    }


def liability_agent(state: ClauseSphereState):
    print("\nLiability Agent: Analyzing liability terms...")

    evidence = state["retrieved_evidence"]

    if not evidence:
        return {
            "agent_results": {
                "liability": {
                    "error": "No liability-related evidence was retrieved.",
                    "clauses": [],
                }
            }
        }

    # Extract and validate liability clauses (structural validation
    # happens inside extract_liability_clauses).
    liability_clauses = extract_liability_clauses(
        chunks=evidence,
        llm=llm,
    )

    liability_results = []

    for clause in liability_clauses:
        clause_dict = clause.model_dump()
        clause_attributes = clause_dict.get("attributes", {})

        claim = _liability_clause_claim(clause_attributes)
        source_ref = _liability_clause_source_ref(clause)

        if claim and source_ref:
            assessments = verify_claim_sources(
                claim=claim,
                source_references=[source_ref],
                retrieved_evidence=evidence,
                llm=llm,
            )

            clause_dict["claim"] = claim
            clause_dict["semantic_verification"] = assessments
        else:
            clause_dict["claim"] = claim
            clause_dict["semantic_verification"] = []

        liability_results.append(clause_dict)

    print(
        f"Extracted {len(liability_results)} validated "
        "liability clauses."
    )

    return {
        "agent_results": {
            "liability": {
                "clause_count": len(liability_results),
                "clauses": liability_results,
            }
        }
    }


# --------------------------------------------------
# 9. Final response node
# --------------------------------------------------

def final_response(state: ClauseSphereState):
    print("\nFinal Response: Generating consolidated answer...")

    findings = state.get("agent_results", {})

    if not findings:
        return {
            "final_response": "No analysis results were produced for this query."
        }

    user_query = state.get("user_query", "").strip()
    document_understanding = state.get("document_understanding", {})
    summary = document_understanding.get("summary", "")

    findings_text = "\n\n".join(
        f"=== {topic.upper()} ===\n{result}"
        for topic, result in findings.items()
    )

    prompt = f"""
    You are ClauseSphere's Final Response Agent.

    Produce a clear, concise, professional summary of the
    analysis findings below, answering the user's request.

    USER REQUEST:
    {user_query}

    DOCUMENT CONTEXT (summary produced by the
    Document Understanding Agent):
    {summary}

    AGENT FINDINGS (structured, evidence-backed):
    {findings_text}

    RULES:
    - Summarize only what appears in the AGENT FINDINGS.
    - Do not invent facts, sources, or interpretations.
    - Where an agent reported missing or unsupported
      information, say so explicitly.
    - Where a source was verified as SUPPORTED,
      PARTIALLY_SUPPORTED, NOT_SUPPORTED, or UNCERTAIN,
      reflect that status faithfully.
    - Keep separate topics (payment, liability, etc.) separate
      in your answer. Do not merge them.
    - Be concise: aim for a few short paragraphs, not an essay.
    - Do not repeat raw JSON or dict syntax.
    - Do not add legal advice or interpretation.

    Return the summary as plain prose.
    """

    response = llm.invoke(prompt)

    return {
        "final_response": response.content
    }


# --------------------------------------------------
# 10. Build LangGraph
# --------------------------------------------------

builder = StateGraph(ClauseSphereState)

builder.add_node("retrieval", retrieval_node)
builder.add_node("document_understanding", document_understanding_node)
builder.add_node("supervisor", supervisor)
builder.add_node("payment_agent", payment_agent)
builder.add_node("liability_agent", liability_agent)
builder.add_node("final_response", final_response)


# --------------------------------------------------
# 11. Connect graph
# --------------------------------------------------

builder.add_edge(START, "retrieval")

builder.add_edge("retrieval", "document_understanding")

builder.add_edge("document_understanding", "supervisor")

builder.add_conditional_edges(
    "supervisor",
    route_agents,
)

builder.add_edge("payment_agent", "final_response")

builder.add_edge("liability_agent", "final_response")

builder.add_edge("final_response", END)


# --------------------------------------------------
# 12. Compile graph
# --------------------------------------------------

graph = builder.compile()


# --------------------------------------------------
# 13. Execute graph
# --------------------------------------------------

if __name__ == "__main__":

    result = graph.invoke({
        "user_query": "Compare liability and indemnification terms between the contracts.",

        "document_ids": [
            "e816b1c6-1b26-41da-a801-3e5894732e8e",
            "e6cd8fa2-4cf8-4806-a99a-b622e2cdf1e9",
        ],

        "retrieved_evidence": [],

        "document_understanding": {},

        "selected_topics": [],

        "agent_results": {},

        "final_response": "",
    })

    # --------------------------------------------------
    # 14. Display final output
    # --------------------------------------------------

    print("\n========== FINAL ANSWER ==========\n")
    print(result["final_response"])