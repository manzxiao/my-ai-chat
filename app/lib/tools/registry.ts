import type { Tool } from 'ai';

export interface ToolDefinition {
  tool: Tool;
  needsApproval?: boolean;
}

/**
 * Tool registry — import and register all tools here.
 * To add a new tool, create a file in this directory and add it to the `tools` object below.
 */
import { weatherTool } from './weather';
import { convertFahrenheitToCelsiusTool } from './convert-temperature';
import { jiraTicketsTool } from './jira-tickets';

export const tools: Record<string, ToolDefinition> = {
  weather: weatherTool,
  convertFahrenheitToCelsius: convertFahrenheitToCelsiusTool,
  jiraTickets: jiraTicketsTool,
};

/**
 * Build the tools config object for streamText().
 * Returns tools with needsApproval applied.
 */
export function getToolsForStream() {
  const result: Record<string, Tool> = {};
  for (const [name, def] of Object.entries(tools)) {
    result[name] = def.tool;
  }
  return result;
}
