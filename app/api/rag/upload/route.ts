/**
 * POST /api/rag/upload — Upload documents to the RAG knowledge base.
 * Accepts multipart form data with files (text, markdown, etc.)
 * Chunks and embeds the documents, then stores them in the vector store.
 */
import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import {
  chunkText,
  extractText,
  embedTexts,
  vectorStore,
  type StoredChunk,
} from "@/app/lib/rag";

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];

    if (files.length === 0) {
      return NextResponse.json(
        { error: "No files provided" },
        { status: 400 }
      );
    }

    const results: { source: string; chunks: number }[] = [];

    for (const file of files) {
      const content = await file.text();
      const text = extractText(content, file.name);

      if (!text) {
        results.push({ source: file.name, chunks: 0 });
        continue;
      }

      const chunks = chunkText(text, file.name);

      if (chunks.length === 0) {
        results.push({ source: file.name, chunks: 0 });
        continue;
      }

      // Embed all chunks in batch
      const embeddings = await embedTexts(chunks.map((c) => c.text));

      const storedChunks: StoredChunk[] = chunks.map((chunk, i) => ({
        id: nanoid(),
        text: chunk.text,
        source: chunk.source,
        embedding: embeddings[i],
        startOffset: chunk.startOffset,
        createdAt: Date.now(),
      }));

      await vectorStore.addChunks(storedChunks);
      results.push({ source: file.name, chunks: storedChunks.length });
    }

    const totalChunks = results.reduce((sum, r) => sum + r.chunks, 0);

    return NextResponse.json({
      success: true,
      message: `Indexed ${totalChunks} chunk(s) from ${files.length} file(s).`,
      files: results,
    });
  } catch (error) {
    console.error("RAG upload error:", error);
    return NextResponse.json(
      { error: "Failed to process documents" },
      { status: 500 }
    );
  }
}
