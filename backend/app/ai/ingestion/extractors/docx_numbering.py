
from docx.oxml.ns import qn


def get_numbering_properties(paragraph):
    """
    Extract the numbering instance ID and nesting level
    assigned directly to a DOCX paragraph.
    """

    paragraph_properties = paragraph._p.pPr

    if paragraph_properties is None:
        return None, None

    numbering = paragraph_properties.numPr

    if numbering is None:
        return None, None

    num_id = (
        numbering.numId.val
        if numbering.numId is not None
        else None
    )

    level = (
        numbering.ilvl.val
        if numbering.ilvl is not None
        else None
    )

    return num_id, level

def get_abstract_num_id(document, num_id: int) -> int | None:
    """
    Find the abstract numbering definition associated
    with a numbering instance ID.
    """

    numbering_root = document.part.numbering_part.element

    for numbering_instance in numbering_root.findall(qn("w:num")):

        current_num_id = int(
            numbering_instance.get(qn("w:numId"))
        )

        if current_num_id == num_id:
            abstract_num = numbering_instance.find(
                qn("w:abstractNumId")
            )

            if abstract_num is not None:
                return int(abstract_num.get(qn("w:val")))

    return None

def get_numbering_format(document, abstract_num_id: int, level: int) -> str | None:
    """
    Retrieve the numbering format for a specific
    level in an abstract numbering definition.
    """

    numbering_root = document.part.numbering_part.element

    for abstract_num in numbering_root.findall(qn("w:abstractNum")):

        current_id = int(
            abstract_num.get(qn("w:abstractNumId"))
        )

        if current_id == abstract_num_id:

            for level_definition in abstract_num.findall(qn("w:lvl")):

                current_level = int(
                    level_definition.get(qn("w:ilvl"))
                )

                if current_level == level:

                    number_format = level_definition.find(
                        qn("w:numFmt")
                    )

                    if number_format is not None:
                        return number_format.get(qn("w:val"))

    return None

def get_next_counter(counters: dict[int, int], level: int) -> int:
    """
    Increment the counter for the given level
    and reset all deeper-level counters.
    """

    counters[level] = counters.get(level, 0) + 1

    # Reset counters belonging to deeper levels.
    for deeper_level in list(counters.keys()):
        if deeper_level > level:
            del counters[deeper_level]

    return counters[level]

def to_alphabetic(number: int, uppercase: bool = False) -> str:
    """Convert a positive integer into alphabetic numbering."""

    result = ""

    while number > 0:
        number -= 1
        remainder = number % 26

        result = chr(
            ord("a") + remainder
        ) + result

        number //= 26

    return result.upper() if uppercase else result


def to_roman(number: int) -> str:
    """Convert a positive integer into Roman numerals."""

    values = [
        (1000, "M"),
        (900, "CM"),
        (500, "D"),
        (400, "CD"),
        (100, "C"),
        (90, "XC"),
        (50, "L"),
        (40, "XL"),
        (10, "X"),
        (9, "IX"),
        (5, "V"),
        (4, "IV"),
        (1, "I"),
    ]

    result = ""

    for value, symbol in values:
        while number >= value:
            result += symbol
            number -= value

    return result

def format_counter(number: int, number_format: str) -> str:
    """Format a counter according to the DOCX numbering format."""

    if number_format == "decimal":
        return str(number)

    if number_format == "lowerLetter":
        return to_alphabetic(number)

    if number_format == "upperLetter":
        return to_alphabetic(number, uppercase=True)

    if number_format == "lowerRoman":
        return to_roman(number).lower()

    if number_format == "upperRoman":
        return to_roman(number)

    if number_format == "bullet":
        return "•"

    raise ValueError(
        f"Unsupported numbering format: {number_format}"
    )

def generate_numbering_marker(
    document,
    num_id: int,
    level: int,
    counters: dict[int, int],
) -> str | None:

    abstract_num_id = get_abstract_num_id(document, num_id)

    if abstract_num_id is None:
        return None

    number_format = get_numbering_format(
        document,
        abstract_num_id,
        level,
    )

    if number_format is None:
        return None

    numbering_root = document.part.numbering_part.element

    for abstract_num in numbering_root.findall(qn("w:abstractNum")):

        current_id = int(
            abstract_num.get(qn("w:abstractNumId"))
        )

        if current_id != abstract_num_id:
            continue

        for level_definition in abstract_num.findall(qn("w:lvl")):

            current_level = int(
                level_definition.get(qn("w:ilvl"))
            )

            if current_level != level:
                continue

            level_text = level_definition.find(qn("w:lvlText"))

            if level_text is None:
                return None

            pattern = level_text.get(qn("w:val"))

            if number_format == "bullet":
                return pattern

            current_counter = get_next_counter(counters, level)

            marker = pattern

            for placeholder_level in range(level + 1):

                placeholder = f"%{placeholder_level + 1}"

                if placeholder not in marker:
                    continue

                placeholder_format = get_numbering_format(
                    document,
                    abstract_num_id,
                    placeholder_level,
                )

                counter_value = counters.get(
                    placeholder_level,
                    current_counter if placeholder_level == level else 0,
                )

                formatted_value = format_counter(
                    counter_value,
                    placeholder_format,
                )

                marker = marker.replace(
                    placeholder,
                    formatted_value,
                )

            return marker

    return None