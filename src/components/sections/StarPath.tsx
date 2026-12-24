import { useRef } from 'react';
import type { CSSProperties } from 'react';
import { useInView } from 'framer-motion';
import type { Stop } from '../../data';

/** Where each star sits: down from the top when side by side, in from the left when stacked. */
const DROPS = [118, 44, 92, 14];
const INDENTS = [12, 34, 10, 30];

const PathStop = ({ stop, index, isLast }: { stop: Stop; index: number; isLast: boolean }) => {
  const ref = useRef<HTMLLIElement>(null);
  const isShown = useInView(ref, { once: true, margin: '0px 0px -18% 0px' });
  const drop = DROPS[index % DROPS.length];
  const indent = INDENTS[index % INDENTS.length];
  const next = (index + 1) % DROPS.length;

  return (
    <li
      ref={ref}
      className="path-stop"
      data-shown={isShown}
      style={{ '--index': index, '--drop': `${drop}px`, '--indent': `${indent}px` } as CSSProperties}
    >
      {!isLast && (
        <>
          <svg className="path-line path-line-wide" aria-hidden="true">
            <line x1="0" y1={drop} x2="100%" y2={DROPS[next]} pathLength={1} />
          </svg>
          <svg className="path-line path-line-tall" aria-hidden="true">
            <line x1={indent} y1="0" x2={INDENTS[next]} y2="100%" pathLength={1} />
          </svg>
        </>
      )}
      <span className="path-star" aria-hidden="true" />
      <div className="path-text">
        <h4>{stop.place}</h4>
        <p>{stop.text}</p>
      </div>
    </li>
  );
};

/** Jason's path drawn as a constellation: each star lights up, then a line reaches for the next. */
export const StarPath = ({ stops }: { stops: Stop[] }) => (
  <ol className="star-path">
    {stops.map((stop, index) => (
      <PathStop key={stop.place} stop={stop} index={index} isLast={index === stops.length - 1} />
    ))}
  </ol>
);
