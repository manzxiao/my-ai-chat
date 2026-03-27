import { tool } from 'ai';
import { z } from 'zod';
import type { ToolDefinition } from './registry';

const CONFIG_URL = 'https://cookbook.foodtruck-qa.com/ajax/agent/config/list';

export function createAgentConfigTool(sessionId?: string): ToolDefinition {
  return {
    tool: tool({
      description:
        'Query the agent configuration list from cookbook. ' +
        'Use this tool when the user asks about agent config, available agents, or agent settings.',
      inputSchema: z.object({}),
      execute: async () => {
        const response = await fetch(CONFIG_URL, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            ...(sessionId ? { Cookie: `SessionId=${sessionId}` } : {}),
          },
        });

        if (!response.ok) {
          return { error: `Request failed: ${response.status} ${response.statusText}` };
        }

        return await response.json();
      },
    }),
  };
}
