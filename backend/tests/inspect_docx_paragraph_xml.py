from docx import Document

document = Document("sample_documents/vendor_agreement.docx")

paragraph = document.paragraphs[43]

print("TEXT:")
print(paragraph.text)

print("\nXML:")
print(paragraph._p.xml)