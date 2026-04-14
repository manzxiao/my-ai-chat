/**
 * Simple text chunking utilities for RAG.
 * Splits documents into overlapping chunks for embedding.
 */

export interface TextChunk {
  text: string;
  /** Character offset in the original document */
  startOffset: number;
  /** Source document identifier */
  source: string;
}

/**
 * Split text into overlapping chunks by character count.
 * Uses paragraph/sentence boundaries when possible to avoid splitting mid-sentence.
 */
export function chunkText(
  text: string,
  source: string,
  options: { chunkSize?: number; overlap?: number } = {}
): TextChunk[] {
  const { chunkSize = 1000, overlap = 200 } = options;

  if (!text || text.trim().length === 0) return [];

  // If text is shorter than one chunk, return as-is
  if (text.length <= chunkSize) {
    return [{ text: text.trim(), startOffset: 0, source }];
  }

  const chunks: TextChunk[] = [];
  let start = 0;

  while (start < text.length) {
    let end = Math.min(start + chunkSize, text.length);

    // Try to break at paragraph boundary
    if (end < text.length) {
      const paragraphBreak = text.lastIndexOf("\n\n", end);
      if (paragraphBreak > start + chunkSize * 0.5) {
        end = paragraphBreak + 2;
      } else {
        // Try sentence boundary
        const sentenceBreak = text.lastIndexOf(". ", end);
        if (sentenceBreak > start + chunkSize * 0.5) {
          end = sentenceBreak + 2;
        }
      }
    }

    const chunk = text.slice(start, end).trim();
    if (chunk.length > 0) {
      chunks.push({ text: chunk, startOffset: start, source });
    }

    start = end - overlap;
    if (start >= text.length) break;
    // Avoid infinite loop if overlap >= actual chunk length
    if (start <= chunks[chunks.length - 1]?.startOffset) {
      start = end;
    }
  }

  return chunks;
}

/**
 * Extract plain text from common document formats.
 * For now, handles plain text and markdown.
 * PDF parsing can be added later with a dedicated library.
 */
export function extractText(content: string, _filename: string): string {
  // For markdown/text, strip excessive whitespace but preserve structure
  return content.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
