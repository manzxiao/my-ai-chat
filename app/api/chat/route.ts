import { streamText, UIMessage, convertToModelMessages, tool, generateText, stepCountIs } from "ai";
import { createVertex } from "@ai-sdk/google-vertex";
import { createVertexAnthropic } from "@ai-sdk/google-vertex/anthropic";
import { type GoogleLanguageModelOptions } from "@ai-sdk/google";

import { z } from "zod";

// Load Google Cloud credentials from environment variables or JSON file
function loadGoogleCredentials() {
  // Priority 1: Load from individual environment variables (recommended for production)
  if (
    process.env.GOOGLE_CREDENTIALS_TYPE &&
    process.env.GOOGLE_CREDENTIALS_PROJECT_ID &&
    process.env.GOOGLE_CREDENTIALS_PRIVATE_KEY_ID &&
    process.env.GOOGLE_CREDENTIALS_PRIVATE_KEY &&
    process.env.GOOGLE_CREDENTIALS_CLIENT_EMAIL &&
    process.env.GOOGLE_CREDENTIALS_CLIENT_ID
  ) {
    // Fix private key format: replace literal \n with actual newlines
    // This is necessary because environment variables may store \n as a string
    let privateKey = process.env.GOOGLE_CREDENTIALS_PRIVATE_KEY;

    // Handle both cases: actual newlines and escaped \n strings
    if (privateKey.includes("\\n")) {
      privateKey = privateKey.replace(/\\n/g, "\n");
    }

    return {
      type: process.env.GOOGLE_CREDENTIALS_TYPE,
      project_id: process.env.GOOGLE_CREDENTIALS_PROJECT_ID,
      private_key_id: process.env.GOOGLE_CREDENTIALS_PRIVATE_KEY_ID,
      private_key: privateKey,
      client_email: process.env.GOOGLE_CREDENTIALS_CLIENT_EMAIL,
      client_id: process.env.GOOGLE_CREDENTIALS_CLIENT_ID,
      universe_domain: process.env.GOOGLE_CREDENTIALS_UNIVERSE_DOMAIN || "googleapis.com",
    };
  }

  throw new Error(
    "Google credentials not found. Please set either:\n" +
      "  - Individual environment variables (GOOGLE_CREDENTIALS_*)\n" +
      "  - Or GOOGLE_APPLICATION_CREDENTIALS pointing to a JSON file",
  );
}

// Shared credentials and config
const sharedConfig = (() => {
  const credentials = loadGoogleCredentials();
  const project = process.env.GOOGLE_VERTEX_PROJECT || credentials.project_id;
  const location = process.env.GOOGLE_VERTEX_LOCATION || "us-central1";

  console.info("Google Vertex AI config loaded", {
    project,
    location,
    client_email: credentials.client_email,
  });

  return {
    project,
    location,
    googleAuthOptions: {
      credentials: {
        type: credentials.type || "service_account",
        project_id: credentials.project_id,
        private_key_id: credentials.private_key_id,
        private_key: credentials.private_key,
        client_email: credentials.client_email,
        client_id: credentials.client_id,
        universe_domain: credentials.universe_domain,
      },
    },
  };
})();

// Create Vertex provider instance for Gemini models
const vertex = createVertex(sharedConfig);

// Create Vertex Anthropic provider instance for Claude models
const vertexAnthropic = createVertexAnthropic(sharedConfig);

export async function POST(req: Request) {
  const { messages }: { messages: UIMessage[] } = await req.json();

  // const result = streamText({
  //   // model: vertex("gemini-3-flash-preview"),
  //   model: vertexAnthropic("claude-haiku-4-5@20251001"),
  //   messages: await convertToModelMessages(messages),
  //   tools: {
  //     weather: tool({
  //       description: "Get the weather in a location (fahrenheit)",
  //       inputSchema: z.object({
  //         location: z.string().describe("The location to get the weather for"),
  //       }),
  //       execute: async ({ location }) => {
  //         const temperature = Math.round(Math.random() * (90 - 32) + 32);
  //         return {
  //           location,
  //           temperature,
  //         };
  //       },
  //     }),
  //   },
  // });
  // return result.toUIMessageStreamResponse();

  // const result = streamText({
  //   model: vertex("gemini-3-flash-preview"), // Or other supported model via Vertex
  //   providerOptions: {
  //     vertex: {
  //       thinkingConfig: {
  //         includeThoughts: true,
  //         // thinkingBudget: 2048, // Optional
  //       },
  //     } satisfies GoogleLanguageModelOptions,
  //   },
  //   prompt: "Explain quantum computing in simple terms.",
  // });

  // return result.toUIMessageStreamResponse();

  const result = streamText({
    model: vertex("gemini-3-flash-preview"),
    messages: await convertToModelMessages(messages),
    stopWhen: stepCountIs(5),
    tools: {
      weather: tool({
        description: "Get the weather in a location (fahrenheit)",
        inputSchema: z.object({
          location: z.string().describe("The location to get the weather for"),
        }),
        needsApproval: true,
        execute: async ({ location }) => {
          const temperature = Math.round(Math.random() * (90 - 32) + 32);
          return {
            location,
            temperature,
          };
        },
      }),
      convertFahrenheitToCelsius: tool({
        description: "Convert a temperature in fahrenheit to celsius",
        inputSchema: z.object({
          temperature: z.number().describe("The temperature in fahrenheit to convert"),
        }),
        execute: async ({ temperature }) => {
          const celsius = Math.round((temperature - 32) * (5 / 9));
          return {
            celsius,
          };
        },
      }),
    },
  });

  return result.toUIMessageStreamResponse();
}
