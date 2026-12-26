// The moving part of the loading intro. A star writes the logo in one line of light, takes its place
// above the j, and then the logo flies to the menu and the name to the first screen while the page opens.
import { LOGO_BOX, LOGO_J, LOGO_M, LOGO_STAR_CENTER } from '../Logo/logoShapes';

const WHITE = '#ffffff';
const BLUE = '#7db0ff';

/** The star's way through the logo. Two parts leave a letter behind; the others lead from one to the next. */
const ROUTE = [
  { path: 'M34.5 31C34.5 54 11 68 11 45', letter: null },
  { path: LOGO_M, letter: 0 },
  { path: 'M34 45C34 52 35 55 40 55', letter: null },
  { path: LOGO_J, letter: 1 },
  { path: 'M49 31V16', letter: null },
];

/** All times are in seconds. */
const START_AT = 0.3;
const LAND_AT = 2.3;
const TEXT_AT = 1.6;
const OPEN_AT = 3.6;
const FLIGHT = 1.2;
const FLASH = 1.1;
/** The logo and the name have arrived, and the last sparks go out. */
const AFTERGLOW = 0.5;
/** On slow phones the intro skips ahead instead of taking longer, but never by more than this. */
const LONGEST_FRAME = 0.25;

/** The star's size while it waits and writes. Its size in the logo is 1. The waiting star in index.html matches this. */
const SMALL_STAR = 0.5;
/** In logo units, like the tail's length. */
const ROUTE_STEP = 1.5;
const TAIL_STEPS = 26;
const TAIL_LENGTH = 34;

interface Point { x: number; y: number }
interface SkyStar extends Point { depth: number; phase: number }
interface Spark extends Point { vx: number; vy: number; age: number; life: number; size: number }

interface IntroParts {
  /** Gets data-written and data-leaving, which start the animations in LoadingScreen.css. */
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  logo: SVGSVGElement;
  letters: SVGPathElement[];
  star: SVGPathElement;
  /** The logo is written, so the page can be put behind the intro. */
  onWritten: () => void;
  onFinished: () => void;
}

const random = (from: number, to: number) => from + Math.random() * (to - from);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const limit = (share: number) => Math.max(0, Math.min(1, share));
const smooth = (share: number) => share * share * (3 - 2 * share);
/** Goes a little past the end and comes back. */
const spring = (share: number) => 1 + 2.9 * (share - 1) ** 3 + 1.9 * (share - 1) ** 2;

/** Reads the route once, as points one step apart, because asking the browser in every frame is slow. */
const measureRoute = () => {
  let length = 0;
  const points: Point[] = [];
  const parts = ROUTE.map(({ path, letter }) => {
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    line.setAttribute('d', path);
    const part = { letter, from: length, length: line.getTotalLength() };
    length += part.length;
    for (; points.length * ROUTE_STEP < length; ) {
      const { x, y } = line.getPointAtLength(points.length * ROUTE_STEP - part.from);
      points.push({ x, y });
    }
    return part;
  });
  points.push({ ...LOGO_STAR_CENTER });
  return { parts, length, points };
};

