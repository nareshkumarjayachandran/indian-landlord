import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import type { ChatStatus } from 'ai';
import { supabase } from '@/integrations/supabase/client';
import { useAccount } from '@/components/account-context';
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from '@/components/ai-elements/conversation';
import { Message, MessageContent, MessageResponse } from '@/components/ai-elements/message';
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
} from '@/components/ai-elements/prompt-input';
import { Shimmer } from '@/components/ai-elements/shimmer';
import { clearAgentHistory, getAgentHistory } from '@/lib/agent.functions';
import { validateAgentMessage, type AgentMessage } from '@/lib/agent-rules';

const SUGGESTIONS = [
  'Find a ready-to-move 2 bedroom home in Bangalore under ₹1 crore',
  'What is available to rent in Mumbai?',
  'Show me a villa in Hyderabad',
];

export const Route = createFileRoute('/agent')({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: 'Built-in property guide — Indian Landlord' },
      {
        name: 'description',
        content: 'Chat with the Indian Landlord property guide about homes, plots and workspaces listed on the portal.',
      },
      { property: 'og:title', content: 'Built-in property guide — Indian Landlord' },
      {
        property: 'og:description',
        content: 'Describe what you need and the agent recommends from the properties actually listed here.',
      },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  }),
  component: AgentPage,
});

