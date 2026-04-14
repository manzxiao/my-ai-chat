/**
 * In-memory vector store for RAG.
 * Stores document chunks with their embeddings for similarity search.
 * Persists to a JSON file so data survives server restarts during dev.
 */
import { readFile, writeFile, mkdir } from "fs/promises";
import path from "path";

export interface StoredChunk {
  id: string;
  text: string;
  source: string;
  embedding: number[];
  startOffset: number;
  createdAt: number;
}

export interface SearchResult {
  text: string;
  source: string;
  score: number;
}

/** Cosine similarity between two vectors */
function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : dot / denom;
}

const STORE_DIR = path.join(process.cwd(), ".rag-store");
const STORE_FILE = path.join(STORE_DIR, "vectors.json");

class VectorStore {
  private chunks: StoredChunk[] = [];
  private loaded = false;

  private async ensureLoaded() {
    if (this.loaded) return;
    try {
      const data = await readFile(STORE_FILE, "utf-8");
      this.chunks = JSON.parse(data);
    } catch {
      this.chunks = [];
    }
    this.loaded = true;
  }

  private async persist() {
    await mkdir(STORE_DIR, { recursive: true });
    await writeFile(STORE_FILE, JSON.stringify(this.chunks), "utf-8");
  }

  async addChunks(chunks: StoredChunk[]): Promise<void> {
    await this.ensureLoaded();
    this.chunks.push(...chunks);
    await this.persist();
  }

  /**
   * Search for the most similar chunks to a query embedding.
   * Returns top-k results above the minimum similarity threshold.
   */
  async search(
    queryEmbedding: number[],
    options: { topK?: number; minScore?: number } = {}
  ): Promise<SearchResult[]> {
    const { topK = 5, minScore = 0.3 } = options;
    await this.ensureLoaded();

    if (this.chunks.length === 0) return [];

    const scored = this.chunks
      .map((chunk) => ({
        text: chunk.text,
        source: chunk.source,
        score: cosineSimilarity(queryEmbedding, chunk.embedding),
      }))
      .filter((r) => r.score >= minScore)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);

    return scored;
  }

  /** List all unique source documents */
  async listSources(): Promise<{ source: string; chunkCount: number; addedAt: number }[]> {
    await this.ensureLoaded();
    const sourceMap = new Map<string, { count: number; earliest: number }>();
    for (const chunk of this.chunks) {
      const existing = sourceMap.get(chunk.source);
      if (existing) {
        existing.count++;
        existing.earliest = Math.min(existing.earliest, chunk.createdAt);
      } else {
        sourceMap.set(chunk.source, { count: 1, earliest: chunk.createdAt });
      }
    }
    return Array.from(sourceMap.entries()).map(([source, info]) => ({
      source,
      chunkCount: info.count,
      addedAt: info.earliest,
    }));
  }

  /** Remove all chunks from a specific source */
  async removeSource(source: string): Promise<number> {
    await this.ensureLoaded();
    const before = this.chunks.length;
    this.chunks = this.chunks.filter((c) => c.source !== source);
    const removed = before - this.chunks.length;
    if (removed > 0) await this.persist();
    return removed;
  }

  /** Get total chunk count */
  async count(): Promise<number> {
    await this.ensureLoaded();
    return this.chunks.length;
  }
}

/** Singleton vector store instance */
export const vectorStore = new VectorStore();
