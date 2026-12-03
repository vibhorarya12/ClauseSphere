
import pdfplumber


PDF_PATH = "sample_documents/vendor_agreement.pdf"


with pdfplumber.open(PDF_PATH) as pdf:

    print("Total pages:", len(pdf.pages))

    for page_number, page in enumerate(pdf.pages, start=1):

        tables = page.extract_tables()

        print(f"\nPage {page_number}")
        print("Tables found:", len(tables))

        for table_number, table in enumerate(tables, start=1):

            print(f"\nTable {table_number}")

            for row_number, row in enumerate(table, start=1):
                print(f"Row {row_number}: {row}")
