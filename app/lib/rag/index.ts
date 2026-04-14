/**
 * RAG module — public API.
 */
export { embedText, embedTexts } from "./embeddings";
export { chunkText, extractText, type TextChunk } from "./chunking";
export {
  vectorStore,
  type StoredChunk,
  type SearchResult,
} from "./vector-store";
