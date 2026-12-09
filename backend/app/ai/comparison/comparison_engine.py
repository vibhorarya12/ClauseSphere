
import re

from app.ai.comparison.schemas import (
    AttributeComparison,
    ComparisonFinding,
    ComparisonStatus,
    ComparisonTopic,
)

from app.ai.comparison.clause_schemas import (
    NormalizedClause,
    PaymentTermClause,
    LiabilityClause,
)


def normalize_text_comparison(value: str) -> str:
    """
    Normalize insignificant textual differences before comparison.

    This is intentionally conservative. It does not attempt to determine
    whether two legally different clauses have equivalent meanings.

    Original extracted values are preserved in the API response.
    """
    value = value.lower().strip()

    # Remove insignificant leading articles.
    value = re.sub(r"^(the|a|an)\s+", "", value)

    # Normalize repeated whitespace.
    value = re.sub(r"\s+", " ", value)

    # Normalize whitespace before punctuation.
    value = re.sub(r"\s+([.,;:])", r"\1", value)

    return value


def compare_payment_terms(
    document_ids: list[str],
    payment_clauses: list[PaymentTermClause],
) -> ComparisonFinding:

    attributes_to_compare = [
        "payment_frequency",
        "invoice_amount",
        "currency",
        "payment_due_days",
        "late_interest_rate",
        "late_interest_period",
    ]

    clauses_by_document = {
        document_id: [
            clause
            for clause in payment_clauses
            if clause.document_id == document_id
        ]
        for document_id in document_ids
    }

    evidence = [
        {
            "document_id": clause.document_id,
            "filename": clause.filename,
            "clause_text": clause.clause_text,
            "attributes": clause.attributes.model_dump(mode="json"),
            "source": clause.source.model_dump(),
        }
        for clause in payment_clauses
        if clause.document_id in document_ids
    ]

    # Check whether every document has payment clause evidence.
    if any(not clauses_by_document[doc_id] for doc_id in document_ids):
        return ComparisonFinding(
            topic=ComparisonTopic.PAYMENT_TERMS,
            status=ComparisonStatus.MISSING_EVIDENCE,
            summary=(
                "Payment term evidence was not identified "
                "in every selected document."
            ),
            evidence=evidence,
        )

    attribute_comparisons = []

    for attribute in attributes_to_compare:
        values_by_document = {}

        for document_id, clauses in clauses_by_document.items():
            values = {
                getattr(clause.attributes, attribute)
                for clause in clauses
                if getattr(clause.attributes, attribute) is not None
            }

            values_by_document[document_id] = values

        # Ignore attributes unavailable in every document.
        if not any(values_by_document.values()):
            continue

        # Preserve a single value per document.
        display_values = {
            document_id: (
                next(iter(values))
                if len(values) == 1
                else None
            )
            for document_id, values in values_by_document.items()
        }

        # Conflicting values within a document are insufficient evidence.
        if any(
            len(values) > 1
            for values in values_by_document.values()
        ):
            attribute_comparisons.append(
                AttributeComparison(
                    attribute=attribute,
                    status=ComparisonStatus.INSUFFICIENT_EVIDENCE,
                    values=display_values,
                    summary=(
                        f"Conflicting {attribute.replace('_', ' ')} "
                        "values were found within one or more documents."
                    ),
                )
            )
            continue

        # An attribute missing from any document cannot be fully compared.
        if any(
            not values
            for values in values_by_document.values()
        ):
            attribute_comparisons.append(
                AttributeComparison(
                    attribute=attribute,
                    status=ComparisonStatus.INSUFFICIENT_EVIDENCE,
                    values=display_values,
                    summary=(
                        f"Insufficient evidence to compare "
                        f"{attribute.replace('_', ' ')} across all documents."
                    ),
                )
            )
            continue

        # Compare the single available value from each document.
        document_values = [
            next(iter(values))
            for values in values_by_document.values()
        ]

        if len(set(document_values)) > 1:
            status = ComparisonStatus.DIFFERENT
            summary = (
                f"{attribute.replace('_', ' ').capitalize()} "
                "differs across documents."
            )
        else:
            status = ComparisonStatus.MATCH
            summary = (
                f"{attribute.replace('_', ' ').capitalize()} "
                "is consistent across documents."
            )

        attribute_comparisons.append(
            AttributeComparison(
                attribute=attribute,
                status=status,
                values=display_values,
                summary=summary,
            )
        )

    # Determine overall comparison status.
    statuses = {
        comparison.status
        for comparison in attribute_comparisons
    }

    if ComparisonStatus.DIFFERENT in statuses:
        status = ComparisonStatus.DIFFERENT
        summary = "One or more payment attributes differ across documents."

    elif ComparisonStatus.INSUFFICIENT_EVIDENCE in statuses:
        status = ComparisonStatus.INSUFFICIENT_EVIDENCE
        summary = (
            "One or more payment attributes could not be "
            "reliably compared across documents."
        )

    elif not attribute_comparisons:
        status = ComparisonStatus.INSUFFICIENT_EVIDENCE
        summary = "No comparable payment attributes were extracted."

    else:
        status = ComparisonStatus.MATCH
        summary = (
            "All comparable payment attributes are consistent "
            "across documents."
        )

    return ComparisonFinding(
        topic=ComparisonTopic.PAYMENT_TERMS,
        status=status,
        summary=summary,
        evidence=evidence,
        attribute_comparisons=attribute_comparisons,
    )


