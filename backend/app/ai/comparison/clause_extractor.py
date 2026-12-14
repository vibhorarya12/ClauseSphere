
import re
from collections import defaultdict
from decimal import Decimal

from langchain_core.prompts import ChatPromptTemplate

from app.ai.llm.llm_client import get_llm
from app.ai.comparison.clause_schemas import (
    ClauseExtractionResult,
    NormalizedClause,
    ClauseSource,
    PaymentTermsExtractionResult,
    PaymentTermClause,
    PaymentTermsAttributes,
    LiabilityExtractionResult,
    LiabilityClause,
    LiabilityAttributes,
)


# ===========================================================================
# GENERAL CLAUSE EXTRACTION
# ===========================================================================

CLAUSE_EXTRACTION_PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            """
You are a contract analysis assistant.

Extract relevant clauses from the supplied contract text.

Supported topics:
- payment_terms
- liability
- termination
- confidentiality
- governing_law

Rules:
1. Extract only clauses explicitly present in the supplied text.
2. Preserve the original clause wording exactly.
3. Do not infer missing information.
4. Do not combine unrelated provisions into one clause.
5. Assign the most appropriate topic.
6. If no relevant clause exists, return an empty list.
7. Do not create clauses from headings alone.

Return structured output matching the requested schema.
""",
        ),
        (
            "human",
            """
Extract relevant contract clauses from the following context:

{context}
""",
        ),
    ]
)


def extract_clauses(chunks: list) -> list[NormalizedClause]:
    """
    Extract general contract clauses independently for each document.
    """

    if not chunks:
        return []

    grouped_chunks = defaultdict(list)

    for chunk in chunks:
        metadata = chunk.get("metadata", {})
        document_id = metadata.get("document_id")

        if document_id:
            grouped_chunks[document_id].append(chunk)

    structured_llm = get_llm().with_structured_output(
        ClauseExtractionResult
    )

    chain = CLAUSE_EXTRACTION_PROMPT | structured_llm

    extracted_clauses = []

    for document_chunks in grouped_chunks.values():
        context = build_extraction_context(document_chunks)
        result = chain.invoke({"context": context})

        extracted_clauses.extend(result.clauses)

    return validate_extracted_clauses(
        extracted_clauses,
        chunks,
    )


def build_extraction_context(chunks: list) -> str:
    """
    Build readable context while retaining document and source metadata.
    """

    context_parts = []

    for chunk in chunks:
        metadata = chunk.get("metadata", {})

        document_id = metadata.get("document_id", "unknown")
        filename = metadata.get("filename", "unknown")

        section = (
            metadata.get("section_heading")
            or metadata.get("section")
            or "Unknown section"
        )

        page_number = metadata.get("page_number", "unknown")

        chunk_index = metadata.get(
            "chunk_index",
            chunk.get("chunk_index", "unknown"),
        )

        content = chunk.get("text", "")

        context_parts.append(
            f"""
Document ID: {document_id}
Filename: {filename}
Section: {section}
Page: {page_number}
Chunk index: {chunk_index}

Content:
{content}
"""
        )

    return "\n\n".join(context_parts)


def normalize_text(text: str) -> str:
    """
    Normalize whitespace and casing for source-text matching.
    """

    return re.sub(r"\s+", " ", text or "").strip().lower()


def validate_extracted_clauses(
    clauses: list[NormalizedClause],
    chunks: list,
) -> list[NormalizedClause]:
    """
    Keep only clauses whose exact normalized text appears in a source chunk.
    Restore source metadata from the original chunk.
    """

    validated = []

    for clause in clauses:
        extracted_text = normalize_text(clause.clause_text)

        if not extracted_text:
            continue

        for chunk in chunks:
            metadata = chunk.get("metadata", {})

            if metadata.get("document_id") != clause.document_id:
                continue

            source_text = normalize_text(chunk.get("text", ""))

            if extracted_text not in source_text:
                continue

            source = ClauseSource(
                section=(
                    metadata.get("section_heading")
                    or metadata.get("section")
                ),
                page_number=metadata.get("page_number"),
                chunk_index=metadata.get(
                    "chunk_index",
                    chunk.get("chunk_index"),
                ),
            )

            validated.append(
                clause.model_copy(
                    update={
                        "filename": metadata.get(
                            "filename",
                            clause.filename,
                        ),
                        "source": source,
                    }
                )
            )

            break

    return validated


# ===========================================================================
# PAYMENT TERMS EXTRACTION
# ===========================================================================

