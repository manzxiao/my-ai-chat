'use client';

import { useChat } from '@ai-sdk/react';
import { lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai';
import { useState } from 'react';

export default function Chat() {
  const [input, setInput] = useState('');
  const { messages, sendMessage, addToolApprovalResponse } = useChat({
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  return (
    <div className="flex flex-col w-full max-w-md py-24 mx-auto stretch">
      {messages.map(message => (
        <div key={message.id} className="whitespace-pre-wrap mb-4">
          <div className="font-bold text-sm text-zinc-500 mb-1">
            {message.role === 'user' ? 'User' : 'AI'}
          </div>
          {message.parts.map((part, i) => {
            switch (part.type) {
              case 'text':
                return <div key={`${message.id}-${i}`}>{part.text}</div>;

              case 'tool-weather': {
                const weatherInput = part.input as { location: string };
                const weatherOutput = part.output as { location: string; temperature: number } | undefined;
                return (
                  <div
                    key={`${message.id}-${i}`}
                    className="my-2 p-3 border border-zinc-300 dark:border-zinc-700 rounded-lg"
                  >
                    {part.state === 'approval-requested' && (
                      <div>
                        <p className="mb-2">
                          Want to check weather for{' '}
                          <strong>{weatherInput.location}</strong>?
                        </p>
                        <div className="flex gap-2">
                          <button
                            className="px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
                            onClick={() =>
                              addToolApprovalResponse({
                                id: part.approval.id,
                                approved: true,
                              })
                            }
                          >
                            Approve
                          </button>
                          <button
                            className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                            onClick={() =>
                              addToolApprovalResponse({
                                id: part.approval.id,
                                approved: false,
                              })
                            }
                          >
                            Deny
                          </button>
                        </div>
                      </div>
                    )}
                    {part.state === 'output-available' && weatherOutput && (
                      <div>
                        <p>
                          Weather in <strong>{weatherOutput.location}</strong>:{' '}
                          {weatherOutput.temperature}°F
                        </p>
                      </div>
                    )}
                    {part.state === 'input-streaming' && (
                      <p className="text-zinc-400">Calling weather tool...</p>
                    )}
                  </div>
                );
              }

              case 'tool-convertFahrenheitToCelsius': {
                const celsiusOutput = part.output as { celsius: number } | undefined;
                return (
                  <div
                    key={`${message.id}-${i}`}
                    className="my-2 p-3 border border-zinc-300 dark:border-zinc-700 rounded-lg"
                  >
                    {part.state === 'output-available' && celsiusOutput && (
                      <p>Converted: {celsiusOutput.celsius}°C</p>
                    )}
                    {part.state === 'input-streaming' && (
                      <p className="text-zinc-400">Converting...</p>
                    )}
                  </div>
                );
              }

              default:
                return null;
            }
          })}
        </div>
      ))}

      <form
        onSubmit={e => {
          e.preventDefault();
          sendMessage({ text: input });
          setInput('');
        }}
      >
        <input
          className="fixed dark:bg-zinc-900 bottom-0 w-full max-w-md p-2 mb-8 border border-zinc-300 dark:border-zinc-800 rounded shadow-xl"
          value={input}
          placeholder="Say something... (try: What's the weather in Tokyo?)"
          onChange={e => setInput(e.currentTarget.value)}
        />
      </form>
    </div>
  );
}
