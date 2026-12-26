// The movement of the ID card on phones and tablets: it hangs from a strap, follows the finger, stretches and springs back.
// A light copy of the 3D badge that computers show. All sizes are in pixels, with the hook at 0, 0.

/** Where the strap ends in the card picture, which is 240 pixels wide on the page. Same as in AboutSection.css. */
const PIVOT = { x: 118.4, y: 12.9 };
/** The hook is this far above the visible part. */
const HOOK_ABOVE = 45;
const STRAP = 115;
const PIECES = 6;
/** From the end of the strap down to the middle of the card. */
const DROP = 227;
const TAUT = STRAP + DROP;
const MAX_STRETCH = 130;

const STEP = 1 / 120;
const LONGEST_FRAME = 1 / 20;
const GRAVITY = 3000;
const AIR = 1.7;
const SPRING_FORCE = 70;
/** Keeps the card from flying up so fast that the strap folds. */
const MAX_LAUNCH_SPEED = 750;
const START_ANGLE = 0.5;
/** While held, the card turns to follow the strap between these distances from the hook. */
const FOLLOW_FROM = 180;
const FOLLOW_TO = 300;

const STRAP_WIDTH = 27;
/** The part of the strap picture that shows, which ends just after the name on it. */
const PRINT = { from: 33, to: 900 };
const SLICES = 26;

interface Point { x: number; y: number }
interface Body extends Point { lastX: number; lastY: number; ease: number }
interface SwingParts {
  card: HTMLElement;
  strap: HTMLCanvasElement;
  strapPicture: string;
  isStill: boolean;
}

const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const limit = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value));
const smooth = (share: number) => share * share * (3 - 2 * share);

