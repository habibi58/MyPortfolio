import { Fragment, useRef } from 'react';
import type { CSSProperties, HTMLAttributes } from 'react';
import { useInView } from 'framer-motion';
import './Reveal.css';

/** Starts once the element is a little above the bottom edge of the screen, and never replays. */
const VIEW = { once: true, margin: '0px 0px -10% 0px' } as const;
const WORD_DELAY = 0.06;

const delayStyle = (seconds: number) => ({ '--reveal-delay': `${seconds.toFixed(2)}s` }) as CSSProperties;

interface RevealProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'article' | 'li' | 'p' | 'h3';
  /** Seconds to wait, so neighbours can follow one after another. */
  delay?: number;
}

export const Reveal = ({ as = 'div', delay = 0, className = '', style, ...rest }: RevealProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const isShown = useInView(ref, VIEW);
  const Tag = as as 'div';

  return <Tag ref={ref} className={`reveal ${className}`} data-shown={isShown} style={{ ...style, ...delayStyle(delay) }} {...rest} />;
};

/** Reveals a line of text word by word. `skip` continues the count from an earlier line. */
export const RevealWords = ({ text, skip = 0 }: { text: string; skip?: number }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isShown = useInView(ref, VIEW);

  return (
    <span ref={ref}>
      {text.split(' ').map((word, index) => (
        <Fragment key={index}>
          {index > 0 && ' '}
          <span className="reveal reveal-word" data-shown={isShown} style={delayStyle((skip + index) * WORD_DELAY)}>
            {word}
          </span>
        </Fragment>
      ))}
    </span>
  );
};
