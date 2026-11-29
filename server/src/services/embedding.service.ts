import { pipeline, type FeatureExtractionPipeline } from "@huggingface/transformers";

export const embeddingModel =
  process.env.LOCAL_EMBEDDING_MODEL ?? "Xenova/all-MiniLM-L6-v2";

let extractorPromise: Promise<FeatureExtractionPipeline> | undefined;

async function getExtractor() {
  extractorPromise ??= pipeline("feature-extraction", embeddingModel, {
    dtype: "q8",
  }) as Promise<FeatureExtractionPipeline>;
  return extractorPromise;
}

export function isEmbeddingConfigured() {
  return process.env.VECTOR_SEARCH_ENABLED === "true";
}

export async function createEmbedding(text: string): Promise<number[] | null> {
  if (!text.trim()) return null;

  const extractor = await getExtractor();
  const output = await extractor(text, {
    pooling: "mean",
    normalize: true,
  });
  const values = Array.from(output.data as Float32Array);

  if (values.length !== 384 || values.some((value) => !Number.isFinite(value))) {
    throw new Error("Local embedding model did not return a valid 384-dimensional vector");
  }

  return values;
}
