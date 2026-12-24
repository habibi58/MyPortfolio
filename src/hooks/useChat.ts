import { useCallback, useEffect, useRef, useState } from 'react';

/** The same limit as in api/chat.ts. */
export const MAX_QUESTION_LENGTH = 1200;
const MAX_SAVED_MESSAGES = 25;
const MAX_HISTORY_MESSAGES = 12;
const STORAGE_KEY = 'jason-ai-chat';

export interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  isError?: boolean;
}

const createMessage = (sender: ChatMessage['sender'], text: string, isError?: boolean): ChatMessage => ({
  id: `${Date.now()}-${Math.random()}`,
  sender,
  text,
  isError,
});

/** The conversation lasts as long as the browser tab. */
function readSaved(): ChatMessage[] {
  try {
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]');
    return Array.isArray(saved) ? (saved as ChatMessage[]).filter((message) => typeof message?.text === 'string') : [];
  } catch {
    return [];
  }
}

async function fetchReply(question: string, earlier: ChatMessage[], signal: AbortSignal): Promise<string> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: question,
      history: earlier
        .filter(({ isError }) => !isError)
        .slice(-MAX_HISTORY_MESSAGES)
        .map(({ sender, text }) => ({ role: sender === 'bot' ? 'assistant' : 'user', text })),
    }),
    signal,
  });
  if (response.status === 429) throw new Error('That was a lot of questions at once. Please wait a minute, then try again.');
  const { reply } = (await response.json().catch(() => ({}))) as { reply?: string };
  if (!response.ok || !reply) throw new Error('I am unavailable right now. Please try again shortly.');
  // Jason's texts use commas and hyphens instead of long dashes.
  return reply.replace(/\s*—\s*/g, ', ').replace(/–/g, '-');
}

export function useChat() {
  const [messages, setMessages] = useState(readSaved);
  const [isWaiting, setIsWaiting] = useState(false);
  const [typingId, setTypingId] = useState<string | null>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-MAX_SAVED_MESSAGES)));
    } catch {
      // Private browsing can block storage. The chat works without the saved copy.
    }
  }, [messages]);

  const isBusy = isWaiting || typingId !== null;

  const send = async (question: string, earlier: ChatMessage[]) => {
    const controller = new AbortController();
    request.current = controller;
    setMessages([...earlier, createMessage('user', question)]);
    setIsWaiting(true);
    try {
      const reply = createMessage('bot', await fetchReply(question, earlier, controller.signal));
      if (controller.signal.aborted) return;
      setMessages((current) => [...current, reply]);
      setTypingId(reply.id);
    } catch (error) {
      if (controller.signal.aborted) return;
      console.warn('Chat request failed:', error);
      // A lost connection throws a TypeError whose text means nothing to a visitor.
      const text = error instanceof Error && !(error instanceof TypeError) ? error.message : 'I could not connect. Please check your internet and try again.';
      setMessages((current) => [...current, createMessage('bot', text, true)]);
    }
    setIsWaiting(false);
  };

  return {
    messages,
    isWaiting,
    isBusy,
    typingId,
    ask(text: string) {
      const question = text.trim();
      if (question && question.length <= MAX_QUESTION_LENGTH && !isBusy) void send(question, messages);
    },
    /** Sends the last question again, in place of the error under it. */
    retry() {
      const last = messages.findLastIndex(({ sender }) => sender === 'user');
      if (last >= 0 && !isBusy) void send(messages[last].text, messages.slice(0, last));
    },
    finishTyping: useCallback(() => setTypingId(null), []),
    clear() {
      request.current?.abort();
      setMessages([]);
      setIsWaiting(false);
      setTypingId(null);
    },
  };
}
