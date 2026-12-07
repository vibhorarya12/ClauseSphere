
from app.ai.retrieval.retriever import retrieve_chunks
from app.ai.retrieval.reranker import rerank_chunks
from app.ai.retrieval.evaluator import precision_at_k, recall_at_k

from tests.retrieval_eval_cases import RETRIEVAL_EVAL_CASES


DOCUMENT_ID = "e289fab3-f838-4f10-a24e-8fbe217bac89"

CANDIDATE_K = 20
FINAL_K = 10


def print_ranking(title: str, chunks: list[dict], reranked: bool = False):
    print(f"\n{'=' * 80}")
    print(title)
    print("=" * 80)

    for rank, chunk in enumerate(chunks, start=1):
        metadata = chunk.get("metadata", {})

        chunk_index = chunk.get("chunk_index")
        section = metadata.get("section_heading", "Unknown section")

        score = (
            chunk.get("rerank_score")
            if reranked
            else chunk.get("score")
        )

        content = chunk.get("text", "").replace("\n", " ")

        print(f"\nRank: {rank}")
        print(f"Chunk: {chunk_index}")
        print(f"Section: {section}")
        print(f"Score: {score}")
        print(f"Content: {content[:300]}")


def evaluate_ranking(chunks: list[dict], relevant_indices: list[int]):
    precision = precision_at_k(chunks, relevant_indices, FINAL_K)
    recall = recall_at_k(chunks, relevant_indices, FINAL_K)

    return precision, recall


def run_evaluation():
    for case_number, case in enumerate(RETRIEVAL_EVAL_CASES, start=1):
        question = case["question"]
        relevant_indices = case["relevant_chunk_indices"]

        print("\n\n" + "#" * 80)
        print(f"CASE {case_number}: {question}")
        print("#" * 80)

        # Step 1: Retrieve a larger candidate pool.
        candidates = retrieve_chunks(
            query=question,
            document_id=DOCUMENT_ID,
            top_k=CANDIDATE_K,
        )

        # Step 2: Keep the original Qdrant ranking.
        original_ranking = candidates[:FINAL_K]

        # Step 3: Rerank the same candidates using BGE.
        reranked_candidates = rerank_chunks(question, candidates)
        reranked_ranking = reranked_candidates[:FINAL_K]

        # Step 4: Display both rankings.
        print_ranking("HYBRID RETRIEVAL RANKING", original_ranking)
        print_ranking("BGE RERANKER RANKING", reranked_ranking, reranked=True)

        # Step 5: Compare evaluation metrics.
        original_precision, original_recall = evaluate_ranking(
            original_ranking, relevant_indices
        )

        reranked_precision, reranked_recall = evaluate_ranking(
            reranked_ranking, relevant_indices
        )

        print("\n" + "=" * 80)
        print("METRIC COMPARISON")
        print("=" * 80)

        print(
            f"{'Metric':<20}"
            f"{'Hybrid Search':<20}"
            f"{'After Reranking':<20}"
        )

        print("-" * 60)

        print(
            f"{'Precision@10':<20}"
            f"{original_precision:<20.2f}"
            f"{reranked_precision:<20.2f}"
        )

        print(
            f"{'Recall@10':<20}"
            f"{original_recall:<20.2f}"
            f"{reranked_recall:<20.2f}"
        )


if __name__ == "__main__":
    run_evaluation()
