import type { Tool } from "ai";
import { createMCPClient } from "@ai-sdk/mcp";

/** Same shape as `MCPServerConfig` in registry (Streamable HTTP → `type: "http"`). */
export type BigQueryMcpServerConfig = {
  name: string;
  transport: {
    type: "http";
    url: string;
    headers?: Record<string, string>;
  };
};

/**
 * BigQuery MCP over Streamable HTTP — mirrors Java:
 *   StreamableHttpServerParameters.builder().url(bigqueryMcpServiceUrl).build()
 *   + McpToolset.getTools(...)
 *
 * Env:
 *   BIGQUERY_MCP_SERVICE_URL — MCP endpoint (set to enable)
 *   BIGQUERY_MCP_HEADERS — optional JSON object, e.g. {"Authorization":"Bearer ..."}
 */
function parseOptionalHeaders(): Record<string, string> | undefined {
  const raw = process.env.BIGQUERY_MCP_HEADERS?.trim();
  if (!raw) return undefined;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const out: Record<string, string> = {};
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === "string") out[k] = v;
      }
      return Object.keys(out).length > 0 ? out : undefined;
    }
  } catch {
    console.warn("[bigquery-mcp] BIGQUERY_MCP_HEADERS is not valid JSON object");
  }
  return undefined;
}

/** Server entry for {@link getToolsForStream} — same transport as Java Streamable HTTP. */
export function getBigQueryMcpServerConfig(): BigQueryMcpServerConfig | null {
  const url = process.env.BIGQUERY_MCP_SERVICE_URL?.trim();
  if (!url) return null;

  const headers = parseOptionalHeaders();
  return {
    name: "bigquery",
    transport: {
      type: "http",
      url,
      ...(headers ? { headers } : {}),
    },
  };
}

export type BigQueryMcpIntegration = {
  /** Prefixed as `bigquery_<toolName>` to match registry naming. */
  tools: Record<string, Tool>;
  /** Call when done (like try-with-resources on McpToolset). */
  close: () => Promise<void>;
};

/**
 * One-shot: connect, list tools, return handles — equivalent to Java
 * `integrateBiqQueryMCP()` returning `List<BaseTool>`.
 *
 * Prefer wiring {@link getBigQueryMcpServerConfig} into `mcpServers` so
 * {@link getToolsForStream} owns one client per request and `cleanup()` closes it.
 */
export async function integrateBigQueryMcp(): Promise<BigQueryMcpIntegration> {
  const cfg = getBigQueryMcpServerConfig();
  if (!cfg) {
    return { tools: {}, close: async () => {} };
  }

  const client = await createMCPClient({ transport: cfg.transport });
  try {
    const mcpTools = await client.tools();
    const tools: Record<string, Tool> = {};
    for (const [name, tool] of Object.entries(mcpTools)) {
      tools[`${cfg.name}_${name}`] = tool;
    }
    return {
      tools,
      close: () => client.close(),
    };
  } catch (err) {
    await client.close().catch(() => {});
    throw err;
  }
}