PAYMENT_TERMS_EXTRACTION_PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            """
You are a contract payment-terms extraction assistant.

Extract payment attributes only when explicitly stated in the contract.

For each payment clause, extract:

- payment_frequency
- invoice_amount
- currency
- payment_due_days
- late_interest_rate
- late_interest_period
- clause_text

Rules:
1. Preserve the exact original clause text in clause_text.
2. Do not infer values from other clauses.
3. Use null for attributes that are not explicitly stated.
4. Do not combine unrelated payment provisions.
5. Do not confuse annual contract value with an individual invoice amount.
6. Return numeric values for invoice_amount and late_interest_rate.
7. Return payment_due_days as an integer.
8. Extract the interest period separately, such as monthly or annually.
9. If no payment clause exists, return an empty list.

Return structured output matching the requested schema.
""",
        ),
        (
            "human",
            """
Extract payment terms from the following contract context:

{context}
""",
        ),
    ]
)


def extract_payment_terms(
    chunks: list,
) -> list[PaymentTermClause]:
    """
    Extract payment terms independently for each document.
    """

    if not chunks:
        return []

    grouped_chunks = defaultdict(list)

    for chunk in chunks:
        metadata = chunk.get("metadata", {})
        document_id = metadata.get("document_id")

        if document_id:
            grouped_chunks[document_id].append(chunk)

    structured_llm = get_llm().with_structured_output(
        PaymentTermsExtractionResult
    )

    chain = PAYMENT_TERMS_EXTRACTION_PROMPT | structured_llm

    extracted_clauses = []

    for document_chunks in grouped_chunks.values():
        context = build_extraction_context(document_chunks)
        result = chain.invoke({"context": context})

        extracted_clauses.extend(result.clauses)

    return validate_payment_clauses(
        extracted_clauses,
        chunks,
    )


def validate_payment_clauses(
    clauses: list[PaymentTermClause],
    chunks: list,
) -> list[PaymentTermClause]:
    """
    Validate payment clause source text and individual extracted attributes.
    """

    validated = []

    for clause in clauses:
        extracted_text = normalize_text(clause.clause_text)

        if not extracted_text:
            continue

        for chunk in chunks:
            metadata = chunk.get("metadata", {})

            if metadata.get("document_id") != clause.document_id:
                continue

            source_text = normalize_text(chunk.get("text", ""))

            if extracted_text not in source_text:
                continue

            validated_attributes = validate_payment_attributes(
                clause.attributes,
                clause.clause_text,
            )

            source = ClauseSource(
                section=(
                    metadata.get("section_heading")
                    or metadata.get("section")
                ),
                page_number=metadata.get("page_number"),
                chunk_index=metadata.get(
                    "chunk_index",
                    chunk.get("chunk_index"),
                ),
            )

            validated.append(
                clause.model_copy(
                    update={
                        "filename": metadata.get(
                            "filename",
                            clause.filename,
                        ),
                        "attributes": validated_attributes,
                        "source": source,
                    }
                )
            )

            break

    return validated


def validate_payment_attributes(
    attributes: PaymentTermsAttributes,
    clause_text: str,
) -> PaymentTermsAttributes:
    """
    Validate extracted payment values against the source clause.
    """

    numeric_values = extract_numeric_values(clause_text)

    invoice_amount = attributes.invoice_amount

    if (
        invoice_amount is not None
        and invoice_amount not in numeric_values
    ):
        invoice_amount = None

    payment_due_days = attributes.payment_due_days

    if (
        payment_due_days is not None
        and not validate_payment_due_days(
            payment_due_days,
            clause_text,
        )
    ):
        payment_due_days = None

    late_interest_rate = attributes.late_interest_rate

    if (
        late_interest_rate is not None
        and not re.search(
            rf"(?<!\w){re.escape(str(late_interest_rate))}\s*%",
            clause_text,
            re.IGNORECASE,
        )
    ):
        late_interest_rate = None

    return attributes.model_copy(
        update={
            "invoice_amount": invoice_amount,
            "payment_due_days": payment_due_days,
            "late_interest_rate": late_interest_rate,
        }
    )


def extract_numeric_values(text: str) -> set[int]:
    """
    Extract integer numeric values, including comma-separated amounts.

    Example:
        '3,00,000' becomes 300000.
    """

    matches = re.findall(
        r"(?<!\w)\d[\d,]*(?:\.\d+)?(?!\w)",
        text or "",
    )

    values = set()

    for match in matches:
        try:
            value = Decimal(match.replace(",", ""))

            if value == value.to_integral_value():
                values.add(int(value))

        except Exception:
            continue

    return values


