import { tool } from 'ai';
import { z } from 'zod';
import type { ToolDefinition } from './registry';

export const weatherTool: ToolDefinition = {
  needsApproval: true,
  tool: tool({
    description: 'Get the weather in a location (fahrenheit)',
    inputSchema: z.object({
      location: z.string().describe('The location to get the weather for'),
    }),
    needsApproval: true,
    execute: async ({ location }) => {
      const temperature = Math.round(Math.random() * (90 - 32) + 32);
      return { location, temperature };
    },
  }),
};
