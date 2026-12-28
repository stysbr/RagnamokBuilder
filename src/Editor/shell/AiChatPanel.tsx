import { useMemo, useRef, useState } from 'react';
import {
  AssistantRuntimeProvider,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useLocalRuntime,
  type ChatModelAdapter,
} from '@assistant-ui/react';
import { buildAiElementContext, type ElementNode } from '@shared/element';
import type { RagnamoxApiClient } from '@shared/apiClient';
import { highlightAiActions, type AiToolAction } from './aiActivityHighlight';

interface AiToolLog extends AiToolAction {
  summary?: string;
}

interface AiChatResponse {
  ok: boolean;
  reply?: string;
  error?: string;
  tool_calls?: AiToolLog[];
  did_mutate?: boolean;
  model?: string;
}

interface AiChatPanelProps {
  client: RagnamoxApiClient;
  pageId: number;
  node: ElementNode;
  model?: string;
  onSyncFromServer: () => Promise<void> | void;
}

export function AiChatPanel({ client, pageId, node, model, onSyncFromServer }: AiChatPanelProps) {
  const [lastTools, setLastTools] = useState<AiToolLog[]>([]);
  const [syncing, setSyncing] = useState(false);

  const contextRef = useRef({ pageId, node });
  contextRef.current = { pageId, node };

  const syncRef = useRef(onSyncFromServer);
  syncRef.current = onSyncFromServer;

  const adapter = useMemo<ChatModelAdapter>(
    () => ({
      async run({ messages, abortSignal }) {
        const serialized = messages
          .filter((m) => m.role === 'user' || m.role === 'assistant')
          .map((m) => ({
            role: m.role as 'user' | 'assistant',
            content: m.content
              .filter((part): part is { type: 'text'; text: string } => part.type === 'text')
              .map((part) => part.text)
              .join('\n')
              .trim(),
          }))
          .filter((m) => m.content !== '');

        const current = contextRef.current;
        const elementContext = buildAiElementContext(current.pageId, current.node);

        if (abortSignal.aborted) {
          throw new DOMException('Aborted', 'AbortError');
        }

        const res = await client.post<AiChatResponse>('/ai/chat', {
          messages: serialized,
          page_id: current.pageId,
          element_context: elementContext,
        });

        const calls = Array.isArray(res.tool_calls) ? res.tool_calls : [];
        if (calls.length > 0) {
          setLastTools(calls);
        }

        if (res.did_mutate) {
          setSyncing(true);
          try {
            await syncRef.current();
          } finally {
            setSyncing(false);
          }
          // Non-blocking visual cue after real sync completes.
          highlightAiActions(calls, current.node.id);
        } else if (calls.length > 0) {
          highlightAiActions(calls, current.node.id);
        }

        if (!res.ok) {
          return {
            content: [
              {
                type: 'text',
                text: `Error: ${res.error || 'AI request failed.'}`,
              },
            ],
          };
        }

        const toolFooter =
          calls.length > 0
            ? `\n\n${calls.map((t) => `${t.ok ? '✓' : '⚠'} ${t.name}`).join(' · ')}`
            : '';

        return {
          content: [
            {
              type: 'text',
              text: `${res.reply || 'Done.'}${toolFooter}`,
            },
          ],
        };
      },
    }),
    [client],
  );

  const runtime = useLocalRuntime(adapter);

  return (
    <div className="rgmx-ai-chat">
      <div className="rgmx-ai-chat__head">
        <span className="rgmx-ai-chat__badge">
          <span className="rgmx-ai-chat__dot" aria-hidden="true" />
          Ragnamox AI
        </span>
        <span className="rgmx-ai-chat__meta" title="Active model and selected element context">
          {model || 'connected'} · #{node.id}
        </span>
      </div>

      {lastTools.length > 0 && (
        <div className="rgmx-ai-chat__tools" aria-label="Recent tool executions">
          {lastTools.slice(-4).map((t, i) => (
            <span key={`${t.name}-${i}`} className={`rgmx-ai-tool-chip ${t.ok ? 'is-ok' : 'is-err'}`}>
              {t.ok ? '✓' : '⚠'} {t.name}
            </span>
          ))}
          {syncing && <span className="rgmx-ai-tool-chip">Syncing…</span>}
        </div>
      )}

      <AssistantRuntimeProvider runtime={runtime}>
        <ThreadPrimitive.Root className="rgmx-ai-thread">
          <ThreadPrimitive.Viewport className="rgmx-ai-viewport">
            <ThreadPrimitive.Empty>
              <div className="rgmx-ai-empty">
                <p>
                  Selected: <strong>#{node.id}</strong> ({node.name})
                </p>
                <span>Ask anything to edit, style, or build directly on the canvas.</span>
              </div>
            </ThreadPrimitive.Empty>
            <ThreadPrimitive.Messages>
              {({ message }) => {
                const isUser = message.role === 'user';
                return (
                  <MessagePrimitive.Root
                    className={`rgmx-ai-msg ${isUser ? 'rgmx-ai-msg--user' : 'rgmx-ai-msg--assistant'}`}
                  >
                    <MessagePrimitive.Parts />
                  </MessagePrimitive.Root>
                );
              }}
            </ThreadPrimitive.Messages>
          </ThreadPrimitive.Viewport>

          <ComposerPrimitive.Root className="rgmx-ai-composer">
            <ComposerPrimitive.Input
              className="rgmx-ai-input"
              placeholder={`Edit #${node.id} or add elements…`}
              rows={2}
            />
            <ComposerPrimitive.Send className="rgmx-ai-send">
              Send
            </ComposerPrimitive.Send>
          </ComposerPrimitive.Root>
        </ThreadPrimitive.Root>
      </AssistantRuntimeProvider>
    </div>
  );
}
