
from typing import TypedDict
from langgraph.graph import StateGraph, START, END


class ClauseSphereState(TypedDict):
    user_query: str
    document_ids: list[str]
    request_type: str
    selected_topics: list[str]
    retrieved_evidence: list[dict]
    agent_results: dict
    final_response: str


# Node 1: Simulate evidence retrieval
def retrieval_node(state: ClauseSphereState):
    print("Retrieval Node: Fetching contract evidence...")

    return {
        "retrieved_evidence": [
            {
                "document_id": "contract-001",
                "clause": "Payment due within 30 days."
            },
            {
                "document_id": "contract-002",
                "clause": "Payment due within 45 days."
            }
        ]
    }


# Node 2: Simulate contract comparison
def comparison_node(state: ClauseSphereState):
    print("Comparison Node: Comparing retrieved evidence...")

    evidence = state["retrieved_evidence"]

    return {
        "agent_results": {
            "payment_comparison": {
                "contract_1": evidence[0]["clause"],
                "contract_2": evidence[1]["clause"],
                "status": "DIFFERENT"
            }
        }
    }


# Build graph
builder = StateGraph(ClauseSphereState)

builder.add_node("retrieval", retrieval_node)
builder.add_node("comparison", comparison_node)

builder.add_edge(START, "retrieval")
builder.add_edge("retrieval", "comparison")
builder.add_edge("comparison", END)

graph = builder.compile()


# Initial state
initial_state: ClauseSphereState = {
    "user_query": "Compare payment terms.",
    "document_ids": ["contract-001", "contract-002"],
    "request_type": "comparison",
    "selected_topics": ["payment_terms"],
    "retrieved_evidence": [],
    "agent_results": {},
    "final_response": ""
}


result = graph.invoke(initial_state)

print("\nFinal workflow state:")
print(result)
