// The rings around Jason in the first screen. The far half of each ring is drawn behind the photo, the near half in front.
import type { createPlanet } from './drawPlanet';

const WHITE = '#ffffff';
const BLUE = '#7db0ff';

/** Sizes are shares of the picture's height. A ring turns once in `turn` seconds, backwards if that is negative. */
export const RINGS = [
  { width: 0.44, height: 0.105, tilt: -0.24, middle: 0.655, turn: 52, stars: 210, tools: ['azure', 'pyspark', 'sql'] },
  { width: 0.53, height: 0.15, tilt: 0.17, middle: 0.69, turn: -68, stars: 280, tools: ['python', 'databricks', 'react'] },
];
/** Extra thin lines beside each ring, as shares of its size. */
const LANES = [{ lane: 1, light: 1 }, { lane: 1.055, light: 0.45 }, { lane: 0.95, light: 0.3 }];
const COMET_TURN = 9;
const COMET_TAIL = 30;
/** Seconds the rings need to open when the page appears. */
const OPENING = 2.2;
const LONGEST_FRAME = 0.05;
/** The planet turns so slowly that it only needs a new picture this often, in seconds. */
const PLANET_PAUSE = 0.03;
const FULL_CIRCLE = Math.PI * 2;

interface RingStar { angle: number; lane: number; size: number; speed: number; phase: number; isBlue: boolean }
interface OrbitParts {
  box: HTMLElement;
  planet: ReturnType<typeof createPlanet>;
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  /** In the order of the tools in RINGS. */
  moons: HTMLElement[];
  isStill: boolean;
}

const random = (from: number, to: number) => from + Math.random() * (to - from);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const limit = (share: number) => Math.max(0, Math.min(1, share));

