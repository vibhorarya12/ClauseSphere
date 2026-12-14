
from typing import Annotated, TypedDict
from langgraph.graph import StateGraph, START, END

from langgraph_basics import ClauseSphereState
def final_response(state: ClauseSphereState):
    print("Final Response Node executed.")

    return {
        "agent_results": {
            "summary": "All contract analyses completed."
        }
    }

def merge_results(existing: dict, new: dict) -> dict:
    return {**existing, **new}


class ClauseSphereState(TypedDict):
    agent_results: Annotated[dict, merge_results]


def payment_agent(state: ClauseSphereState):
    print("Payment Agent executed.")

    return {
        "agent_results": {
            "payment": "Payment terms differ."
        }
    }


def liability_agent(state: ClauseSphereState):
    print("Liability Agent executed.")

    return {
        "agent_results": {
            "liability": "Liability caps match."
        }
    }


builder = StateGraph(ClauseSphereState)

builder.add_node("payment_agent", payment_agent)
builder.add_node("liability_agent", liability_agent)
builder.add_node("final_response", final_response)

builder.add_edge(START, "payment_agent")
builder.add_edge(START, "liability_agent")

builder.add_edge(
    ["payment_agent", "liability_agent"],
    "final_response"
)

builder.add_edge("final_response", END)

graph = builder.compile()

result = graph.invoke({
    "agent_results": {}
})

print("\nFinal results:")
print(result["agent_results"])
