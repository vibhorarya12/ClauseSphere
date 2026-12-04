
from docx import Document

from app.ai.ingestion.extractors.docx_numbering import (
    get_numbering_properties,
    get_abstract_num_id,
get_numbering_format , get_next_counter , format_counter , generate_numbering_marker

)

def test_get_numbering_properties():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    definitions = next(
        paragraph
        for paragraph in document.paragraphs
        if paragraph.text.strip() == "Definitions"
    )

    num_id, level = get_numbering_properties(definitions)

    assert num_id == 1
    assert level == 0


def test_get_nested_numbering_properties():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    first_clause = next(
        paragraph
        for paragraph in document.paragraphs
        if paragraph.text.strip().startswith("“Services” means")
    )

    num_id, level = get_numbering_properties(first_clause)

    assert num_id == 1
    assert level == 1




def test_get_abstract_num_id():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    assert get_abstract_num_id(document, 1) == 0


def test_get_abstract_num_id_for_bullets():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    assert get_abstract_num_id(document, 2) == 1


def test_get_numbering_format():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    assert get_numbering_format(document, 0, 0) == "decimal"
    assert get_numbering_format(document, 0, 1) == "decimal"


def test_get_bullet_numbering_format():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    assert get_numbering_format(document, 1, 0) == "bullet"




def test_counter_increments():
    counters = {}

    assert get_next_counter(counters, 0) == 1
    assert get_next_counter(counters, 0) == 2


def test_nested_counter_increments():
    counters = {}

    assert get_next_counter(counters, 0) == 1
    assert get_next_counter(counters, 1) == 1
    assert get_next_counter(counters, 1) == 2


def test_parent_counter_resets_child_counter():
    counters = {}

    get_next_counter(counters, 0)
    get_next_counter(counters, 1)
    get_next_counter(counters, 1)

    assert get_next_counter(counters, 0) == 2
    assert get_next_counter(counters, 1) == 1




def test_decimal_format():
    assert format_counter(3, "decimal") == "3"


def test_alphabetic_format():
    assert format_counter(3, "lowerLetter") == "c"
    assert format_counter(27, "lowerLetter") == "aa"
    assert format_counter(3, "upperLetter") == "C"


def test_roman_format():
    assert format_counter(4, "lowerRoman") == "iv"
    assert format_counter(9, "upperRoman") == "IX"


def test_bullet_format():
    assert format_counter(1, "bullet") == "•"


def test_unsupported_format():
    import pytest

    with pytest.raises(ValueError):
        format_counter(1, "unknown")

def test_generate_decimal_marker():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    counters_by_num_id = {}

    assert generate_numbering_marker(
        document, 1, 0, counters_by_num_id
    ) == "1."

    assert generate_numbering_marker(
        document, 1, 1, counters_by_num_id
    ) == "1.1"

    assert generate_numbering_marker(
        document, 1, 1, counters_by_num_id
    ) == "1.2"

    assert generate_numbering_marker(
        document, 1, 0, counters_by_num_id
    ) == "2."

    assert generate_numbering_marker(
        document, 1, 1, counters_by_num_id
    ) == "2.1"


def test_generate_bullet_marker():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    counters_by_num_id = {}

    assert generate_numbering_marker(
        document, 2, 0, counters_by_num_id
    ) == "•"


def test_numbering_instances_are_independent():
    document = Document(
        "sample_documents/vendor_agreement.docx"
    )

    counters_by_num_id = {}

    first = generate_numbering_marker(
        document, 1, 0, counters_by_num_id
    )

    bullet = generate_numbering_marker(
        document, 2, 0, counters_by_num_id
    )

    second = generate_numbering_marker(
        document, 1, 0, counters_by_num_id
    )

    assert first == "1."
    assert bullet == "•"
    assert second == "2."