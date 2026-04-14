/**
 * Vertex AI embeddings helper.
 * Uses the text-embedding model from Google Vertex AI.
 */
import { embed, embedMany } from "ai";
import { vertex } from "@/app/lib/ai/vertex-models";

const EMBEDDING_MODEL = "text-embedding-005";

/**
 * Embed a single text string and return its vector.
 */
export async function embedText(text: string): Promise<number[]> {
  const { embedding } = await embed({
    model: vertex.textEmbeddingModel(EMBEDDING_MODEL),
    value: text,
  });
  return embedding;
}

/**
 * Embed multiple text strings in one batch call.
 */
export async function embedTexts(texts: string[]): Promise<number[][]> {
  const { embeddings } = await embedMany({
    model: vertex.textEmbeddingModel(EMBEDDING_MODEL),
    values: texts,
  });
  return embeddings;
}
