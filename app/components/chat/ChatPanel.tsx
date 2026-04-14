'use client';

import { useEffect, useCallback, useRef, useMemo, useState } from 'react';
import { useChat } from '@ai-sdk/react';
import type { ToolUIPart, DynamicToolUIPart } from 'ai';
import { lastAssistantMessageIsCompleteWithApprovalResponses, DefaultChatTransport } from 'ai';
import { useChatSessions } from '@/app/hooks/use-chat-sessions';
import {
  CHAT_MODEL_OPTIONS,
  DEFAULT_CHAT_MODEL_ID,
  type ChatModelId,
  isAllowedChatModelId,
} from '@/app/lib/chat-models';
import type { QuickAction } from '@/app/lib/types';
import { Spinner } from '@/components/ui/spinner';

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation';
import {
  Message,
  MessageContent,
  MessageResponse,
} from '@/components/ai-elements/message';
import {
  Tool,
  ToolHeader,
  ToolContent,
  ToolInput,
  ToolOutput,
} from '@/components/ai-elements/tool';
import {
  Confirmation,
  ConfirmationRequest,
  ConfirmationAccepted,
  ConfirmationRejected,
  ConfirmationActions,
  ConfirmationAction,
} from '@/components/ai-elements/confirmation';
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from '@/components/ai-elements/prompt-input';

import { ChatHeader } from './ChatHeader';
import { QuickActions } from './QuickActions';
import { KnowledgeBase } from './KnowledgeBase';

interface ChatPanelProps {
  open: boolean;
  quickActions?: QuickAction[];
  embed?: boolean;
  sessionId?: string;
}

