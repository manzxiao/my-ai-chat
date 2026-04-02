import { streamText, UIMessage, convertToModelMessages, pruneMessages, stepCountIs } from "ai";
import { createVertex } from "@ai-sdk/google-vertex";
import { createVertexAnthropic } from "@ai-sdk/google-vertex/anthropic";

import { getStreamTextLifecycleDemoOptions, logIncomingMessages } from "@/app/lib/ai/lifecycle-demo-hooks";
import { getChatModelSpec } from "@/app/lib/chat-models";
import { getToolsForStream } from "@/app/lib/tools/registry";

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
  const { messages, sessionId, modelId }: { messages: UIMessage[]; sessionId?: string; modelId?: string } =
    await req.json();

  logIncomingMessages(messages);

  const { tools, cleanup } = await getToolsForStream({ sessionId });

  const { onFinish: lifecycleOnFinish, ...lifecycleDemo } = getStreamTextLifecycleDemoOptions();

  const spec = getChatModelSpec(modelId);
  const languageModel = spec.provider === "gemini" ? vertex(spec.id) : vertexAnthropic(spec.id);

  // Vercel AI SDK: shrink context before the model call — avoids exceeding context limits
  // when long chats + large tool outputs accumulate (see pruneMessages + prepareStep in docs).
  const modelMessages = await convertToModelMessages(messages);
  const prunedMessages = pruneMessages({
    messages: modelMessages,
    reasoning: "before-last-message", // 保留最后一条消息的推理
    toolCalls: "before-last-2-messages", // 保留最后两条工具调用的消息
    emptyMessages: "remove", // 删除空消息
  });

  const result = streamText({
    model: languageModel,
    messages: prunedMessages,
    stopWhen: stepCountIs(5),
    tools,
    ...lifecycleDemo,
    onFinish: async (event) => {
      await lifecycleOnFinish?.(event);
      await cleanup();
    },
  });

  return result.toUIMessageStreamResponse();
}