function AgentPage() {
  const { user, loading } = useAccount();
  const [messages, setMessages] = useState<AgentMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>('ready');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [historyReady, setHistoryReady] = useState(false);
  const composerRef = useRef<HTMLDivElement>(null);
  const history = useServerFn(getAgentHistory);
  const clear = useServerFn(clearAgentHistory);

  const focusComposer = () => {
    composerRef.current?.querySelector('textarea')?.focus();
  };

  useEffect(() => {
    if (!user) {
      setMessages([]);
      setHistoryReady(false);
      return;
    }
    setHistoryReady(false);
    let active = true;
    void history()
      .then(({ messages: saved }) => {
        if (active) { setMessages(saved); setHistoryReady(true); }
      })
      .catch(() => {
        if (active) setError('Your conversation could not be loaded. Please try again.');
      });
    return () => {
      active = false;
    };
  }, [user?.id, history]);

  useEffect(() => {
    if (user && status === 'ready') focusComposer();
  }, [user, status, messages.length]);

  async function send(text: string) {
    if (!historyReady || status === 'submitted' || status === 'streaming') return;
    let question: string;
    try {
      question = validateAgentMessage(text);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please check your question.');
      return;
    }
    setError('');
    setNotice('');
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: 'user', content: question, created_at: new Date().toISOString() },
    ]);
    setStatus('submitted');
    focusComposer();

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      setStatus('error');
      setError('Please sign in to chat with the property guide.');
      return;
    }

    try {
      const response = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: question }),
      });
      if (!response.ok || !response.body) throw new Error('The agent could not answer right now. Please try again.');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let assistantId = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split('\n\n');
        buffer = chunks.pop() ?? '';
        for (const chunk of chunks) {
          if (!chunk.startsWith('data: ')) continue;
          const event = JSON.parse(chunk.slice(6)) as { type: string; text?: string; message?: string; saved?: boolean };
          if (event.type === 'delta') {
            if (!assistantId) {
              assistantId = crypto.randomUUID();
              setStatus('streaming');
              setMessages((current) => [
                ...current,
                { id: assistantId, role: 'assistant', content: '', created_at: new Date().toISOString() },
              ]);
            }
            const id = assistantId;
            const delta = event.text ?? '';
            setMessages((current) => current.map((m) => (m.id === id ? { ...m, content: m.content + delta } : m)));
          } else if (event.type === 'error') {
            setError(event.message ?? 'The agent could not answer right now. Please try again.');
          } else if (event.type === 'done' && event.saved === false) {
            setNotice('This reply is shown but was not saved to your conversation.');
          }
        }
      }
      setStatus('ready');
    } catch (e) {
      setStatus('error');
      setError(e instanceof Error ? e.message : 'The agent could not answer right now. Please try again.');
    } finally {
      focusComposer();
    }
  }

  async function clearConversation() {
    setError('');
    setNotice('');
    try {
      await clear();
      setMessages([]);
      focusComposer();
    } catch {
      setError('Your conversation could not be cleared. Please try again.');
    }
  }

  return (
    <main className="content-section agent-page">
      <span className="eyebrow">FREE PROPERTY GUIDE</span>
      <h1>Talk to your property guide</h1>
      <p className="page-intro">
        One continuous conversation, saved to your account so it follows you between devices. The built-in guide remembers your search preferences and checks current published listings on every question.
        No paid AI calls; ordinary hosting and account storage costs still apply.
      </p>

      {loading ? (
        <p role="status">Checking your account…</p>
      ) : !user ? (
        <div className="agent-signin">
          <img src="/favicon.svg" alt="" width={64} height={64} />
          <h2>Sign in to chat with the guide</h2>
          <p>Your conversation is saved to your account and stays private to you.</p>
          <Link to="/auth" className="primary-button">
            Sign in to chat
          </Link>
        </div>
      ) : (
        <div className="agent-shell">
          <div className="agent-shell-head">
            <span className="agent-identity">
              <img src="/favicon.svg" alt="" width={34} height={34} />
              <span>
                <strong>Indian Landlord guide</strong>
                <small>Built-in rules · No AI usage charges</small>
              </span>
            </span>
            <button className="text-link" type="button" onClick={clearConversation} disabled={!messages.length}>
              Clear conversation & preferences
            </button>
          </div>

          <Conversation className="agent-conversation">
            <ConversationContent>
              {!messages.length ? (
                <ConversationEmptyState
                  icon={<img src="/favicon.svg" alt="" width={64} height={64} />}
                  title="Ask your property guide"
                  description="Describe the city, budget and home type you need, and it will recommend from the properties listed here."
                />
              ) : (
                messages.map((message) => (
                  <Message key={message.id} from={message.role}>
                    <MessageContent>
                      {message.role === 'assistant' ? (
                        <MessageResponse components={{a: ({href, children}) => {
                          const id = href?.match(/^\/property\/([a-zA-Z0-9-]+)$/)?.[1];
                          return id ? <Link to="/property/$id" params={{id}}>{children}</Link> : <span>{children}</span>;
                        }}}>{message.content}</MessageResponse>
                      ) : (
                        message.content
                      )}
                    </MessageContent>
                  </Message>
                ))
              )}
              {status === 'submitted' && (
                <Message from="assistant">
                  <MessageContent>
                    <Shimmer>Checking current listings…</Shimmer>
                  </MessageContent>
                </Message>
              )}
            </ConversationContent>
            <ConversationScrollButton />
          </Conversation>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          {notice && (
            <p className="form-note" role="status">
              {notice}
            </p>
          )}

          <div className="agent-composer" ref={composerRef}>
            <PromptInput
              onSubmit={(message) => {
                if (status === 'submitted' || status === 'streaming') return;
                void send(message.text);
              }}
            >
              <PromptInputTextarea
                placeholder="Describe the home, plot or workspace you are looking for…"
                maxLength={1200}
                disabled={!historyReady || status === 'submitted' || status === 'streaming'}
              />
              <PromptInputFooter className="justify-between">
                <small>Matching is not property verification.</small>
                <PromptInputSubmit status={status} disabled={!historyReady || status === 'submitted' || status === 'streaming'} />
              </PromptInputFooter>
            </PromptInput>
          </div>

          {!messages.length && (
            <div className="agent-suggestions">
              {SUGGESTIONS.map((suggestion) => (
                <button key={suggestion} type="button" className="outline-button" disabled={!historyReady} onClick={() => void send(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