export const createOrbits = ({ box, planet, back, front, moons, isStill }: OrbitParts) => {
  const pens = [back, front].map((canvas) => canvas.getContext('2d')!);
  let width = 0;
  let height = 0;
  /** The picture's height, and how much narrower the rings are on small screens. */
  let unit = 0;
  let squeeze = 1;
  let frame = 0;
  let lastTime = 0;
  let clock = 0;
  let planetClock = 0;
  const look = { x: 0, y: 0, toX: 0, toY: 0 };
  const share = window.innerWidth < 1024 ? 0.55 : 1;
  const rings = RINGS.map((ring) => ({
    ...ring,
    // Most of it is fine dust, and a few stars are large.
    swarm: Array.from({ length: Math.round(ring.stars * share) }, (): RingStar => ({
      angle: random(0, FULL_CIRCLE), lane: 1 + random(-1, 1) ** 3 * 0.12, size: 0.35 + Math.random() ** 4 * 1.7, speed: random(0.8, 1.6), phase: random(0, 6.3), isBlue: Math.random() < 0.45,
    })),
  }));

  /** A place on a ring, from the middle of the canvas. `depth` goes from -1, furthest away, to 1, nearest. */
  const place = (ring: (typeof rings)[number], angle: number, lane = 1) => {
    const opened = isStill ? 1 : 1 - (1 - limit(clock / OPENING)) ** 4;
    const size = unit * squeeze * lane * mix(0.45, 1, opened);
    const x = Math.cos(angle) * ring.width * size;
    const y = Math.sin(angle) * (ring.height + look.y * 0.018) * size;
    const tilt = ring.tilt + look.x * 0.05;
    return {
      x: width / 2 + x * Math.cos(tilt) - y * Math.sin(tilt),
      y: ring.middle * unit + x * Math.sin(tilt) + y * Math.cos(tilt),
      depth: Math.sin(angle),
    };
  };

  const dot = (pen: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    pen.beginPath();
    pen.arc(x, y, size, 0, FULL_CIRCLE);
    pen.fill();
  };

  const drawRing = (ring: (typeof rings)[number], shown: number) => {
    const direction = Math.sign(ring.turn);
    // The lines: their far half first, then the near one.
    pens.forEach((pen, isFront) => {
      pen.strokeStyle = BLUE;
      pen.lineWidth = 1;
      for (const { lane, light } of LANES) {
        pen.globalAlpha = shown * light * (isFront ? 0.46 : 0.24);
        pen.beginPath();
        for (let step = 0; step <= 48; step += 1) {
          const { x, y } = place(ring, ((isFront ? 0 : 1) + step / 48) * Math.PI, lane);
          pen.lineTo(x, y);
        }
        pen.stroke();
      }
    });

    for (const { angle, lane, size, speed, phase, isBlue } of ring.swarm) {
      const { x, y, depth } = place(ring, angle + (clock * speed * FULL_CIRCLE) / ring.turn, lane);
      const pen = pens[depth > 0 ? 1 : 0];
      pen.fillStyle = isBlue ? BLUE : WHITE;
      pen.globalAlpha = shown * mix(0.3, 0.95, (depth + 1) / 2) * (0.7 + 0.3 * Math.sin(clock * 2 + phase));
      dot(pen, x, y, size * mix(0.7, 1.25, (depth + 1) / 2));
    }

    // One bright comet with a tail on every ring.
    const head = (clock * direction * FULL_CIRCLE) / COMET_TURN + ring.tilt * 9;
    for (let step = COMET_TAIL; step >= 0; step -= 1) {
      const { x, y, depth } = place(ring, head - direction * step * 0.022);
      const pen = pens[depth > 0 ? 1 : 0];
      const strength = 1 - step / (COMET_TAIL + 1);
      pen.fillStyle = step < 4 ? WHITE : BLUE;
      pen.globalAlpha = shown * strength ** 2 * mix(0.45, 1, (depth + 1) / 2);
      dot(pen, x, y, mix(0.5, 2.9, strength) * mix(0.8, 1.15, (depth + 1) / 2));
    }
  };

  const placeMoons = (shown: number) => {
    let index = 0;
    for (const ring of rings) {
      ring.tools.forEach((_, order) => {
        const { x, y, depth } = place(ring, (order / ring.tools.length + clock / ring.turn) * FULL_CIRCLE + ring.tilt * 4);
        const moon = moons[index];
        index += 1;
        moon.style.transform = `translate(${(x - width / 2).toFixed(1)}px, ${y.toFixed(1)}px) scale(${mix(0.72, 1.08, (depth + 1) / 2).toFixed(3)})`;
        moon.style.zIndex = depth > 0 ? '4' : '1';
        moon.style.opacity = (shown * mix(0.5, 1, limit(depth * 2 + 1))).toFixed(2);
        moon.style.setProperty('--near', limit(depth * 3).toFixed(2));
      });
    }
  };

  const draw = () => {
    for (const pen of pens) {
      // The whole canvas in real pixels, or screens set to 125% keep old light in the last row.
      pen.save();
      pen.setTransform(1, 0, 0, 1, 0, 0);
      pen.clearRect(0, 0, pen.canvas.width, pen.canvas.height);
      pen.restore();
    }
    const shown = isStill ? 1 : limit(clock / 1.2);
    rings.forEach((ring) => drawRing(ring, shown));
    placeMoons(shown);
    box.style.setProperty('--look', look.x.toFixed(3));
    if (clock === 0 || clock - planetClock > PLANET_PAUSE) {
      planetClock = clock;
      planet?.draw(clock, look.x, look.y);
    }
  };

  const tick = (time: number) => {
    const seconds = Math.min(LONGEST_FRAME, Math.max(0, time - lastTime) / 1000);
    lastTime = time;
    clock += seconds;
    const near = 1 - Math.exp(-3 * seconds);
    look.x = mix(look.x, look.toX, near);
    look.y = mix(look.y, look.toY, near);
    draw();
    frame = requestAnimationFrame(tick);
  };

  return {
    resize() {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      width = back.clientWidth;
      height = back.clientHeight;
      unit = box.clientHeight;
      // The widest ring with a tool on it still has to fit between the picture's middle and the edge of the screen.
      const { left, width: boxWidth } = box.getBoundingClientRect();
      const room = document.documentElement.clientWidth - (left + boxWidth / 2) - moons[0].offsetWidth * 0.6;
      squeeze = Math.min(1, room / (Math.max(...RINGS.map((ring) => ring.width)) * unit));
      for (const pen of pens) {
        pen.canvas.width = Math.round(width * scale);
        pen.canvas.height = Math.round(height * scale);
        pen.setTransform(scale, 0, 0, scale, 0, 0);
      }
      planet?.resize();
      planet?.draw(clock, look.x, look.y);
      draw();
    },
    /** Where the pointer is, from -1 to 1. The rings lean towards it. */
    lookAt(x: number, y: number) {
      look.toX = x;
      look.toY = y;
    },
    start() {
      cancelAnimationFrame(frame);
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
    },
  };
};
