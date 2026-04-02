/**
 * Demo: UI-selectable chat models (Vertex Gemini vs Vertex Anthropic).
 * Keep in sync with what the API route supports.
 */
export const CHAT_MODEL_OPTIONS = [
  {
    id: "gemini-3-flash-preview",
    label: "Gemini 3 Flash",
    provider: "gemini" as const,
  },
  {
    id: "claude-sonnet-4-5@20250929",
    label: "Claude Sonnet 4.5",
    provider: "claude" as const,
  },
] as const;

export type ChatModelId = (typeof CHAT_MODEL_OPTIONS)[number]["id"];

export const DEFAULT_CHAT_MODEL_ID: ChatModelId = "gemini-3-flash-preview";

export function isAllowedChatModelId(id: unknown): id is ChatModelId {
  return typeof id === "string" && CHAT_MODEL_OPTIONS.some((m) => m.id === id);
}

export function getChatModelSpec(modelId: unknown): {
  id: ChatModelId;
  provider: "gemini" | "claude";
} {
  const id = isAllowedChatModelId(modelId) ? modelId : DEFAULT_CHAT_MODEL_ID;
  const opt = CHAT_MODEL_OPTIONS.find((m) => m.id === id)!;
  return { id: opt.id, provider: opt.provider };
}