export const createIntro = ({ root, canvas, logo, letters, star, onWritten, onFinished }: IntroParts) => {
  const pen = canvas.getContext('2d')!;
  const words = [...root.querySelectorAll<HTMLElement>('.intro-word')];
  const route = measureRoute();
  let width = 0;
  let height = 0;
  /** The logo's size and place on the screen: pixels per logo unit, and where the unit 0, 0 is. */
  let unit = 1;
  let origin = { x: 0, y: 0 };
  let frame = 0;
  let lastTime = 0;
  let clock = 0;
  let isReady = false;
  let hasLanded = false;
  let hasAskedForPage = false;
  /** Seconds since the logo left for the menu. */
  let leaving: number | null = null;
  let hasArrived = false;
  let flight = { x: 0, y: 0, scale: 1 };
  /** What the page has in the places the logo and the name fly to. Hidden until they arrive. */
  let goals: (HTMLElement | SVGSVGElement)[] = [];
  let sky: SkyStar[] = [];
  let sparks: Spark[] = [];
  let sparksDue = 0;

  const toScreen = ({ x, y }: Point): Point => ({ x: origin.x + x * unit, y: origin.y + y * unit });

  const pointAt = (distance: number): Point => {
    const step = Math.max(0, distance) / ROUTE_STEP;
    const index = Math.min(route.points.length - 2, Math.floor(step));
    const [from, to] = [route.points[index], route.points[index + 1]];
    const share = Math.min(1, step - index);
    return { x: mix(from.x, to.x, share), y: mix(from.y, to.y, share) };
  };

  const written = () => smooth(limit((clock - START_AT) / (LAND_AT - START_AT))) * route.length;

  /** Where the logo is on its way to the menu. It first rises and then swings to the side. */
  const flightAt = (share: number) => {
    const eased = smooth(smooth(share));
    return { x: flight.x * eased ** 1.35, y: flight.y * eased ** 0.8, scale: mix(1, flight.scale, eased) };
  };

  const flyingStar = (): Point => {
    const home = toScreen(LOGO_STAR_CENTER);
    if (leaving === null) return home;
    const { x, y, scale } = flightAt(limit(leaving / FLIGHT));
    const middle = toScreen({ x: LOGO_BOX.x + LOGO_BOX.width / 2, y: LOGO_BOX.y + LOGO_BOX.height / 2 });
    return { x: middle.x + x + (home.x - middle.x) * scale, y: middle.y + y + (home.y - middle.y) * scale };
  };

  const addSpark = ({ x, y }: Point, power: number, life: number, size: number) => {
    const angle = random(0, Math.PI * 2);
    const speed = power * random(0.2, 1);
    sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: random(0.5, 1) * life, size });
  };

  const burst = (at: Point, count: number, power: number) => {
    for (let index = 0; index < count; index += 1) addSpark(at, power, 1, random(1, 2.4));
  };

  /** Writes the letters up to where the star is. */
  const writeLetters = (distance: number) => {
    for (const { letter, from, length } of route.parts) {
      if (letter === null) continue;
      const done = limit((distance - from) / length) * length;
      letters[letter].style.visibility = done > 0 ? 'visible' : 'hidden';
      letters[letter].style.strokeDasharray = `${done} ${length + 1}`;
    }
  };

  const placeStar = (distance: number) => {
    const { x, y } = hasLanded ? LOGO_STAR_CENTER : pointAt(distance);
    const landed = limit((clock - LAND_AT) / 0.7);
    const scale = hasLanded ? mix(SMALL_STAR, 1, spring(landed)) : SMALL_STAR;
    const turn = hasLanded ? 90 * spring(landed) : 0;
    star.setAttribute('transform', `translate(${x} ${y}) rotate(${turn}) scale(${scale}) translate(${-LOGO_STAR_CENTER.x} ${-LOGO_STAR_CENTER.y})`);
  };

  const moveSky = (seconds: number) => {
    const middle = toScreen({ x: 34.5, y: 31 });
    // The sky is drawn in while the star writes, pushed back when it lands, and rushes past when the page opens.
    const sinceLanding = clock - LAND_AT;
    let speed = -70 * Math.sin(limit((clock - START_AT) / (LAND_AT - START_AT)) * Math.PI);
    if (sinceLanding > 0) speed = 620 * Math.exp(-4 * sinceLanding) + 12;
    if (leaving !== null) speed += 2600 * limit(leaving / FLIGHT) ** 1.5;
    for (const item of sky) {
      const away = Math.hypot(item.x - middle.x, item.y - middle.y) || 1;
      const step = speed * item.depth * seconds;
      item.x += ((item.x - middle.x) / away) * step;
      item.y += ((item.y - middle.y) / away) * step;
    }
    return { middle, speed };
  };

  const moveSparks = (seconds: number) => {
    const isWriting = clock > START_AT && !hasLanded;
    const isFlying = leaving !== null && !hasArrived;
    if (isWriting || isFlying) {
      sparksDue += seconds * (isWriting ? 95 : 70);
      const at = isWriting ? toScreen(pointAt(written())) : flyingStar();
      for (; sparksDue >= 1; sparksDue -= 1) addSpark(at, 75, 0.9, random(0.7, 1.9));
    }
    const slower = Math.exp(-2.4 * seconds);
    for (const spark of sparks) {
      spark.vx *= slower;
      spark.vy = spark.vy * slower + 40 * seconds;
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
      spark.age += seconds;
    }
    sparks = sparks.filter(({ age, life }) => age < life);
  };

  const dot = (x: number, y: number, size: number) => {
    pen.beginPath();
    pen.arc(x, y, size, 0, Math.PI * 2);
    pen.fill();
  };

  const drawSky = (middle: Point, speed: number) => {
    const shown = limit(clock / 0.5) * (leaving === null ? 1 : 1 - limit((leaving - 0.25) / 0.5));
    if (shown === 0) return;
    pen.fillStyle = WHITE;
    pen.strokeStyle = '#cfe0ff';
    for (const { x, y, depth, phase } of sky) {
      pen.globalAlpha = shown * (0.35 + 0.65 * depth) * (0.65 + 0.35 * Math.sin(clock * (1 + depth * 2) + phase));
      const size = 0.5 + depth * 1.1;
      const tail = speed * depth * 0.045;
      if (Math.abs(tail) < 2) {
        dot(x, y, size);
        continue;
      }
      const away = Math.hypot(x - middle.x, y - middle.y) || 1;
      pen.lineWidth = size * 1.6;
      pen.beginPath();
      pen.moveTo(x, y);
      pen.lineTo(x - ((x - middle.x) / away) * tail, y - ((y - middle.y) / away) * tail);
      pen.stroke();
    }
  };

  /** The light behind the star. After landing it runs out into the star. */
  const drawTail = (distance: number) => {
    const length = TAIL_LENGTH * (1 - limit((clock - LAND_AT) / 0.25));
    if (length === 0) return;
    const points = Array.from({ length: TAIL_STEPS + 1 }, (_, step) => toScreen(pointAt(distance - (length * step) / TAIL_STEPS)));
    pen.strokeStyle = BLUE;
    for (const [thickness, strength] of [[17, 0.07], [9, 0.16], [3.2, 0.9]]) {
      for (let step = TAIL_STEPS; step > 0; step -= 1) {
        const share = 1 - step / (TAIL_STEPS + 1);
        pen.globalAlpha = strength * share;
        pen.lineWidth = thickness * unit * (0.3 + 0.7 * share);
        pen.beginPath();
        pen.moveTo(points[step].x, points[step].y);
        pen.lineTo(points[step - 1].x, points[step - 1].y);
        pen.stroke();
      }
    }
  };

  /** The flash when the star takes its place: a glint in the star and a wave of light running outwards. */
  const drawFlash = () => {
    const age = clock - LAND_AT;
    if (age <= 0 || age >= FLASH) return;
    const { x, y } = toScreen(LOGO_STAR_CENTER);

    const spread = 1 - (1 - age / FLASH) ** 3;
    const radius = unit * mix(10, 95, spread);
    const wave = pen.createRadialGradient(x, y, radius * 0.55, x, y, radius);
    wave.addColorStop(0, 'rgba(125, 176, 255, 0)');
    wave.addColorStop(0.75, 'rgba(125, 176, 255, 0.42)');
    wave.addColorStop(1, 'rgba(125, 176, 255, 0)');
    pen.globalAlpha = (1 - age / FLASH) ** 1.6;
    pen.fillStyle = wave;
    dot(x, y, radius);

    const glint = 1 - limit(age / 0.5);
    if (glint === 0) return;
    const reach = unit * mix(20, 44, glint);
    pen.globalAlpha = glint;
    pen.fillStyle = WHITE;
    for (const [long, thin] of [[reach, unit * 0.7], [unit * 0.7, reach]]) {
      pen.beginPath();
      pen.moveTo(x - long, y);
      pen.quadraticCurveTo(x, y, x, y - thin);
      pen.quadraticCurveTo(x, y, x + long, y);
      pen.quadraticCurveTo(x, y, x, y + thin);
      pen.quadraticCurveTo(x, y, x - long, y);
      pen.fill();
    }
  };

  const drawSparks = () => {
    pen.fillStyle = '#cfe0ff';
    for (const { x, y, age, life, size } of sparks) {
      pen.globalAlpha = 1 - age / life;
      dot(x, y, size * (1 - (0.6 * age) / life));
    }
  };

  const draw = (middle: Point, speed: number) => {
    // The whole canvas in real pixels, or screens set to 125% keep old light in the last row.
    pen.save();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.restore();
    pen.lineCap = 'round';
    drawSky(middle, speed);
    drawTail(written());
    drawFlash();
    drawSparks();
    pen.globalAlpha = 1;
  };

  const showGoals = () => {
    goals.forEach((goal) => goal.style.removeProperty('visibility'));
    goals = [];
  };

  const arrive = () => {
    hasArrived = true;
    showGoals();
    logo.style.visibility = 'hidden';
    words.forEach((word) => (word.style.visibility = 'hidden'));
    burst(flyingStar(), 14, 130);
  };

  const move = (seconds: number) => {
    clock += seconds;
    if (leaving !== null) leaving += seconds;
    if (!hasLanded && clock >= LAND_AT) {
      hasLanded = true;
      burst(toScreen(LOGO_STAR_CENTER), 44, 420);
    }
    if (clock >= TEXT_AT) root.dataset.written = 'true';
    if (!hasAskedForPage && isReady && clock >= OPEN_AT) {
      hasAskedForPage = true;
      onWritten();
    }
    if (leaving !== null && leaving >= FLIGHT && !hasArrived) arrive();
  };

  const tick = (time: number) => {
    const seconds = Math.min(LONGEST_FRAME, Math.max(0, time - lastTime) / 1000);
    lastTime = time;
    move(seconds);
    moveSparks(seconds);
    writeLetters(written());
    placeStar(written());
    const { middle, speed } = moveSky(seconds);
    draw(middle, speed);
    if (leaving !== null && leaving >= FLIGHT + AFTERGLOW) return onFinished();
    frame = requestAnimationFrame(tick);
  };

  return {
    /** Fits the drawing to the screen, also when a phone is turned. */
    resize() {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      if (leaving !== null) return;

      const box = logo.getBoundingClientRect();
      unit = box.height / LOGO_BOX.height;
      origin = { x: box.left + (box.width - LOGO_BOX.width * unit) / 2 - LOGO_BOX.x * unit, y: box.top - LOGO_BOX.y * unit };
      const count = Math.round(Math.min(190, 40 + (width * height) / 7000));
      sky = Array.from({ length: count }, () => ({ x: random(0, width), y: random(0, height), depth: random(0.1, 1) ** 1.7, phase: random(0, 6.3) }));
    },
    /** Draws the first frame at once, so the finished logo is never seen before the star has written it. */
    start() {
      lastTime = performance.now();
      tick(lastTime);
    },
    stop() {
      cancelAnimationFrame(frame);
      showGoals();
    },
    /** The fonts and the photo have arrived. Until then the finished logo keeps shining. */
    setReady() {
      isReady = true;
    },
    /** For visitors who don't want to wait: finishes the logo at once. */
    skip() {
      isReady = true;
      clock = Math.max(clock, OPEN_AT);
    },
    /** Flies the logo to the one in the menu and the name to the first screen. Those stay hidden until then. */
    leave() {
      if (leaving !== null) return;
      const menuLogo = document.querySelector<SVGSVGElement>('.nav-logo svg');
      const from = logo.getBoundingClientRect();
      const wordFlights = words.flatMap((word) => {
        const goal = document.querySelector<HTMLElement>(`[data-word="${word.textContent}"]`);
        return goal ? [{ word, goal, from: word.getBoundingClientRect(), to: goal.getBoundingClientRect() }] : [];
      });
      if (menuLogo) {
        const to = menuLogo.getBoundingClientRect();
        // The menu is still sliding in, so measure from its own top edge.
        const slide = menuLogo.closest('header')?.getBoundingClientRect().top ?? 0;
        flight = {
          x: to.left + to.width / 2 - (from.left + from.width / 2),
          y: to.top - slide + to.height / 2 - (from.top + from.height / 2),
          scale: to.height / from.height,
        };
        goals.push(menuLogo);
      }
      for (const { word, goal, from: start, to } of wordFlights) {
        goals.push(goal);
        // Up or down to its line first and then to the side, so no word crosses another one. The logo above gets a head start.
        const path = Array.from({ length: 31 }, (_, index) => {
          const down = smooth(limit((index / 30 - 0.14) / 0.58));
          const aside = smooth(limit((index / 30 - 0.36) / 0.64));
          const size = [mix(1, to.width / start.width, aside), mix(1, to.height / start.height, aside)];
          return { transform: `translate(${(to.left - start.left) * aside}px, ${(to.top - start.top) * down}px) scale(${size})` };
        });
        word.animate(path, { duration: FLIGHT * 1000, fill: 'forwards' });
      }
      goals.forEach((goal) => goal.style.setProperty('visibility', 'hidden'));
      const steps = Array.from({ length: 31 }, (_, index) => {
        const { x, y, scale } = flightAt(index / 30);
        return { transform: `translate(${x}px, ${y}px) scale(${scale})` };
      });
      logo.animate(steps, { duration: FLIGHT * 1000, fill: 'forwards' });
      root.dataset.leaving = 'true';
      leaving = 0;
    },
  };
};
