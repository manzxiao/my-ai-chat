/**
 * GET  /api/rag/sources — List all indexed documents.
 * DELETE /api/rag/sources — Remove a specific source (pass ?source=filename).
 */
import { NextResponse } from "next/server";
import { vectorStore } from "@/app/lib/rag";

export async function GET() {
  try {
    const sources = await vectorStore.listSources();
    const totalChunks = await vectorStore.count();
    return NextResponse.json({ sources, totalChunks });
  } catch (error) {
    console.error("RAG sources error:", error);
    return NextResponse.json(
      { error: "Failed to list sources" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const source = searchParams.get("source");

    if (!source) {
      return NextResponse.json(
        { error: "Missing 'source' query parameter" },
        { status: 400 }
      );
    }

    const removed = await vectorStore.removeSource(source);
    return NextResponse.json({
      success: true,
      message: `Removed ${removed} chunk(s) from "${source}".`,
    });
  } catch (error) {
    console.error("RAG delete error:", error);
    return NextResponse.json(
      { error: "Failed to remove source" },
      { status: 500 }
    );
  }
}
