/**
 * RAG retrieval tool — allows the AI to search the user's uploaded knowledge base.
 */
import { tool } from "ai";
import { z } from "zod";
import type { ToolDefinition } from "./registry";
import { vectorStore, embedText } from "@/app/lib/rag";

export const ragSearchTool: ToolDefinition = {
  tool: tool({
    description:
      "Search the user's uploaded knowledge base documents for relevant information. " +
      "Use this tool when the user asks questions that may be answered by their uploaded documents, " +
      "or when you need to find specific information from the knowledge base.",
    parameters: z.object({
      query: z
        .string()
        .describe("The search query to find relevant information in the knowledge base"),
      topK: z
        .number()
        .optional()
        .default(5)
        .describe("Maximum number of results to return (default: 5)"),
    }),
    execute: async ({ query, topK }) => {
      const count = await vectorStore.count();
      if (count === 0) {
        return {
          results: [],
          message: "No documents have been uploaded to the knowledge base yet.",
        };
      }

      const queryEmbedding = await embedText(query);
      const results = await vectorStore.search(queryEmbedding, { topK });

      if (results.length === 0) {
        return {
          results: [],
          message: "No relevant results found in the knowledge base for this query.",
        };
      }

      return {
        results: results.map((r) => ({
          content: r.text,
          source: r.source,
          relevanceScore: Math.round(r.score * 100) / 100,
        })),
        message: `Found ${results.length} relevant chunk(s) from the knowledge base.`,
      };
    },
  }),
};
