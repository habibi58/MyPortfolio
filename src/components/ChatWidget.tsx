// The chat button in the corner, and the AI assistant's window.
import { memo, useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent, KeyboardEvent, PointerEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUp, ChevronsDown, RotateCcw, SquarePen, X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import type { Components } from 'react-markdown';
import { MAX_QUESTION_LENGTH, useChat } from '../hooks/useChat';
import { getLenisInstance } from '../hooks/useLenis';
import { useTyped } from '../hooks/useTyped';
import { createChatSky } from './drawChatSky';
import './ChatWidget.css';

/** On these screens the chat fills the screen. Keep in step with ChatWidget.css. */
const FULL_SCREEN = '(max-width: 767px), (max-height: 520px)';
const SHOWN_QUESTIONS = 4;
/** The remaining letters are shown once fewer than this many are left. */
const COUNTDOWN_FROM = 200;
const FOLLOW_DISTANCE = 60;
/** The window grows out of the round chat button. The open size leaves room for its shadow. */
const BUTTON_SHAPE = 'inset(calc(100% - 64px) 0px 0px calc(100% - 64px) round 32px)';
const WINDOW_SHAPE = 'inset(-120px -120px -120px -120px round 26px)';

const GREETING = "Hi, I'm Jason's AI assistant.";
const INTRODUCTION = 'I can tell you about his experience, skills, education, projects, or contact details.';
const questions = [
  "What are Jason's top skills?",
  "Tell me about Jason's projects",
  'How can I contact Jason?',
  'What does Jason do at Accenture?',
  "What are Jason's hobbies?",
  "Tell me about Jason's education",
  'What games does Jason play?',
  "What's Jason's favorite football team?",
  'How can I reach Jason on LinkedIn?',
  'What is Jason studying?',
  "Tell me about Jason's internship",
  "What's Jason's favorite Marvel character?",
];

const pickQuestions = () => {
  const left = [...questions];
  return Array.from({ length: SHOWN_QUESTIONS }, () => left.splice(Math.floor(Math.random() * left.length), 1)[0]);
};

const markdown: Components = {
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ),
};

/** Web and email addresses written as plain text become links. */
const linkAddresses = (text: string) =>
  text.replace(/(^|[\s*])(https?:\/\/[^\s<>()*]*[^\s<>()*.,;:!?]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g, '$1<$2>');

/** Makes a half-typed answer readable: hides an unfinished link and closes open bold text. */
const closeMarkdown = (text: string) => {
  const safe = text.replace(/\[[^\]]*(\](\([^)]*)?)?$/, '').replace(/\*+$/, '');
  const isBoldOpen = (safe.match(/\*\*/g)?.length ?? 0) % 2 === 1;
  return isBoldOpen ? `${safe.trimEnd()}**` : safe;
};

const Star = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 0l.85 11.15L24 12l-11.15.85L12 24l-.85-11.15L0 12l11.15-.85z" />
    <circle cx="12" cy="12" r="2.3" />
  </svg>
);

interface AnswerProps {
  text: string;
  isTyping: boolean;
  onTyped: () => void;
}

const Answer = memo(({ text, isTyping, onTyped }: AnswerProps) => {
  const shown = useTyped(text, isTyping, onTyped);
  return (
    <div className="chat-answer" data-typing={isTyping}>
      <ReactMarkdown components={markdown}>{linkAddresses(isTyping ? closeMarkdown(shown) : shown)}</ReactMarkdown>
    </div>
  );
});

/** The part still to come is there but hidden, so nothing moves while the text is typed. */
const TypedText = ({ text, length }: { text: string; length: number }) => (
  <>
    <span className="chat-typed" data-typing={length > 0 && length < text.length}>
      {text.slice(0, Math.max(0, length))}
    </span>
    <span className="chat-untyped">{text.slice(Math.max(0, length))}</span>
  </>
);