def compare_topic(
    topic: ComparisonTopic,
    document_ids: list[str],
    grouped_clauses: dict[str, dict[str, list[NormalizedClause]]],
) -> ComparisonFinding:

    topic_clauses = grouped_clauses.get(topic.value, {})

    evidence = []

    for document_id in document_ids:
        clauses = topic_clauses.get(document_id, [])

        for clause in clauses:
            evidence.append({
                "document_id": clause.document_id,
                "filename": clause.filename,
                "clause_text": clause.clause_text,
                "normalized_value": clause.normalized_value,
                "source": clause.source.model_dump(),
            })

    documents_with_evidence = {
        document_id
        for document_id in document_ids
        if topic_clauses.get(document_id)
    }

    if len(documents_with_evidence) < len(document_ids):
        return ComparisonFinding(
            topic=topic,
            status=ComparisonStatus.MISSING_EVIDENCE,
            summary=(
                "Relevant clause evidence was not identified "
                "in one or more selected documents."
            ),
            evidence=evidence,
        )

    normalized_values = [
        clause.normalized_value
        for document_id in document_ids
        for clause in topic_clauses[document_id]
    ]

    if any(value is None for value in normalized_values):
        return ComparisonFinding(
            topic=topic,
            status=ComparisonStatus.INSUFFICIENT_EVIDENCE,
            summary=(
                "One or more clauses could not be normalized "
                "reliably enough for comparison."
            ),
            evidence=evidence,
        )

    if len(set(normalized_values)) == 1:
        status = ComparisonStatus.MATCH
        summary = "The normalized values are consistent across documents."
    else:
        status = ComparisonStatus.DIFFERENT
        summary = "The normalized values differ across documents."

    return ComparisonFinding(
        topic=topic,
        status=status,
        summary=summary,
        evidence=evidence,
    )


def compare_documents(
    document_ids: list[str],
    comparison_topics: list[ComparisonTopic],
    grouped_clauses: dict[str, dict[str, list[NormalizedClause]]],
) -> list[ComparisonFinding]:

    findings = []

    for topic in comparison_topics:
        finding = compare_topic(
            topic=topic,
            document_ids=document_ids,
            grouped_clauses=grouped_clauses,
        )
        findings.append(finding)

    return findings


