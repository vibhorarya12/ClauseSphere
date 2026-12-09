
from app.ai.comparison.clause_grouper import group_clauses_by_topic

from app.ai.comparison.clause_extractor import (
    extract_clauses,
    extract_payment_terms,
    extract_liability_clauses,
)

from app.ai.comparison.comparison_engine import (
    compare_documents,
    compare_payment_terms,
    compare_liability_terms,
)

from app.ai.retrieval.retriever import retrieve_chunks

from app.ai.comparison.schemas import (
    ComparisonRequest,
    ComparisonResponse,
    ComparisonTopic,
)


def run_comparison(
    request: ComparisonRequest,
) -> ComparisonResponse:

    chunks = retrieve_comparison_chunks(request)

    findings = []

    # Handle payment terms using structured extraction.
    if ComparisonTopic.PAYMENT_TERMS in request.comparison_topics:

        payment_clauses = extract_payment_terms(chunks)

        payment_finding = compare_payment_terms(
            document_ids=request.document_ids,
            payment_clauses=payment_clauses,
        )

        findings.append(payment_finding)

    # Handle liability using structured extraction.
    if ComparisonTopic.LIABILITY in request.comparison_topics:

        liability_clauses = extract_liability_clauses(chunks)

        liability_finding = compare_liability_terms(
            document_ids=request.document_ids,
            liability_clauses=liability_clauses,
        )

        findings.append(liability_finding)

    # Handle remaining topics using the general extraction pipeline.
    other_topics = [
        topic
        for topic in request.comparison_topics
        if topic not in {
            ComparisonTopic.PAYMENT_TERMS,
            ComparisonTopic.LIABILITY,
        }
    ]

    if other_topics:

        clauses = extract_clauses(chunks)

        grouped_clauses = group_clauses_by_topic(clauses)

        other_findings = compare_documents(
            document_ids=request.document_ids,
            comparison_topics=other_topics,
            grouped_clauses=grouped_clauses,
        )

        findings.extend(other_findings)

    return ComparisonResponse(findings=findings)


def retrieve_comparison_chunks(
    request: ComparisonRequest,
    top_k_per_topic: int = 5,
) -> list[dict]:

    all_chunks = []
    seen_chunks = set()

    for topic in request.comparison_topics:

        query = {
            ComparisonTopic.PAYMENT_TERMS:
                "payment terms, invoice due dates, payment deadlines and late payment conditions",

            ComparisonTopic.LIABILITY:
                "liability limitations, liability caps, indemnification and damages",

            ComparisonTopic.TERMINATION:
                "contract termination conditions, notice periods and termination rights",

            ComparisonTopic.CONFIDENTIALITY:
                "confidential information, confidentiality obligations and disclosure restrictions",

            ComparisonTopic.GOVERNING_LAW:
                "governing law, jurisdiction and dispute resolution provisions",
        }[topic]

        # Retrieve independently for each document.
        for document_id in request.document_ids:

            chunks = retrieve_chunks(
                query=query,
                document_id=document_id,
                top_k=top_k_per_topic,
            )

            for chunk in chunks:

                metadata = chunk.get("metadata", {})

                key = (
                    metadata.get("document_id"),
                    chunk.get("chunk_index"),
                )

                if key not in seen_chunks:
                    seen_chunks.add(key)
                    all_chunks.append(chunk)

    return all_chunks
