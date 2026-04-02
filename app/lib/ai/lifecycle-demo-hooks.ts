/**
 * Demo: AI SDK streamText 生命周期（近似 before/after 链）
 * 开启：AI_CHAT_DEBUG_LIFECYCLE=1（服务端 .env.local）
 *
 * 单次生成大致顺序：
 * 1. experimental_onStart — 任意 LLM 调用前
 * 2. prepareStep — 每一步前（可改配置）
 * 3. experimental_onStepStart — 调用提供商前
 * 4. onChunk — 流式片段（仅记录 tool-call / tool-result / error）
 * 5. experimental_onToolCallStart — 工具 execute 前
 * 6. experimental_onToolCallFinish — 工具 execute 后
 * 7. onStepFinish — 每一步 LLM 结束
 * 8. onFinish — 全部步骤结束
 */
import type { ModelMessage, UIMessage } from "ai";

const PREFIX = "[AI生命周期演示]";

function enabled() {
  return process.env.AI_CHAT_DEBUG_LIFECYCLE === "1";
}

export function isLifecycleDemoEnabled() {
  return enabled();
}

/** 可展开进 streamText(...)；关闭 demo 时为空对象 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- demo 与 streamText 重载对齐
export function getStreamTextLifecycleDemoOptions(): Record<string, any> {
  if (!enabled()) {
    return {};
  }

  return {
    experimental_onStart: (event: {
      model: { provider: string; modelId: string };
      messages?: ModelMessage[];
    }) => {
      console.log(PREFIX, "experimental_onStart｜整次生成开始（尚无 LLM 调用）", {
        模型: event.model,
        消息条数: event.messages?.length ?? 0,
      });
    },

    prepareStep: ({
      stepNumber,
      steps,
      messages,
    }: {
      stepNumber: number;
      steps: unknown[];
      messages: ModelMessage[];
    }) => {
      console.log(PREFIX, "prepareStep｜本步 LLM 调用前（可在此改参数）", {
        步骤序号: stepNumber,
        已完成步数: steps.length,
        本步传入消息条数: messages.length,
      });
      return undefined;
    },

    experimental_onStepStart: (event: {
      stepNumber: number | undefined;
      model: { provider: string; modelId: string } | undefined;
    }) => {
      console.log(PREFIX, "experimental_onStepStart｜即将请求模型", {
        步骤序号: event.stepNumber,
        模型: event.model,
      });
    },

    experimental_onToolCallStart: (event: {
      stepNumber: number | undefined;
      toolCall: { toolName: string; toolCallId: string };
    }) => {
      console.log(PREFIX, "experimental_onToolCallStart｜工具执行前", {
        步骤序号: event.stepNumber,
        工具名: event.toolCall.toolName,
        工具调用ID: event.toolCall.toolCallId,
      });
    },

    experimental_onToolCallFinish: (event: {
      stepNumber: number | undefined;
      toolCall: { toolName: string; toolCallId: string };
      durationMs: number;
      success: boolean;
      output?: unknown;
      error?: unknown;
    }) => {
      console.log(PREFIX, "experimental_onToolCallFinish｜工具执行后", {
        步骤序号: event.stepNumber,
        工具名: event.toolCall.toolName,
        工具调用ID: event.toolCall.toolCallId,
        耗时毫秒: event.durationMs,
        是否成功: event.success,
        输出预览:
          event.success && event.output !== undefined
            ? typeof event.output === "string"
              ? event.output.slice(0, 200)
              : JSON.stringify(event.output).slice(0, 200)
            : undefined,
        错误: event.success ? undefined : String(event.error),
      });
    },

    onStepFinish: (step: {
      stepNumber: number;
      finishReason: string;
      text: string;
      toolCalls: { toolName: string }[];
    }) => {
      console.log(PREFIX, "onStepFinish｜单步 LLM 结束", {
        步骤序号: step.stepNumber,
        结束原因: step.finishReason,
        本步文本长度: step.text.length,
        工具调用次数: step.toolCalls.length,
        工具名列表: step.toolCalls.map((t) => t.toolName),
      });
    },

    onChunk: ({ chunk }: { chunk: { type: string } }) => {
      if (
        chunk.type === "tool-call" ||
        chunk.type === "tool-result" ||
        chunk.type === "error"
      ) {
        const 类型说明: Record<string, string> = {
          "tool-call": "工具调用",
          "tool-result": "工具结果",
          error: "错误",
        };
        console.log(PREFIX, "onChunk｜流式分片", {
          类型: chunk.type,
          类型说明: 类型说明[chunk.type] ?? chunk.type,
        });
      }
    },

    onError: ({ error }: { error: unknown }) => {
      console.log(PREFIX, "onError｜流式过程出错", { 错误: String(error) });
    },

    onAbort: ({ steps }: { steps: unknown[] }) => {
      console.log(PREFIX, "onAbort｜请求已中止", { 已完成步数: steps.length });
    },

    onFinish: (event: {
      steps: unknown[];
      totalUsage: {
        inputTokens?: number;
        outputTokens?: number;
        totalTokens?: number;
      };
      finishReason: string;
      text: string;
    }) => {
      console.log(PREFIX, "onFinish｜全部步骤与工具执行完毕", {
        总步数: event.steps.length,
        累计用量: event.totalUsage,
        结束原因: event.finishReason,
        最终文本长度: event.text.length,
      });
    },
  };
}

/** 请求体中的 UI 消息（convertToModelMessages 之前） */
export function logIncomingMessages(messages: UIMessage[]) {
  if (!enabled()) return;
  console.log(PREFIX, "收到请求体｜convertToModelMessages 之前", {
    条数: messages.length,
    角色序列: messages.map((m) => m.role),
  });
}
