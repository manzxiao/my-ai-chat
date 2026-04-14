import type { Tool } from 'ai';
import { createMCPClient } from '@ai-sdk/mcp';

export interface ToolDefinition {
  tool: Tool;
  needsApproval?: boolean;
}

export interface MCPServerConfig {
  /** Display name */
  name: string;
  /** Transport config: HTTP, SSE, or custom */
  transport:
    | { type: 'http'; url: string; headers?: Record<string, string> }
    | { type: 'sse'; url: string; headers?: Record<string, string> };
}

/**
 * Tool registry — import and register all tools here.
 * To add a new tool, create a file in this directory and add it to the `tools` object below.
 */
import { getBigQueryMcpServerConfig } from './bigquery-mcp';
import { weatherTool } from './weather';
import { convertFahrenheitToCelsiusTool } from './convert-temperature';
import { jiraTicketsTool } from './jira-tickets';
import { createAgentConfigTool } from './agent-config';
import { ragSearchTool } from './rag-search';

/** Static (local) tools — tools that don't need request context */
const staticTools: Record<string, ToolDefinition> = {
  weather: weatherTool,
  convertFahrenheitToCelsius: convertFahrenheitToCelsiusTool,
  jiraTickets: jiraTicketsTool,
  ragSearch: ragSearchTool,
};

export interface StreamContext {
  sessionId?: string;
}

const bigQueryMcpServer = getBigQueryMcpServerConfig();

/**
 * MCP servers to connect to.
 * BigQuery MCP (Streamable HTTP) is appended when BIGQUERY_MCP_SERVICE_URL is set.
 */
export const mcpServers: MCPServerConfig[] = [
  // DeepWiki — public MCP server for querying GitHub repo documentation
  // Tools: read_wiki_structure, read_wiki_contents, ask_question
  {
    name: 'deepwiki',
    transport: { type: 'http', url: 'https://mcp.deepwiki.com/mcp' },
  },
  ...(bigQueryMcpServer ? [bigQueryMcpServer] : []),
];

/**
 * Build all tools (static + MCP) for streamText().
 * Creates MCP clients, fetches their tools, and merges with static tools.
 * Returns { tools, cleanup } — call cleanup() after the stream finishes.
 */
export async function getToolsForStream(context: StreamContext = {}) {
  const allTools: Record<string, Tool> = {};

  // Add static tools
  for (const [name, def] of Object.entries(staticTools)) {
    allTools[name] = def.tool;
  }

  // Add context-aware tools
  const agentConfig = createAgentConfigTool(context.sessionId);
  allTools['agentConfig'] = agentConfig.tool;

  // Connect to MCP servers and collect their tools
  const clients: Awaited<ReturnType<typeof createMCPClient>>[] = [];

  for (const server of mcpServers) {
    try {
      const client = await createMCPClient({ transport: server.transport });
      clients.push(client);
      const mcpTools = await client.tools();
      for (const [name, tool] of Object.entries(mcpTools)) {
        allTools[`${server.name}_${name}`] = tool;
      }
      console.info(`MCP connected: ${server.name} (${Object.keys(mcpTools).length} tools)`);
    } catch (err) {
      console.error(`MCP connection failed: ${server.name}`, err);
    }
  }

  const cleanup = async () => {
    for (const client of clients) {
      await client.close().catch(() => {});
    }
  };

  return { tools: allTools, cleanup };
}
