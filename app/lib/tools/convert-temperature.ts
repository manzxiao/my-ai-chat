import { tool } from 'ai';
import { z } from 'zod';
import type { ToolDefinition } from './registry';

export const convertFahrenheitToCelsiusTool: ToolDefinition = {
  tool: tool({
    description: 'Convert a temperature in fahrenheit to celsius',
    inputSchema: z.object({
      temperature: z.number().describe('The temperature in fahrenheit to convert'),
    }),
    execute: async ({ temperature }) => {
      const celsius = Math.round((temperature - 32) * (5 / 9));
      return { celsius };
    },
  }),
};
