import { streamText, UIMessage, convertToModelMessages, pruneMessages, stepCountIs } from "ai";

import { getStreamTextLifecycleDemoOptions, logIncomingMessages } from "@/app/lib/ai/lifecycle-demo-hooks";
import { vertex, vertexAnthropic } from "@/app/lib/ai/vertex-models";
import { getChatModelSpec } from "@/app/lib/chat-models";
import { getToolsForStream } from "@/app/lib/tools/registry";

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
    stopWhen: stepCountIs(10),
    tools,
    ...lifecycleDemo,
    onFinish: async (event) => {
      await lifecycleOnFinish?.(event);
      await cleanup();
    },
  });

  return result.toUIMessageStreamResponse();
}
