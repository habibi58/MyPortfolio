import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

const MS_PER_CHARACTER = 22;
const SHORTEST_MS = 800;
const LONGEST_MS = 5000;

/** Types `text` out while `isActive`, then calls `onDone`. Returns the part to show right now. */
export function useTyped(text: string, isActive: boolean, onDone?: () => void) {
  const [length, setLength] = useState(0);
  const isStill = useReducedMotion();

  useEffect(() => {
    if (!isActive) return;
    const duration = isStill ? 1 : Math.min(LONGEST_MS, Math.max(SHORTEST_MS, text.length * MS_PER_CHARACTER));
    let start = 0;
    let frame = 0;
    const step = (now: number) => {
      start ||= now;
      const share = Math.min(1, (now - start) / duration);
      setLength(Math.ceil(share * text.length));
      if (share < 1) frame = requestAnimationFrame(step);
      else onDone?.();
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [text, isActive, isStill, onDone]);

  return isActive ? text.slice(0, length) : text;
}
