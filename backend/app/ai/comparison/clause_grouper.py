from collections import defaultdict

from app.ai.comparison.clause_schemas import NormalizedClause


def group_clauses_by_topic(
    clauses: list[NormalizedClause],
) -> dict[str, dict[str, list[NormalizedClause]]]:

    grouped = defaultdict(lambda: defaultdict(list))

    for clause in clauses:
        grouped[clause.topic][clause.document_id].append(clause)

    return {
        topic: dict(documents)
        for topic, documents in grouped.items()
    }