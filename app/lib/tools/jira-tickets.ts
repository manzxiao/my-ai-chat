import { tool } from 'ai';
import { z } from 'zod';
import type { ToolDefinition } from './registry';

/**
 * Example: Jira ticket lookup tool.
 * Replace the execute function with your actual Jira API call.
 */
export const jiraTicketsTool: ToolDefinition = {
  needsApproval: true,
  tool: tool({
    description: 'Search Jira tickets by project key or query',
    inputSchema: z.object({
      projectKey: z.string().describe('Jira project key, e.g. "PROJ"'),
      query: z.string().optional().describe('Optional JQL or keyword filter'),
      maxResults: z.number().default(10).describe('Max number of results'),
    }),
    needsApproval: true,
    execute: async ({ projectKey, query, maxResults }) => {
      // TODO: Replace with actual Jira API call
      // Example: const response = await fetch(`${JIRA_BASE_URL}/rest/api/3/search?jql=project=${projectKey}`, { headers: { Authorization: `Basic ${JIRA_TOKEN}` } });
      return {
        projectKey,
        query: query ?? '',
        tickets: [
          { key: `${projectKey}-101`, summary: 'Example ticket 1', status: 'In Progress' },
          { key: `${projectKey}-102`, summary: 'Example ticket 2', status: 'Done' },
        ],
        total: 2,
        maxResults,
      };
    },
  }),
};
