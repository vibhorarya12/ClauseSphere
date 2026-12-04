
from pathlib import Path

from docx import Document
from docx.oxml.ns import qn


file_path = Path("sample_documents/vendor_agreement.docx")
document = Document(file_path)

print("\n========== PARAGRAPH NUMBERING ==========\n")

for index, paragraph in enumerate(document.paragraphs, start=1):
    text = paragraph.text.strip()

    if not text:
        continue

    p_properties = paragraph._p.pPr
    numbering = (
        p_properties.numPr
        if p_properties is not None
        else None
    )

    num_id = None
    level = None

    if numbering is not None:
        if numbering.numId is not None:
            num_id = numbering.numId.val

        if numbering.ilvl is not None:
            level = numbering.ilvl.val

    print(f"Paragraph: {index}")
    print(f"Style: {paragraph.style.name}")
    print(f"Style ID: {paragraph.style.style_id}")
    print(f"Text: {text[:100]}")
    print(f"numId: {num_id}")
    print(f"ilvl: {level}")
    print("-" * 60)


print("\n========== NUMBERING DEFINITIONS ==========\n")

numbering_xml = document.part.numbering_part.element

for abstract_num in numbering_xml.findall(qn("w:abstractNum")):
    abstract_id = abstract_num.get(qn("w:abstractNumId"))

    for level_element in abstract_num.findall(qn("w:lvl")):
        level_id = level_element.get(qn("w:ilvl"))

        num_format = level_element.find(qn("w:numFmt"))
        level_text = level_element.find(qn("w:lvlText"))

        print(
            f"Abstract ID: {abstract_id}, "
            f"Level: {level_id}, "
            f"Format: {num_format.get(qn('w:val')) if num_format is not None else None}, "
            f"Level text: {level_text.get(qn('w:val')) if level_text is not None else None}"
        )


print("\n========== NUMBERING INSTANCE MAPPING ==========\n")

for num in numbering_xml.findall(qn("w:num")):
    num_id = num.get(qn("w:numId"))

    abstract_num_id_element = num.find(qn("w:abstractNumId"))
    abstract_num_id = (
        abstract_num_id_element.get(qn("w:val"))
        if abstract_num_id_element is not None
        else None
    )

    print(
        f"numId: {num_id} -> "
        f"abstractNumId: {abstract_num_id}"
    )

    for override in num.findall(qn("w:lvlOverride")):
        print(
            "  Level override:",
            override.get(qn("w:ilvl"))
        )


print("\n========== NUMBERING LEVEL DETAILS ==========\n")

for num in numbering_xml.findall(qn("w:num")):
    num_id = num.get(qn("w:numId"))

    abstract_element = num.find(qn("w:abstractNumId"))
    abstract_id = abstract_element.get(qn("w:val"))

    abstract_num = next(
        (
            item
            for item in numbering_xml.findall(qn("w:abstractNum"))
            if item.get(qn("w:abstractNumId")) == abstract_id
        ),
        None
    )

    print(f"\nnumId={num_id}, abstractNumId={abstract_id}")

    if abstract_num is None:
        continue

    for level in abstract_num.findall(qn("w:lvl")):
        level_id = level.get(qn("w:ilvl"))

        start = level.find(qn("w:start"))
        num_format = level.find(qn("w:numFmt"))
        level_text = level.find(qn("w:lvlText"))

        print(
            f"  Level={level_id}, "
            f"Start={start.get(qn('w:val')) if start is not None else 'default'}, "
            f"Format={num_format.get(qn('w:val')) if num_format is not None else None}, "
            f"Text={level_text.get(qn('w:val')) if level_text is not None else None}"
        )


document = Document("sample_documents/vendor_agreement.docx")

numbering_root = document.part.numbering_part.element

for abstract_num in numbering_root.findall(qn("w:abstractNum")):

    abstract_id = abstract_num.get(qn("w:abstractNumId"))

    print(f"\nAbstract Numbering ID: {abstract_id}")

    for level in abstract_num.findall(qn("w:lvl")):

        level_id = level.get(qn("w:ilvl"))

        number_format = level.find(qn("w:numFmt"))
        level_text = level.find(qn("w:lvlText"))

        format_value = (
            number_format.get(qn("w:val"))
            if number_format is not None
            else None
        )

        text_value = (
            level_text.get(qn("w:val"))
            if level_text is not None
            else None
        )

        print(
            f"Level: {level_id} | "
            f"Format: {format_value} | "
            f"lvlText: {text_value}"
        )