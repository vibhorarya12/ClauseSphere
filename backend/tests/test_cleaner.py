from app.ai.ingestion.cleaner import clean_text


sample_text = """
    Payment     shall be made

    within 30 days.
"""

cleaned_text = clean_text(sample_text)

print("Before:", repr(sample_text))
print("After:", repr(cleaned_text))