def validate_payment_due_days(
    days: int,
    text: str,
) -> bool:
    """
    Check whether a due-day value appears in the clause.

    Supports:
    - 30 days
    - thirty (30) days
    - thirty (30) calendar days
    """

    text = text or ""

    day_suffix = r"(?:calendar\s+)?days?"

    numeric_pattern = rf"\b{days}\s+{day_suffix}\b"

    if re.search(numeric_pattern, text, re.IGNORECASE):
        return True

    word_numbers = {
        30: "thirty",
    }

    word = word_numbers.get(days)

    if word:
        word_pattern = (
            rf"\b{word}\s*\(\s*{days}\s*\)\s+{day_suffix}\b"
        )

        if re.search(word_pattern, text, re.IGNORECASE):
            return True

    return False


# ===========================================================================
# LIABILITY EXTRACTION
# ===========================================================================

LIABILITY_EXTRACTION_PROMPT = ChatPromptTemplate.from_messages(
    [
        (
            "system",
            """
You are a contract liability-clause extraction assistant.

Extract liability provisions and their attributes from the supplied
contract context.

For each liability clause, extract:

1. general_liability_cap_amount
   The explicitly stated monetary amount of the general liability cap.

2. general_liability_cap_basis
   The basis used to calculate the general cap, such as fees paid or
   payable during the preceding twelve months.

3. enhanced_liability_cap_amount
   The explicitly stated monetary amount of any enhanced liability cap.

4. enhanced_liability_cap_multiplier
   The explicitly stated multiplier or percentage for the enhanced cap.

5. enhanced_liability_cap_applicability
   The events, breaches, sections, or obligations to which the enhanced
   cap applies.

6. indirect_loss_exclusion
   True only when indirect losses or damages are explicitly excluded.
   False only when the contract explicitly states that such losses are
   not excluded or are recoverable.
   Use null when the position is unclear or not stated.

7. liability_cap_exceptions
   Explicit exceptions to the liability cap.

8. clause_text
   The exact original clause text from the supplied context.

Rules:
- Preserve exact source wording in clause_text.
- Do not infer missing attributes.
- Use null when an attribute is not explicitly supported.
- Do not confuse indemnification obligations with a liability cap.
- Do not assume that an indemnity is an exception to the cap unless
  the contract explicitly says so.
- Do not combine unrelated clauses.
- A clause may contain more than one liability attribute.
- Extract separate clauses when the source contains separate provisions.
- If no liability clause exists, return an empty list.

Return structured output matching the requested schema.
""",
        ),
        (
            "human",
            """
Extract liability provisions from the following contract context:

{context}
""",
        ),
    ]
)


def extract_liability_clauses(
    chunks: list,
    llm=None,
) -> list[LiabilityClause]:
    """
    Extract liability clauses independently for each document.
    """

    if not chunks:
        return []

    grouped_chunks = defaultdict(list)

    for chunk in chunks:
        metadata = chunk.get("metadata", {})
        document_id = metadata.get("document_id")

        if document_id:
            grouped_chunks[document_id].append(chunk)

    llm = llm if llm is not None else get_llm()

    structured_llm = llm.with_structured_output(
        LiabilityExtractionResult
    )

    chain = LIABILITY_EXTRACTION_PROMPT | structured_llm

    extracted_clauses = []

    for document_chunks in grouped_chunks.values():
        context = build_extraction_context(document_chunks)
        result = chain.invoke({"context": context})

        extracted_clauses.extend(result.clauses)

    return validate_liability_clauses(
        extracted_clauses,
        chunks,
    )


def validate_liability_clauses(
    clauses: list[LiabilityClause],
    chunks: list,
) -> list[LiabilityClause]:
    """
    Validate liability clause source text and extracted attributes.

    Restore filename and source metadata from the original chunk.
    """

    validated = []

    for clause in clauses:
        extracted_text = normalize_text(clause.clause_text)

        if not extracted_text:
            continue

        for chunk in chunks:
            metadata = chunk.get("metadata", {})

            if metadata.get("document_id") != clause.document_id:
                continue

            source_text = normalize_text(chunk.get("text", ""))

            if extracted_text not in source_text:
                continue

            validated_attributes = validate_liability_attributes(
                clause.attributes,
                clause.clause_text,
            )

            source = ClauseSource(
                section=(
                    metadata.get("section_heading")
                    or metadata.get("section")
                ),
                page_number=metadata.get("page_number"),
                chunk_index=metadata.get(
                    "chunk_index",
                    chunk.get("chunk_index"),
                ),
            )

            validated.append(
                clause.model_copy(
                    update={
                        "filename": metadata.get(
                            "filename",
                            clause.filename,
                        ),
                        "attributes": validated_attributes,
                        "source": source,
                    }
                )
            )

            break

    return validated


