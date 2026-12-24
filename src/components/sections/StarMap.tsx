// The tools as a map of the night sky: every group is a constellation, every tool is a star in it.
import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { useInView } from 'framer-motion';
import { toolGroups, type ToolGroup } from '../../data';
import { toolIcons } from './toolIcons';

interface Figure {
  width: number;
  /** One [x, y] for each tool, in order around the outline. */
  points: [number, number][];
  /** Lines besides the outline, as pairs of points. */
  extraLines?: [number, number][];
  /** The picture drawn faintly behind the stars, like in an old star atlas. */
  art: string;
  /** Where the title sits inside the picture, in percent. */
  title: { top: number; width: number };
  /** How far it drifts with the pointer. Things further away move less. */
  depth: number;
}

const HEIGHT = 460;
const STAR_DELAY = 0.09;
/** Lines stop this far from a star, like on a printed star map. */
const LINE_GAP = 27;

/** Star dust: tiny dots spread over the picture. The same seed always gives the same sky. */
const createDust = (seed: number, count: number, width: number) => {
  let value = seed;
  const next = () => (value = (value * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () => `M${(next() * width).toFixed(1)} ${(next() * HEIGHT).toFixed(1)}h0`).join('');
};

const shorten = ([x1, y1]: [number, number], [x2, y2]: [number, number]) => {
  const share = LINE_GAP / Math.hypot(x2 - x1, y2 - y1);
  const [dx, dy] = [(x2 - x1) * share, (y2 - y1) * share];
  return { x1: x1 + dx, y1: y1 + dy, x2: x2 - dx, y2: y2 - dy };
};

const figures: Record<string, Figure> = {
  // A cloud
  data: {
    width: 416,
    points: [[158, 92], [256, 86], [340, 176], [383, 260], [322, 345], [184, 349], [52, 320], [48, 202]],
    art: 'M88 345 A91 91 0 0 1 92 172 A117 92 0 0 1 326 168 A95 95 0 0 1 344 345 Z',
    title: { top: 50, width: 36 },
    depth: 7,
  },
  // A laptop
  apps: {
    width: 520,
    points: [[82, 54], [200, 54], [320, 54], [438, 54], [438, 172], [438, 290], [488, 398], [340, 398], [180, 398], [32, 398], [82, 290], [82, 172]],
    extraLines: [[10, 5]],
    art: 'M98 54 H422 Q438 54 438 70 V290 H82 V70 Q82 54 98 54 Z M82 290 H438 L488 386 Q492 398 478 398 H42 Q28 398 32 386 Z M196 366 L208 338 H312 L324 366 Z',
    title: { top: 37.5, width: 46 },
    depth: 12,
  },
  // A chat bubble
  ai: {
    width: 416,
    points: [[70, 111], [208, 102], [346, 111], [346, 291], [196, 300], [104, 392], [70, 291]],
    art: 'M100 102 H316 Q354 102 354 140 V262 Q354 300 316 300 H190 L104 392 V300 H100 Q62 300 62 262 V140 Q62 102 100 102 Z',
    title: { top: 46, width: 58 },
    depth: 7,
  },
};

const Constellation = ({ group }: { group: ToolGroup }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isShown = useInView(ref, { once: true, amount: 0.3 });
  const isOnScreen = useInView(ref);
  const [picked, setPicked] = useState(0);
  const { width, points, extraLines = [], art, title, depth } = figures[group.id];
  const tool = group.tools[picked];

  const lines = [...points.map((_, index) => [index, (index + 1) % points.length]), ...extraLines];
  const outline = `M${points.map((point) => point.join(' ')).join('L')}Z`;

  return (
    <div ref={ref} className="constellation" data-shown={isShown} data-live={isOnScreen} style={{ '--depth': depth, '--count': points.length } as CSSProperties}>
      <div className="figure" style={{ aspectRatio: `${width} / ${HEIGHT}` }}>
        <svg viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
          <path className="figure-art" d={art} />
          <path className="figure-dust" d={createDust(width + depth, 46, width)} />
          <path className="figure-dust figure-dust-large" d={createDust(width * depth, 12, width)} />
          {lines.map(([from, to]) => (
            <line
              key={`${from}-${to}`}
              className="figure-line"
              data-lit={from === picked || to === picked}
              {...shorten(points[from], points[to])}
              pathLength={1}
              style={{ '--wait': `${(from * STAR_DELAY + 0.15).toFixed(2)}s` } as CSSProperties}
            />
          ))}
          <path className="figure-comet" d={outline} pathLength={1} />
        </svg>

        <h3 className="figure-title" style={{ top: `${title.top}%`, width: `${title.width}%` }}>{group.title}</h3>

        {group.tools.map(({ id, name, brightness }, index) => (
          <button
            key={id}
            type="button"
            className="star"
            data-brightness={brightness}
            aria-pressed={index === picked}
            style={{
              left: `${(points[index][0] / width) * 100}%`,
              top: `${(points[index][1] / HEIGHT) * 100}%`,
              '--light': toolIcons[id].color,
              '--wait': `${(index * STAR_DELAY).toFixed(2)}s`,
              '--twinkle': `${3 + ((index * 7) % 5) * 0.6}s`,
            } as CSSProperties}
            onClick={() => setPicked(index)}
            onFocus={() => setPicked(index)}
            onPointerEnter={({ pointerType }) => pointerType === 'mouse' && setPicked(index)}
          >
            <span className="star-logo" aria-hidden="true">
              <span style={{ scale: toolIcons[id].scale }}>{toolIcons[id].logo}</span>
            </span>
            <span className="star-label">{name}</span>
          </button>
        ))}
      </div>

      <div className="star-info" aria-live="polite">
        <div key={tool.id}>
          <p className="star-info-name">{tool.name}</p>
          <p>{tool.about} {tool.usedIn}</p>
        </div>
      </div>
    </div>
  );
};

export const StarMap = () => {
  /** The map drifts a little with the pointer, so it feels deep. */
  const drift = ({ clientX, clientY, currentTarget, pointerType }: PointerEvent<HTMLDivElement>) => {
    if (pointerType !== 'mouse') return;
    currentTarget.style.setProperty('--drift-x', (0.5 - clientX / window.innerWidth).toFixed(3));
    currentTarget.style.setProperty('--drift-y', (0.5 - clientY / window.innerHeight).toFixed(3));
  };

  return (
    <div className="star-map" onPointerMove={drift}>
      {toolGroups.map((group) => <Constellation key={group.id} group={group} />)}
    </div>
  );
};
