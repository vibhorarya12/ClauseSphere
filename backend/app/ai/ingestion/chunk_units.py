
import re

from app.ai.ingestion.schemas import ExtractedDocument


def is_paragraph_continuation(previous_unit: dict, current_block) -> bool:
    """
    Detect a paragraph that continues an incomplete section reference.

    Example:
        Previous: "Service Credits due under Section"
        Current:  "5.2 shall be applied before payment is calculated."
    """

    previous_text = previous_unit["text"].rstrip()
    current_text = current_block.text.lstrip()

    previous_numbering = previous_unit["metadata"].get("numbering")

    # Only consider continuation of an existing numbered paragraph.
    if not previous_numbering:
        return False

    # The previous paragraph must end with an incomplete Section reference.
    if not re.search(r"\bSection\s*$", previous_text, re.IGNORECASE):
        return False

    # The next paragraph must begin with a section number.
    if not re.match(r"^\d+(?:\.\d+)+\b", current_text):
        return False

    # A numbered paragraph should not be merged as a continuation.
    if current_block.numbering is not None:
        return False

    return True


def flush_table(
    chunk_units: list[dict],
    current_table: dict | None,
    document: ExtractedDocument,
):
    """Convert collected table rows into a single chunk unit."""

    if current_table is None:
        return

    chunk_units.append({
        "text": "\n".join(current_table["rows"]),
        "metadata": {
            "filename": document.filename,
            "source_type": document.source_type,
            "section_heading": current_table["section_heading"],
            "numbering": None,
            "paragraph_numbers": [],
            "page_number": current_table["page_number"],
            "table_number": current_table["table_number"],
        },
    })


def build_chunk_units(document: ExtractedDocument) -> list[dict]:
    """Group extracted document blocks into logical chunk units."""

    chunk_units = []

    current_section_heading = None
    current_table = None
    current_paragraph_unit = None

    for block in document.blocks:

        # Finalize pending content when a table begins.
        if block.content_type == "table_row":

            if current_paragraph_unit is not None:
                chunk_units.append(current_paragraph_unit)
                current_paragraph_unit = None

            if current_table is None:
                current_table = {
                    "table_number": block.table_number,
                    "section_heading": current_section_heading,
                    "page_number": block.page_number,
                    "rows": [],
                }

            current_table["rows"].append(block.text)
            continue

        # Finalize a pending table when non-table content appears.
        if current_table is not None:
            flush_table(chunk_units, current_table, document)
            current_table = None

        # Track section headings.
        if block.content_type == "header":

            if current_paragraph_unit is not None:
                chunk_units.append(current_paragraph_unit)
                current_paragraph_unit = None

            current_section_heading = block.text
            continue

        if block.content_type == "paragraph":

            # Check whether this paragraph continues the previous one.
            if (
                current_paragraph_unit is not None
                and is_paragraph_continuation(current_paragraph_unit, block)
            ):
                current_paragraph_unit["text"] += " " + block.text.lstrip()

                if block.paragraph_number is not None:
                    current_paragraph_unit["metadata"]["paragraph_numbers"].append(
                        block.paragraph_number
                    )

                continue

            # Finalize the previous paragraph unit.
            if current_paragraph_unit is not None:
                chunk_units.append(current_paragraph_unit)

            # Start a new paragraph unit.
            current_paragraph_unit = {
                "text": block.text,
                "metadata": {
                    "filename": document.filename,
                    "source_type": document.source_type,
                    "section_heading": current_section_heading,
                    "numbering": block.numbering,
                    "paragraph_numbers": (
                        [block.paragraph_number]
                        if block.paragraph_number is not None
                        else []
                    ),
                    "page_number": block.page_number,
                    "table_number": None,
                },
            }

    # Flush remaining content.
    if current_paragraph_unit is not None:
        chunk_units.append(current_paragraph_unit)

    flush_table(chunk_units, current_table, document)

    return chunk_units
