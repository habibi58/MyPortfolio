// The moving sky behind the chat. It reacts to the conversation: a question flies up to the star,
// the sky is drawn towards it while it thinks, and bursts outwards when the answer arrives.

const WHITE = '#ffffff';
const BLUE = '#8fbbff';
/** Seconds a question needs to reach the star. */
const FLIGHT = 0.7;
const TRAIL = 16;
const LONGEST_FRAME = 0.05;
/** Points of light circling the star: distance, tilt, speed and size. */
const ORBITS = [
  { radius: 68, tilt: -0.5, speed: 1.1, size: 1.8 },
  { radius: 94, tilt: 0.4, speed: -0.75, size: 2.3 },
  { radius: 122, tilt: 1.15, speed: 0.5, size: 1.5 },
];
const ORBIT_FLATNESS = 0.36;

interface SkyStar { x: number; y: number; depth: number; phase: number; age: number }
interface Spark { x: number; y: number; vx: number; vy: number; age: number; life: number }

const random = (from: number, to: number) => from + Math.random() * (to - from);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;
const limit = (share: number) => Math.max(0, Math.min(1, share));

export const createChatSky = (canvas: HTMLCanvasElement, star: HTMLElement) => {
  const pen = canvas.getContext('2d')!;
  let width = 0;
  let height = 0;
  let frame = 0;
  let lastTime = 0;
  let clock = 0;
  let isMoving = false;
  /** On low screens the star is small from the start. The same height as in ChatWidget.css. */
  let isLow = false;
  let stars: SkyStar[] = [];
  let sparks: Spark[] = [];
  /** How far the question has flown, from 0 to 1. */
  let flight: number | null = null;
  let shooting = { x: 0, y: 0, age: 1, wait: 1.6 };
  let mood = { isChatting: false, isThinking: false };
  /** 1 on the welcome screen, 0 in a conversation, where the sky is dimmer behind the text. */
  let calm = 1;
  /** 1 while the assistant thinks. */
  let pull = 0;
  let orbitClock = 0;
  const look = { x: 0, y: 0, toX: 0, toY: 0 };

  const center = () => ({ x: star.offsetLeft, y: star.offsetTop });

  const burst = (count = 34, power = 330) => {
    if (!isMoving) return;
    const { x, y } = center();
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2 + random(-0.1, 0.1);
      const speed = power * random(0.35, 1);
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: random(0.6, 1.3) });
    }
  };

  const moveStars = (seconds: number) => {
    const middle = center();
    for (const item of stars) {
      item.age += seconds;
      const away = Math.hypot(middle.x - item.x, middle.y - item.y) || 1;
      const speed = pull * 300 * item.depth;
      item.x += (-7 * item.depth + ((middle.x - item.x) / away) * speed) * seconds;
      item.y += (3 * item.depth + ((middle.y - item.y) / away) * speed) * seconds;
      if (pull > 0.1 && away < 18) {
        const side = Math.random();
        item.x = side < 0.6 ? random(0, width) : side < 0.8 ? 0 : width;
        item.y = side < 0.6 ? height : random(height * 0.3, height);
        item.age = 0;
      } else if (item.x < -4 || item.y > height + 4) {
        item.x = Math.random() < 0.6 ? width + 3 : random(0, width);
        item.y = item.x > width ? random(0, height) : 0;
        item.age = 0;
      }
    }
  };

  const move = (seconds: number) => {
    const near = (rate: number) => 1 - Math.exp(-rate * seconds);
    clock += seconds;
    calm = mix(calm, mood.isChatting ? 0 : 1, near(4));
    pull = mix(pull, mood.isThinking ? 1 : 0, near(mood.isThinking ? 2.2 : 5));
    orbitClock += seconds * (1 + pull * 4);
    look.x = mix(look.x, look.toX, near(4));
    look.y = mix(look.y, look.toY, near(4));
    star.style.transform = `translate(${look.x * 9 * calm}px, ${look.y * 9 * calm}px)`;
    moveStars(seconds);

    if (flight !== null) {
      flight += seconds / FLIGHT;
      if (flight >= 1) {
        flight = null;
        burst(14, 130);
      }
    }
    for (const spark of sparks) {
      const slower = Math.exp(-2.6 * seconds);
      spark.vx *= slower;
      spark.vy *= slower;
      spark.x += spark.vx * seconds;
      spark.y += spark.vy * seconds;
      spark.age += seconds;
    }
    sparks = sparks.filter(({ age, life }) => age < life);

    shooting.age += seconds / 0.9;
    shooting.wait -= seconds;
    if (shooting.wait < 0 && calm > 0.9) shooting = { x: random(-0.05, 0.4) * width, y: random(0.03, 0.2) * height, age: 0, wait: random(3, 6) };
  };

  const dot = (x: number, y: number, size: number) => {
    pen.beginPath();
    pen.arc(x, y, size, 0, Math.PI * 2);
    pen.fill();
  };

  /** A bright head with a tail that gets thinner and fainter. `pointAt(0)` is the head. */
  const comet = (size: number, alpha: number, pointAt: (step: number) => [number, number]) => {
    pen.lineCap = 'round';
    for (let step = TRAIL; step > 0; step -= 1) {
      const strength = 1 - step / (TRAIL + 1);
      pen.globalAlpha = alpha * strength ** 2 * 0.8;
      pen.lineWidth = size * 2 * strength;
      pen.beginPath();
      pen.moveTo(...pointAt(step));
      pen.lineTo(...pointAt(step - 1));
      pen.stroke();
    }
    pen.globalAlpha = alpha;
    dot(...pointAt(0), size);
  };

  const drawStars = () => {
    const middle = center();
    for (const { x, y, depth, phase, age } of stars) {
      // Dimmer where there is text, so no star is mistaken for a full stop.
      const open = isLow ? 0.3 : mix(1, 0.3, limit((y / height - 0.26) / 0.14));
      const twinkle = 0.55 + 0.45 * Math.sin(clock * (0.8 + depth * 1.6) + phase);
      pen.globalAlpha = limit(age / 0.7) * twinkle * Math.min(1, mix(0.24, open, calm) + pull * 0.3);
      const atX = x + look.x * depth * 16;
      const atY = y + look.y * depth * 16;
      if (pull < 0.06) {
        dot(atX, atY, 0.5 + depth * 0.9);
        continue;
      }
      const away = Math.hypot(middle.x - x, middle.y - y) || 1;
      const tail = Math.min(away, pull * depth * 24);
      pen.lineWidth = 0.7 + depth;
      pen.beginPath();
      pen.moveTo(atX, atY);
      pen.lineTo(atX - ((middle.x - x) / away) * tail, atY - ((middle.y - y) / away) * tail);
      pen.stroke();
    }
  };

  const drawOrbits = () => {
    const { x, y } = center();
    const room = isLow ? 0 : calm;
    const scale = mix(0.2, 1, room);
    const shown = Math.max(calm, pull);
    for (const { radius, tilt, speed, size } of ORBITS) {
      pen.save();
      pen.strokeStyle = BLUE;
      pen.translate(x + look.x * 9 * calm, y + look.y * 9 * calm);
      pen.rotate(tilt);
      pen.globalAlpha = 0.17 * room;
      pen.lineWidth = 1;
      pen.beginPath();
      pen.ellipse(0, 0, radius * scale, radius * scale * ORBIT_FLATNESS, 0, 0, Math.PI * 2);
      pen.stroke();
      pen.strokeStyle = WHITE;
      comet(size * mix(0.65, 1, room), shown, (step) => {
        const angle = orbitClock * speed + tilt * 5 - Math.sign(speed) * step * 0.05;
        return [Math.cos(angle) * radius * scale, Math.sin(angle) * radius * scale * ORBIT_FLATNESS];
      });
      pen.restore();
    }
  };

  /** The question: from the send button, in a curve, to the star. */
  const drawFlight = (progress: number) => {
    const to = center();
    const from = { x: width - 43, y: height - 76 };
    pen.strokeStyle = WHITE;
    comet(3.6, 1, (step) => {
      const share = limit(progress - step * 0.018) ** 1.6;
      return [
        mix(mix(from.x, width * 0.96, share), mix(width * 0.96, to.x, share), share),
        mix(mix(from.y, height * 0.22, share), mix(height * 0.22, to.y, share), share),
      ];
    });
  };

  const draw = () => {
    // The whole canvas in real pixels, or screens set to 125% keep old light in the last row.
    pen.save();
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.restore();
    pen.fillStyle = WHITE;
    pen.strokeStyle = BLUE;
    drawStars();
    drawOrbits();

    if (shooting.age < 1) {
      const x = shooting.x + shooting.age * width * 0.85;
      const y = shooting.y + shooting.age * width * 0.3;
      const tail = pen.createLinearGradient(x - 90, y - 32, x, y);
      tail.addColorStop(0, 'rgba(143, 187, 255, 0)');
      tail.addColorStop(1, WHITE);
      pen.globalAlpha = Math.sin(shooting.age * Math.PI) * calm;
      pen.strokeStyle = tail;
      pen.lineWidth = 1.6;
      pen.beginPath();
      pen.moveTo(x - 90, y - 32);
      pen.lineTo(x, y);
      pen.stroke();
    }

    pen.shadowColor = '#4f8dff';
    pen.shadowBlur = 12;
    if (flight !== null) drawFlight(flight);
    pen.shadowBlur = 0;

    pen.fillStyle = '#cfe0ff';
    for (const { x, y, age, life } of sparks) {
      pen.globalAlpha = 1 - age / life;
      dot(x, y, 2 * (1 - age / life) + 0.4);
    }
    pen.globalAlpha = 1;
  };

  const tick = (time: number) => {
    move(Math.min(LONGEST_FRAME, (time - lastTime) / 1000));
    lastTime = time;
    draw();
    frame = requestAnimationFrame(tick);
  };

  return {
    burst,
    /** Fits the drawing to the canvas's current size. */
    resize() {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      isLow = window.matchMedia('(max-height: 620px)').matches;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      pen.setTransform(scale, 0, 0, scale, 0, 0);
      const count = Math.round(Math.min(110, (width * height) / 3600));
      stars = Array.from({ length: count }, () => ({ x: random(0, width), y: random(0, height), depth: random(0.15, 1) ** 1.6, phase: random(0, 6.3), age: 1 }));
      draw();
    },
    setMood(next: typeof mood) {
      if (next.isThinking && !mood.isThinking && isMoving) flight = 0;
      mood = next;
      if (isMoving) return;
      // With motion turned off, show the end result at once.
      calm = mood.isChatting ? 0 : 1;
      draw();
    },
    /** Where the pointer is, from -1 to 1. Near stars follow it more than far ones. */
    lookAt(x: number, y: number) {
      look.toX = x;
      look.toY = y;
    },
    start() {
      isMoving = true;
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop() {
      isMoving = false;
      cancelAnimationFrame(frame);
    },
  };
};