export function ChatPanel({ open, quickActions = [], embed = false, sessionId }: ChatPanelProps) {
  const {
    sessions,
    activeSessionId,
    newChat,
    switchSession,
    deleteSession,
    updateSessionTitle,
    loadMessages,
    persistMessages,
  } = useChatSessions();

  const [modelId, setModelId] = useState<ChatModelId>(() => {
    if (typeof window === 'undefined') return DEFAULT_CHAT_MODEL_ID;
    const stored = window.localStorage.getItem('chat-demo-model-id');
    return isAllowedChatModelId(stored) ? stored : DEFAULT_CHAT_MODEL_ID;
  });

  useEffect(() => {
    window.localStorage.setItem('chat-demo-model-id', modelId);
  }, [modelId]);

  /** Latest values for fetch body; updated in an effect to satisfy ref rules in React Compiler. */
  const requestContextRef = useRef({ sessionId, modelId });
  useEffect(() => {
    requestContextRef.current = { sessionId, modelId };
  }, [sessionId, modelId]);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        prepareSendMessagesRequest: ({ body, messages, id }) => {
          const { sessionId: sid, modelId: mid } = requestContextRef.current;
          return {
            body: {
              ...body,
              messages,
              id,
              modelId: mid,
              ...(sid ? { sessionId: sid } : {}),
            },
          };
        },
      }),
    [],
  );

  const {
    messages,
    setMessages,
    sendMessage,
    addToolApprovalResponse,
    status,
    stop,
  } = useChat({
    id: activeSessionId,
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  const prevSessionRef = useRef<string>(activeSessionId);

  useEffect(() => {
    if (!activeSessionId) return;
    loadMessages(activeSessionId).then(stored => {
      setMessages(stored);
      prevSessionRef.current = activeSessionId;
    });
  }, [activeSessionId, loadMessages, setMessages]);

  useEffect(() => {
    if (!activeSessionId || messages.length === 0) return;
    persistMessages(activeSessionId, messages);

    const firstUserMsg = messages.find(m => m.role === 'user');
    if (firstUserMsg) {
      const textPart = firstUserMsg.parts.find(p => p.type === 'text');
      if (textPart && textPart.type === 'text') {
        updateSessionTitle(activeSessionId, textPart.text);
      }
    }
  }, [messages, activeSessionId, persistMessages, updateSessionTitle]);

  const handleSend = useCallback(
    (text: string) => { sendMessage({ text }); },
    [sendMessage],
  );

  const handleNewChat = useCallback(() => {
    if (activeSessionId && messages.length > 0) {
      persistMessages(activeSessionId, messages);
    }
    newChat();
  }, [activeSessionId, messages, persistMessages, newChat]);

  const handleSwitchSession = useCallback(
    (id: string) => {
      if (activeSessionId && messages.length > 0) {
        persistMessages(activeSessionId, messages);
      }
      switchSession(id);
    },
    [activeSessionId, messages, persistMessages, switchSession],
  );

  const isStreaming = status === 'streaming' || status === 'submitted';
  const isThinking = status === 'submitted';

  if (!open) return null;

  return (
    <div
      className={embed
        ? "w-full  h-full bg-background flex flex-col overflow-hidden"
        : "fixed bottom-20 right-4 w-[460px] h-[600px] bg-background border border-border rounded-xl shadow-2xl z-40 flex flex-col overflow-hidden"
      }
    >
      <ChatHeader
        sessions={sessions}
        activeSessionId={activeSessionId}
        onNewChat={handleNewChat}
        onSwitchSession={handleSwitchSession}
        onDeleteSession={deleteSession}
      />

      <Conversation className="flex-1">
        <ConversationContent>
          {messages.length === 0 ? (
            <ConversationEmptyState
              title="How can I help you?"
              description="Ask me anything or use the quick actions below."
            />
          ) : (
            messages.map((message, msgIndex) => {
              const isLastAssistant = message.role === 'assistant' && msgIndex === messages.length - 1;
              return (
                <Message key={message.id} from={message.role}>
                  <MessageContent>
                    {message.parts.map((part, i) => {
                      if (part.type === 'text') {
                        return (
                          <MessageResponse
                            key={`${message.id}-${i}`}
                            isAnimating={isLastAssistant && isStreaming}
                          >
                            {part.text}
                          </MessageResponse>
                        );
                      }

                      if (part.type.startsWith('tool-') || part.type === 'dynamic-tool') {
                        const toolPart = part as ToolUIPart | DynamicToolUIPart;
                        const approval = 'approval' in toolPart ? toolPart.approval : undefined;
                        const hasApproval = approval && toolPart.state === 'approval-requested';

                        return (
                          <div key={`${message.id}-${i}`}>
                            <Tool defaultOpen={hasApproval || toolPart.state === 'output-available'}>
                              {toolPart.type === 'dynamic-tool' ? (
                                <ToolHeader
                                  type="dynamic-tool"
                                  state={toolPart.state}
                                  toolName={(toolPart as DynamicToolUIPart).toolName}
                                />
                              ) : (
                                <ToolHeader
                                  type={toolPart.type as ToolUIPart['type']}
                                  state={toolPart.state}
                                />
                              )}
                              <ToolContent>
                                <ToolInput input={toolPart.input} />
                                {(toolPart.state === 'output-available' || toolPart.state === 'output-error') && (
                                  <ToolOutput
                                    output={'output' in toolPart ? toolPart.output : undefined}
                                    errorText={'errorText' in toolPart ? toolPart.errorText : undefined}
                                  />
                                )}
                              </ToolContent>
                            </Tool>

                            {approval && (
                              <Confirmation approval={approval} state={toolPart.state}>
                                <ConfirmationRequest>
                                  <p className="text-sm">Allow this tool to execute?</p>
                                  <ConfirmationActions>
                                    <ConfirmationAction
                                      variant="outline"
                                      onClick={() => addToolApprovalResponse({ id: approval.id, approved: false })}
                                    >
                                      Deny
                                    </ConfirmationAction>
                                    <ConfirmationAction
                                      onClick={() => addToolApprovalResponse({ id: approval.id, approved: true })}
                                    >
                                      Approve
                                    </ConfirmationAction>
                                  </ConfirmationActions>
                                </ConfirmationRequest>
                                <ConfirmationAccepted>
                                  <p className="text-sm text-muted-foreground">Tool execution approved.</p>
                                </ConfirmationAccepted>
                                <ConfirmationRejected>
                                  <p className="text-sm text-muted-foreground">Tool execution denied.</p>
                                </ConfirmationRejected>
                              </Confirmation>
                            )}
                          </div>
                        );
                      }

                      return null;
                    })}
                  </MessageContent>
                </Message>
              );
            })
          )}
          {isThinking && (
            <Message from="assistant">
              <MessageContent>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Spinner className="size-3" />
                  <span>Thinking...</span>
                </div>
              </MessageContent>
            </Message>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>



      <div className="p-4 border-t border-border">
        <PromptInput
          onSubmit={({ text }) => {
            if (text.trim()) handleSend(text);
          }}
        >
          <PromptInputTextarea placeholder="How can I help you today?" />
          <PromptInputFooter>
            <div className="flex items-center gap-2">
              <KnowledgeBase />
              <label className="flex items-center gap-2 text-xs text-muted-foreground shrink-0">
                <span className="sr-only">Model</span>
                <select
                aria-label="Chat model"
                className="max-w-[200px] rounded-md border border-input bg-background px-2 py-1 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                disabled={isStreaming}
                value={modelId}
                onChange={e => {
                  const v = e.target.value;
                  if (isAllowedChatModelId(v)) setModelId(v);
                }}
              >
                {CHAT_MODEL_OPTIONS.map(opt => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
              </label>
            </div>
            <PromptInputSubmit status={status} onStop={stop} />
          </PromptInputFooter>
        </PromptInput>
      </div>

      <QuickActions
        actions={quickActions}
        disabled={isStreaming}
        onAction={handleSend}
      />
    </div>
  );
}