export const createSwing = ({ card, strap, strapPicture, isStill }: SwingParts) => {
  const pen = strap.getContext('2d')!;
  const print = new Image();
  print.src = strapPicture;

  const angle = isStill ? 0 : START_ANGLE;
  const at = (distance: number): Point => ({ x: Math.sin(angle) * distance, y: Math.cos(angle) * distance });
  /** `ease` is how easily something is pulled along: the hook not at all, the heavy card hardly. */
  const body = (distance: number, ease: number): Body => {
    const { x, y } = at(distance);
    return { x, y, lastX: x, lastY: y, ease };
  };
  const rope = Array.from({ length: PIECES + 1 }, (_, index) => body((STRAP * index) / PIECES, index === 0 ? 0 : 1));
  const end = rope[PIECES];
  end.ease = 0.3;
  const middle = body(TAUT, 0.05);

  let frame = 0;
  let lastTime = 0;
  let clock = 0;
  let due = 0;
  /** Where the finger wants the middle of the card. */
  let goal: Point | null = null;
  let grabbedAt: Point = { x: 0, y: 0 };
  let isSpringingBack = false;
  let speed = 0;
  let lean = -angle;
  let turn = 0;
  let side = 0;
  let sideSpeed = 0;
  let isFlipped = false;

  const moveFreely = (point: Body, push = 0) => {
    const slower = 1 - AIR * STEP;
    const { x, y } = point;
    point.x += (x - point.lastX) * slower + push * STEP * STEP;
    point.y += (y - point.lastY) * slower + GRAVITY * STEP * STEP;
    point.lastX = x;
    point.lastY = y;
  };

  /** Brings two points back to their distance. A strap only pulls, it never pushes. */
  const connect = (one: Body, two: Body, length: number, isStrap: boolean) => {
    const x = two.x - one.x;
    const y = two.y - one.y;
    const distance = Math.hypot(x, y) || 1;
    if (isStrap && distance <= length) return;
    const share = (distance - length) / distance / (one.ease + two.ease || 1);
    one.x += x * share * one.ease;
    one.y += y * share * one.ease;
    two.x -= x * share * two.ease;
    two.y -= y * share * two.ease;
  };

  const holdStrap = (rounds: number) => {
    for (let round = 0; round < rounds; round += 1) {
      for (let index = 0; index < PIECES; index += 1) connect(rope[index], rope[index + 1], STRAP / PIECES, true);
    }
  };

  const place = (point: Body, x: number, y: number) => {
    point.lastX = point.x;
    point.lastY = point.y;
    point.x = x;
    point.y = y;
  };

  /** The card is held or springs back: it goes where the finger is, and the strap follows. */
  const moveHeld = () => {
    let { x, y } = middle;
    if (goal) {
      x = mix(x, goal.x, 0.3);
      y = mix(y, goal.y, 0.3);
      speed = 0;
    } else {
      const length = Math.hypot(x, y);
      speed += (length - TAUT) * SPRING_FORCE * STEP;
      const next = Math.max(TAUT, length - speed * STEP);
      x *= next / length;
      y *= next / length;
    }
    place(middle, x, y);

    const distance = Math.hypot(x, y);
    const follow = smooth(limit((distance - FOLLOW_FROM) / (FOLLOW_TO - FOLLOW_FROM), 0, 1));
    lean = mix(lean, Math.atan2(-x, y) * follow, 0.14);
    place(end, x + Math.sin(lean) * DROP, y - Math.cos(lean) * DROP);

    if (Math.hypot(end.x, end.y) > STRAP * 0.98) {
      rope.forEach((point, index) => index > 0 && index < PIECES && place(point, (end.x * index) / PIECES, (end.y * index) / PIECES));
    } else {
      const { ease } = end;
      end.ease = 0;
      rope.forEach((point, index) => index > 0 && index < PIECES && moveFreely(point));
      holdStrap(14);
      end.ease = ease;
    }

    if (goal || distance > TAUT + 0.5) return;
    // The strap is back to its length. The card keeps some of its speed and jumps up a little.
    isSpringingBack = false;
    const jump = (Math.min(speed, MAX_LAUNCH_SPEED) * STEP) / distance;
    for (const point of [...rope.slice(1), middle]) {
      point.lastX = point.x + point.x * jump;
      point.lastY = point.y + point.y * jump;
    }
  };

  const move = () => {
    clock += STEP;
    if (goal || isSpringingBack) {
      moveHeld();
    } else {
      rope.forEach((point, index) => index > 0 && moveFreely(point));
      moveFreely(middle, isStill ? 0 : Math.sin(clock * 1.5) * 70);
      for (let round = 0; round < 10; round += 1) {
        holdStrap(1);
        connect(end, middle, DROP, false);
      }
      lean = Math.atan2(end.x - middle.x, middle.y - end.y);
    }

    // It turns a little with its movement, like a real card in the air.
    const drift = (middle.x - middle.lastX) / STEP;
    const idle = isStill ? 0 : Math.sin(clock * 0.9) * 0.1;
    turn = mix(turn, idle + limit(drift / 1500, -0.5, 0.5), 0.05);
    sideSpeed += ((isFlipped ? Math.PI : 0) - side) * 110 * STEP;
    sideSpeed *= 1 - 13 * STEP;
    side += sideSpeed * STEP;
  };

  /** A smooth line through the strap's points. */
  const strapAt = (share: number): Point => {
    const spot = share * PIECES;
    const index = Math.min(PIECES - 1, Math.floor(spot));
    const [a, b, c, d] = [rope[Math.max(0, index - 1)], rope[index], rope[index + 1], rope[Math.min(PIECES, index + 2)]];
    const t = spot - index;
    const curve = (p: number, q: number, r: number, s: number) => q + 0.5 * t * (r - p + t * (2 * p - 5 * q + 4 * r - s + t * (3 * (q - r) + s - p)));
    return { x: curve(a.x, b.x, c.x, d.x), y: curve(a.y, b.y, c.y, d.y) };
  };

  const draw = () => {
    const across = card.offsetWidth / 2;
    card.style.transform = `translate(${(end.x + across - PIVOT.x).toFixed(2)}px, ${(end.y - HOOK_ABOVE - PIVOT.y).toFixed(2)}px) rotate(${lean.toFixed(4)}rad) perspective(900px) rotateY(${(turn + side).toFixed(4)}rad)`;
    card.style.setProperty('--glare', `${((turn * 1.6 + lean * 0.5) * 100).toFixed(1)}%`);

    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, strap.width, strap.height);
    if (!print.naturalWidth) return;
    const scale = strap.width / strap.clientWidth;
    let from = strapAt(0);
    for (let slice = 0; slice < SLICES; slice += 1) {
      const to = strapAt((slice + 1) / SLICES);
      const way = Math.atan2(to.y - from.y, to.x - from.x);
      const [cos, sin] = [Math.cos(way) * scale, Math.sin(way) * scale];
      pen.setTransform(cos, sin, -sin, cos, strap.width / 2 + from.x * scale, (from.y - HOOK_ABOVE) * scale);
      const wide = (PRINT.to - PRINT.from) / SLICES;
      const long = Math.hypot(to.x - from.x, to.y - from.y);
      pen.drawImage(print, PRINT.from + wide * slice, 0, wide, print.naturalHeight, 0, -STRAP_WIDTH / 2, long + (slice < SLICES - 1 ? 0.8 : 0), STRAP_WIDTH);
      from = to;
    }
  };

  const tick = (time: number) => {
    due += Math.min(LONGEST_FRAME, Math.max(0, time - lastTime) / 1000);
    lastTime = time;
    for (; due >= STEP; due -= STEP) move();
    draw();
    frame = requestAnimationFrame(tick);
  };

  /** From a place on the screen to one measured from the hook. */
  const fromScreen = (x: number, y: number): Point => {
    const box = strap.getBoundingClientRect();
    return { x: x - box.left - box.width / 2, y: y - box.top + HOOK_ABOVE };
  };

  print.onload = draw;

  return {
    resize() {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      strap.width = Math.round(strap.clientWidth * scale);
      strap.height = Math.round(strap.clientHeight * scale);
      draw();
    },
    start() {
      cancelAnimationFrame(frame);
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
    },
    grab(x: number, y: number) {
      const finger = fromScreen(x, y);
      grabbedAt = { x: finger.x - middle.x, y: finger.y - middle.y };
      goal = { x: middle.x, y: middle.y };
      isSpringingBack = false;
    },
    pull(x: number, y: number) {
      if (!goal) return;
      const finger = fromScreen(x, y);
      goal = { x: finger.x - grabbedAt.x, y: finger.y - grabbedAt.y };
      // The strap stretches easily at first, then harder.
      const distance = Math.hypot(goal.x, goal.y);
      const extra = distance - TAUT;
      if (extra <= 0) return;
      const length = TAUT + MAX_STRETCH * (1 - Math.exp(-extra / MAX_STRETCH));
      goal = { x: (goal.x * length) / distance, y: (goal.y * length) / distance };
    },
    letGo() {
      goal = null;
      isSpringingBack = Math.hypot(middle.x, middle.y) > TAUT + 2;
    },
    flip() {
      isFlipped = !isFlipped;
    },
  };
};