const Welcome = ({ onAsk }: { onAsk: (question: string) => void }) => {
  const [isTyping, setIsTyping] = useState(true);
  const finish = useCallback(() => setIsTyping(false), []);
  const { length } = useTyped(GREETING + INTRODUCTION, isTyping, finish);
  const [shownQuestions] = useState(pickQuestions);

  return (
    <div className="chat-welcome">
      <h2>
        <TypedText text={GREETING} length={length} />
      </h2>
      <p>
        <TypedText text={INTRODUCTION} length={length - GREETING.length} />
      </p>
      <ul>
        {shownQuestions.map((question) => (
          <li key={question}>
            <button type="button" onClick={() => onAsk(question)}>
              {question}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

/** A small constellation that draws itself while the answer is on its way. */
const Thinking = () => (
  <div className="chat-thinking">
    <svg viewBox="0 0 92 30" aria-hidden="true">
      <polyline points="6,22 26,9 46,19 66,6 86,17" pathLength="1" />
      {[[6, 22], [26, 9], [46, 19], [66, 6], [86, 17]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" />
      ))}
    </svg>
    Thinking
  </div>
);

interface ChatPanelProps {
  chat: ReturnType<typeof useChat>;
  onClose: () => void;
}

const ChatPanel = ({ chat, onClose }: ChatPanelProps) => {
  const { messages, isWaiting, isBusy, typingId } = chat;
  const [draft, setDraft] = useState('');
  const panel = useRef<HTMLElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const star = useRef<HTMLDivElement>(null);
  const sky = useRef<ReturnType<typeof createChatSky> | null>(null);
  /** Stays on the newest text, until the visitor scrolls up to read. */
  const isFollowing = useRef(true);
  const isStill = useReducedMotion();
  const isChatting = messages.length > 0;
  const lettersLeft = MAX_QUESTION_LENGTH - draft.length;

  useEffect(() => {
    // On a phone, focusing the message box would open the keyboard over the questions.
    const target = window.matchMedia('(pointer: fine)').matches ? input.current : panel.current;
    target?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!window.matchMedia(FULL_SCREEN).matches) return;
    const page = document.documentElement;
    const lenis = getLenisInstance();
    lenis?.stop();
    page.style.overflow = 'hidden';
    return () => {
      page.style.overflow = '';
      lenis?.start();
    };
  }, []);

  useEffect(() => {
    // A phone's keyboard covers the page instead of resizing it, so fit the chat into what is left.
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => {
      if (view.scale > 1.01) return;
      panel.current?.style.setProperty('--view-height', `${view.height}px`);
      panel.current?.style.setProperty('--view-top', `${view.offsetTop}px`);
    };
    fit();
    view.addEventListener('resize', fit);
    view.addEventListener('scroll', fit);
    return () => {
      view.removeEventListener('resize', fit);
      view.removeEventListener('scroll', fit);
    };
  }, []);

  useEffect(() => {
    if (!canvas.current || !star.current) return;
    const drawing = createChatSky(canvas.current, star.current);
    sky.current = drawing;
    const observer = new ResizeObserver(() => drawing.resize());
    observer.observe(canvas.current);
    if (!isStill) drawing.start();
    return () => {
      observer.disconnect();
      drawing.stop();
    };
  }, [isStill]);

  useEffect(() => sky.current?.setMood({ isChatting, isThinking: isWaiting }), [isChatting, isWaiting]);

  useEffect(() => {
    if (typingId) sky.current?.burst();
  }, [typingId]);

  const handlePointerMove = ({ currentTarget, clientX, clientY, pointerType }: PointerEvent) => {
    if (pointerType !== 'mouse') return;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    sky.current?.lookAt(((clientX - left) / width) * 2 - 1, ((clientY - top) / height) * 2 - 1);
  };

  const followLog = useCallback((log: HTMLDivElement | null) => {
    const box = scroller.current;
    if (!log || !box) return;
    const observer = new ResizeObserver(() => {
      if (isFollowing.current) box.scrollTop = box.scrollHeight;
    });
    observer.observe(log);
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const ask = (question: string) => {
    isFollowing.current = true;
    chat.ask(question);
  };

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (isBusy || !draft.trim()) return;
    ask(draft);
    setDraft('');
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onClose();
  };

  const handleInputKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    submit();
  };

  return (
    <motion.section
      ref={panel}
      className="chat-panel"
      role="dialog"
      aria-label="Chat with Jason's AI assistant"
      tabIndex={-1}
      data-lenis-prevent
      data-chatting={isChatting}
      data-thinking={isWaiting}
      onKeyDown={handleKeyDown}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => sky.current?.lookAt(0, 0)}
      initial={isStill ? { opacity: 0 } : { opacity: 0, clipPath: BUTTON_SHAPE }}
      animate={isStill ? { opacity: 1 } : { opacity: 1, clipPath: WINDOW_SHAPE }}
      exit={isStill ? { opacity: 0 } : { opacity: 0, clipPath: BUTTON_SHAPE, transition: { duration: 0.32, ease: [0.5, 0, 0.8, 0.4], opacity: { delay: 0.2, duration: 0.12 } } }}
      transition={{ duration: isStill ? 0.15 : 0.65, ease: [0.16, 1, 0.3, 1], opacity: { duration: 0.15 } }}
    >
      <canvas ref={canvas} className="chat-sky" aria-hidden="true" />
      <div ref={star} className="chat-star">
        <Star />
      </div>

      <header className="chat-header">
        <h2 hidden={!isChatting}>Jason's AI assistant</h2>
        {isChatting && (
          <button type="button" onClick={chat.clear} aria-label="Start a new chat" title="New chat">
            <SquarePen size={19} aria-hidden="true" />
          </button>
        )}
        <button type="button" onClick={onClose} aria-label="Close chat" title="Close">
          <X size={22} aria-hidden="true" />
        </button>
      </header>

      <div
        ref={scroller}
        className="chat-scroll"
        onScroll={({ currentTarget: box }) => {
          isFollowing.current = box.scrollHeight - box.scrollTop - box.clientHeight < FOLLOW_DISTANCE;
        }}
      >
        {isChatting ? (
          <div ref={followLog} className="chat-log" role="log" aria-busy={isBusy}>
            {messages.map((message, index) => {
              if (message.sender === 'user') return <p key={message.id} className="chat-question">{message.text}</p>;
              if (!message.isError) return <Answer key={message.id} text={message.text} isTyping={message.id === typingId} onTyped={chat.finishTyping} />;
              return (
                <div key={message.id} className="chat-error">
                  <p>{message.text}</p>
                  {index === messages.length - 1 && (
                    <button type="button" onClick={chat.retry}>
                      <RotateCcw size={16} aria-hidden="true" />
                      Try again
                    </button>
                  )}
                </div>
              );
            })}
            {isWaiting && <Thinking />}
          </div>
        ) : (
          <Welcome onAsk={ask} />
        )}
      </div>

      <form className="chat-form" onSubmit={submit}>
        <div className="chat-box" data-busy={isBusy}>
          {/* The copy of the text makes the box grow with it. */}
          <div className="chat-input" data-text={draft}>
            <textarea
              ref={input}
              rows={1}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleInputKeyDown}
              maxLength={MAX_QUESTION_LENGTH}
              placeholder="Ask about Jason"
              aria-label="Your question"
              enterKeyHint="send"
              autoComplete="off"
            />
          </div>
          {typingId ? (
            <button key="skip" type="button" onClick={chat.finishTyping} aria-label="Show the whole answer now" title="Show the whole answer">
              <ChevronsDown size={21} aria-hidden="true" />
            </button>
          ) : (
            <button key="send" type="submit" disabled={isBusy || !draft.trim()} aria-label="Send question" title="Send">
              <ArrowUp size={21} aria-hidden="true" />
            </button>
          )}
        </div>
        <p>{lettersLeft < COUNTDOWN_FROM ? `${lettersLeft} characters left.` : 'Developed by Jason. Clears when this tab closes.'}</p>
      </form>
    </motion.section>
  );
};

export const ChatWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const chat = useChat();
  const { finishTyping, typingId } = chat;

  const close = () => {
    finishTyping();
    setIsOpen(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    const button = launcher.current;
    return () => button?.focus({ preventScroll: true });
  }, [isOpen]);

  useEffect(() => {
    // Someone who went to another tab while waiting sees there that the answer has arrived.
    if (!typingId || !document.hidden) return;
    const title = document.title;
    const restore = () => {
      document.title = title;
    };
    document.title = "Answer ready | Jason's AI assistant";
    document.addEventListener('visibilitychange', restore, { once: true });
    return () => {
      document.removeEventListener('visibilitychange', restore);
      restore();
    };
  }, [typingId]);

  return createPortal(
    <>
      <button ref={launcher} type="button" className="chat-launcher" data-hidden={isOpen} onClick={() => setIsOpen(true)} aria-label="Open chat assistant">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path className="chat-bubble" d="M16 4C9 4 4 8.6 4 14.6c0 3.3 1.6 6.1 4.2 8V28l5-3.1c.9.2 1.8.3 2.8.3 7 0 12-4.7 12-10.6S23 4 16 4Z" />
          <path className="chat-bubble-star" d="M16 7.6l.8 6.2 6.2.8-6.2.8-.8 6.2-.8-6.2-6.2-.8 6.2-.8z" />
        </svg>
      </button>
      <AnimatePresence>{isOpen && <ChatPanel chat={chat} onClose={close} />}</AnimatePresence>
    </>,
    document.body,
  );
};