def compare_liability_terms(
    document_ids: list[str],
    liability_clauses: list[LiabilityClause],
) -> ComparisonFinding:

    attributes_to_compare = [
        "general_liability_cap_amount",
        "general_liability_cap_basis",
        "enhanced_liability_cap_amount",
        "enhanced_liability_cap_multiplier",
        "enhanced_liability_cap_applicability",
        "indirect_loss_exclusion",
        "liability_cap_exceptions",
    ]

    clauses_by_document = {
        document_id: [
            clause
            for clause in liability_clauses
            if clause.document_id == document_id
        ]
        for document_id in document_ids
    }

    evidence = [
        {
            "document_id": clause.document_id,
            "filename": clause.filename,
            "clause_text": clause.clause_text,
            "attributes": clause.attributes.model_dump(mode="json"),
            "source": clause.source.model_dump(),
        }
        for clause in liability_clauses
        if clause.document_id in document_ids
    ]

    # Check whether every document has liability clause evidence.
    if any(not clauses_by_document[doc_id] for doc_id in document_ids):
        return ComparisonFinding(
            topic=ComparisonTopic.LIABILITY,
            status=ComparisonStatus.MISSING_EVIDENCE,
            summary=(
                "Liability clause evidence was not identified "
                "in every selected document."
            ),
            evidence=evidence,
        )

    attribute_comparisons = []

    for attribute in attributes_to_compare:
        values_by_document = {}

        for document_id, clauses in clauses_by_document.items():
            values = {
                getattr(clause.attributes, attribute)
                for clause in clauses
                if getattr(clause.attributes, attribute) is not None
            }

            values_by_document[document_id] = values

        # Ignore attributes unavailable in every document.
        if not any(values_by_document.values()):
            continue

        # Preserve a single value per document.
        display_values = {
            document_id: (
                next(iter(values))
                if len(values) == 1
                else None
            )
            for document_id, values in values_by_document.items()
        }

        # Conflicting values within a document are insufficient evidence.
        if any(
            len(values) > 1
            for values in values_by_document.values()
        ):
            attribute_comparisons.append(
                AttributeComparison(
                    attribute=attribute,
                    status=ComparisonStatus.INSUFFICIENT_EVIDENCE,
                    values=display_values,
                    summary=(
                        f"Conflicting {attribute.replace('_', ' ')} "
                        "values were found within one or more documents."
                    ),
                )
            )
            continue

        # An attribute missing from any document cannot be fully compared.
        if any(
            not values
            for values in values_by_document.values()
        ):
            attribute_comparisons.append(
                AttributeComparison(
                    attribute=attribute,
                    status=ComparisonStatus.INSUFFICIENT_EVIDENCE,
                    values=display_values,
                    summary=(
                        f"Insufficient evidence to compare "
                        f"{attribute.replace('_', ' ')} across all documents."
                    ),
                )
            )
            continue

        # Compare the single available value from each document.
        document_values = [
            next(iter(values))
            for values in values_by_document.values()
        ]

        # Normalize textual attributes only for comparison.
        # Keep display_values unchanged for the API response.
        comparison_values = [
            normalize_text_comparison(value)
            if isinstance(value, str)
            else value
            for value in document_values
        ]

        if len(set(comparison_values)) > 1:
            status = ComparisonStatus.DIFFERENT
            summary = (
                f"{attribute.replace('_', ' ').capitalize()} "
                "differs across documents."
            )
        else:
            status = ComparisonStatus.MATCH
            summary = (
                f"{attribute.replace('_', ' ').capitalize()} "
                "is consistent across documents."
            )

        attribute_comparisons.append(
            AttributeComparison(
                attribute=attribute,
                status=status,
                values=display_values,
                summary=summary,
            )
        )

    # Determine overall comparison status.
    statuses = {
        comparison.status
        for comparison in attribute_comparisons
    }

    if ComparisonStatus.DIFFERENT in statuses:
        status = ComparisonStatus.DIFFERENT
        summary = (
            "One or more liability attributes differ across documents."
        )

    elif ComparisonStatus.INSUFFICIENT_EVIDENCE in statuses:
        status = ComparisonStatus.INSUFFICIENT_EVIDENCE
        summary = (
            "One or more liability attributes could not be "
            "reliably compared across documents."
        )

    elif not attribute_comparisons:
        status = ComparisonStatus.INSUFFICIENT_EVIDENCE
        summary = "No comparable liability attributes were extracted."

    else:
        status = ComparisonStatus.MATCH
        summary = (
            "All comparable liability attributes are consistent "
            "across documents."
        )

    return ComparisonFinding(
        topic=ComparisonTopic.LIABILITY,
        status=status,
        summary=summary,
        evidence=evidence,
        attribute_comparisons=attribute_comparisons,
    )
