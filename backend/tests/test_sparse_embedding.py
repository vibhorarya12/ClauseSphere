from FlagEmbedding import BGEM3FlagModel

model = BGEM3FlagModel(
    "BAAI/bge-m3",
    use_fp16=False,
)

text = "The Vendor shall pay the Customer within thirty days."

output = model.encode(
    [text],
    return_dense=True,
    return_sparse=True,
    return_colbert_vecs=False,
)

print("Dense vector dimensions:", len(output["dense_vecs"][0]))
print("Sparse vector:", output["lexical_weights"][0])
print("Sparse terms:", len(output["lexical_weights"][0]))