def validate_liability_attributes(
    clause_or_attributes: LiabilityClause | LiabilityAttributes,
    clause_text: str | None = None,
) -> LiabilityAttributes:
    """
    Validate extracted liability attributes against the source clause.

    Accepts either:
      - A complete LiabilityClause
      - LiabilityAttributes and clause_text as separate arguments

    Unsupported values are set to None.
    """

    if isinstance(clause_or_attributes, LiabilityClause):
        attributes = clause_or_attributes.attributes
        clause_text = clause_or_attributes.clause_text
    else:
        attributes = clause_or_attributes

    if clause_text is None:
        raise ValueError("clause_text is required")

    text = normalize_text(clause_text)
    numeric_values = extract_numeric_values(clause_text)

    # General liability cap amount
    general_cap_amount = attributes.general_liability_cap_amount

    if (
        general_cap_amount is not None
        and general_cap_amount not in numeric_values
    ):
        general_cap_amount = None

    # Enhanced liability cap amount
    enhanced_cap_amount = attributes.enhanced_liability_cap_amount

    if (
        enhanced_cap_amount is not None
        and enhanced_cap_amount not in numeric_values
    ):
        enhanced_cap_amount = None

    # Enhanced liability cap multiplier
    enhanced_multiplier = (
        attributes.enhanced_liability_cap_multiplier
    )

    if enhanced_multiplier is not None:
        multiplier_pattern = (
            rf"(?<!\w){re.escape(str(enhanced_multiplier))}\s*%"
        )

        if not re.search(
            multiplier_pattern,
            clause_text,
            re.IGNORECASE,
        ):
            enhanced_multiplier = None

    # General liability cap basis
    general_cap_basis = attributes.general_liability_cap_basis

    if (
        general_cap_basis is not None
        and normalize_text(general_cap_basis) not in text
    ):
        general_cap_basis = None

    # Enhanced cap applicability
    enhanced_applicability = (
        attributes.enhanced_liability_cap_applicability
    )

    if (
        enhanced_applicability is not None
        and normalize_text(enhanced_applicability) not in text
    ):
        enhanced_applicability = None

    # Liability cap exceptions
    liability_cap_exceptions = attributes.liability_cap_exceptions

    if (
        liability_cap_exceptions is not None
        and normalize_text(liability_cap_exceptions) not in text
    ):
        liability_cap_exceptions = None

    # Indirect loss exclusion
    indirect_loss_exclusion = validate_indirect_loss_exclusion(
        attributes.indirect_loss_exclusion,
        clause_text,
    )

    return attributes.model_copy(
        update={
            "general_liability_cap_amount": general_cap_amount,
            "general_liability_cap_basis": general_cap_basis,
            "enhanced_liability_cap_amount": enhanced_cap_amount,
            "enhanced_liability_cap_multiplier": enhanced_multiplier,
            "enhanced_liability_cap_applicability": (
                enhanced_applicability
            ),
            "indirect_loss_exclusion": indirect_loss_exclusion,
            "liability_cap_exceptions": liability_cap_exceptions,
        }
    )



def validate_indirect_loss_exclusion(
    extracted_value: bool | None,
    clause_text: str,
) -> bool | None:
    """
    Validate the polarity of an indirect-loss exclusion.

    Return None if the clause does not clearly establish whether
    indirect losses are excluded or recoverable.
    """

    if extracted_value is None:
        return None

    text = normalize_text(clause_text)

    indirect_loss_pattern = (
        r"\bindirect\s+(?:loss(?:es)?|damage(?:s)?)\b"
    )

    if not re.search(indirect_loss_pattern, text):
        return None

    exclusion_patterns = [
        # Neither Party is liable for indirect losses.
        r"\bneither\s+party\s+is\s+liable\s+for\b.{0,60}"
        + indirect_loss_pattern,

        # Not liable / no liability.
        r"\bnot\s+liable\s+for\b.{0,60}" + indirect_loss_pattern,
        r"\bno\s+liability\s+for\b.{0,60}" + indirect_loss_pattern,

        # Explicit exclusion.
        r"\bexclude(?:d|s)?\b.{0,60}" + indirect_loss_pattern,
        indirect_loss_pattern + r".{0,60}\bexclude(?:d|s)?\b",

        # Not recoverable.
        indirect_loss_pattern + r".{0,60}\bnot\s+recoverable\b",
    ]

    inclusion_patterns = [
        indirect_loss_pattern + r".{0,60}\bnot\s+excluded\b",
        indirect_loss_pattern + r".{0,60}\brecoverable\b",
        r"\binclude(?:d|s)?\b.{0,60}" + indirect_loss_pattern,
    ]

    explicitly_excluded = any(
        re.search(pattern, text)
        for pattern in exclusion_patterns
    )

    explicitly_included = any(
        re.search(pattern, text)
        for pattern in inclusion_patterns
    )

    if explicitly_excluded and not explicitly_included:
        return True if extracted_value is True else None

    if explicitly_included and not explicitly_excluded:
        return False if extracted_value is False else None

    return None

