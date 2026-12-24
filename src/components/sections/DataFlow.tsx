// Accenture: how data moves from its sources to the AI agents.
import { useEffect, useRef } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { createDataFlow } from './drawDataFlow';

const stages = [
  { name: 'Collect', detail: 'Azure Data Factory' },
  { name: 'Transform', detail: 'Python and PySpark' },
  { name: 'Store', detail: 'SQL' },
  { name: 'Use', detail: 'AI agents and analytics' },
];

export const DataFlow = () => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const flow = useRef<ReturnType<typeof createDataFlow> | null>(null);
  const isOnScreen = useInView(canvas);
  const isStill = useReducedMotion();

  useEffect(() => {
    if (!canvas.current) return;
    const drawing = createDataFlow(canvas.current);
    flow.current = drawing;
    const observer = new ResizeObserver(() => drawing.resize());
    observer.observe(canvas.current);
    return () => {
      observer.disconnect();
      drawing.stop();
    };
  }, []);

  useEffect(() => {
    if (!isOnScreen || isStill) return;
    const drawing = flow.current;
    drawing?.start();
    return () => drawing?.stop();
  }, [isOnScreen, isStill]);

  return (
    <div className="flow">
      <canvas ref={canvas} aria-hidden="true" />
      <ol>
        {stages.map((stage) => (
          <li key={stage.name}>
            <strong>{stage.name}</strong>
            {stage.detail}
          </li>
        ))}
      </ol>
    </div>
  );
};
