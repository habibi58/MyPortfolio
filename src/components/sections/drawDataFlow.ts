// Draws the moving data: loose dots settle into straight lanes, then stream to the agents.
// Everything across is a share of the width (0 to 1), so it fits any screen.

/** The two bars. They stand above the "Transform" and "Store" labels. */
const TRANSFORM = 0.254;
const STORE = 0.496;
const AGENT = 0.9;
const AGENT_COUNT = 3;

const LOOSE = '#f3eeff';
const ORDERED = '#7db0ff';
const USED = '#cf8dff';
const BAR = '#3b82f6';

const TRAIL = 26;
const TRAIL_STEPS = 4;
/** Seconds a bar or an agent keeps glowing after a dot reaches it. */
const FLASH = 0.45;
const LONGEST_FRAME = 0.05;

interface Source { x: number; y: number; lane: number; bend: number }
interface Dot { source: Source; agent: number; x: number; pace: number; size: number }
interface Flash { x: number; y: number; age: number }

const random = (from: number, to: number) => from + Math.random() * (to - from);
const smooth = (share: number) => share * share * (3 - 2 * share);
const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** A soft round light, drawn once and then stamped behind every dot. */
const createGlow = (color: string) => {
  const glow = document.createElement('canvas');
  glow.width = glow.height = 48;
  const pen = glow.getContext('2d')!;
  const fade = pen.createRadialGradient(24, 24, 0, 24, 24, 24);
  fade.addColorStop(0, `${color}b0`);
  fade.addColorStop(0.35, `${color}38`);
  fade.addColorStop(1, `${color}00`);
  pen.fillStyle = fade;
  pen.fillRect(0, 0, 48, 48);
  return glow;
};

export const createDataFlow = (canvas: HTMLCanvasElement) => {
  const pen = canvas.getContext('2d')!;
  const lines = document.createElement('canvas');
  const glows = [LOOSE, ORDERED, USED].map(createGlow);

  let width = 0;
  let height = 0;
  let lanes: number[] = [];
  let agents: number[] = [];
  let sources: Source[] = [];
  let dots: Dot[] = [];
  let flashes: Flash[] = [];
  let agentGlow: number[] = [];
  let frame = 0;
  let lastTime = 0;

  const stageOf = (x: number) => (x < TRANSFORM ? 0 : x < STORE ? 1 : 2);

  const heightAt = ({ source, agent }: Pick<Dot, 'source' | 'agent'>, x: number) => {
    const lane = lanes[source.lane];
    if (x < TRANSFORM) {
      const share = Math.max(0, (x - source.x) / (TRANSFORM - source.x));
      return mix(source.y, lane, smooth(share)) + Math.sin(share * Math.PI) * source.bend * (1 - share);
    }
    if (x <= STORE) return lane;
    return mix(lane, agents[agent], smooth(Math.min(1, (x - STORE) / (AGENT - STORE))));
  };

  const trace = (target: CanvasRenderingContext2D, dot: Pick<Dot, 'source' | 'agent'>, from: number, to: number, steps: number) => {
    for (let step = 0; step <= steps; step += 1) {
      const x = mix(from, to, step / steps);
      target[step ? 'lineTo' : 'moveTo'](x * width, heightAt(dot, x));
    }
  };

  /** The faint lines never change, so they are drawn once per size. */
  const drawLines = (scale: number) => {
    lines.width = canvas.width;
    lines.height = canvas.height;
    const target = lines.getContext('2d')!;
    target.scale(scale, scale);
    const color = target.createLinearGradient(0, 0, width, 0);
    color.addColorStop(0, 'rgba(243, 238, 255, 0.05)');
    color.addColorStop(TRANSFORM, 'rgba(125, 176, 255, 0.26)');
    color.addColorStop(STORE, 'rgba(125, 176, 255, 0.3)');
    color.addColorStop(AGENT, 'rgba(207, 141, 255, 0.34)');
    target.strokeStyle = color;
    target.lineWidth = 1;
    target.beginPath();
    for (const source of sources) trace(target, { source, agent: 0 }, source.x, TRANSFORM, 24);
    lanes.forEach((_, lane) => {
      const source = { x: 0, y: 0, lane, bend: 0 };
      trace(target, { source, agent: 0 }, TRANSFORM, STORE, 1);
      agents.forEach((_, agent) => trace(target, { source, agent }, STORE, AGENT, 32));
    });
    target.stroke();
    target.fillStyle = 'rgba(243, 238, 255, 0.5)';
    for (const { x, y } of sources) {
      target.beginPath();
      target.arc(x * width, y, 1.6, 0, Math.PI * 2);
      target.fill();
    }
  };

  const draw = () => {
    pen.clearRect(0, 0, width, height);
    pen.drawImage(lines, 0, 0, width, height);
    pen.globalCompositeOperation = 'lighter';

    [LOOSE, ORDERED, USED].forEach((color, stage) => {
      const group = dots.filter(({ x }) => stageOf(x) === stage);
      pen.strokeStyle = color;
      pen.globalAlpha = 0.38;
      pen.lineWidth = 1.7;
      pen.lineCap = 'round';
      pen.beginPath();
      for (const dot of group) trace(pen, dot, Math.max(dot.source.x, dot.x - TRAIL / width), dot.x, TRAIL_STEPS);
      pen.stroke();

      pen.globalAlpha = 1;
      pen.fillStyle = stage ? '#ffffff' : color;
      for (const dot of group) {
        const x = dot.x * width;
        const y = heightAt(dot, dot.x);
        const size = stage ? 1.9 : dot.size;
        pen.drawImage(glows[stage], x - size * 5, y - size * 5, size * 10, size * 10);
        pen.beginPath();
        pen.arc(x, y, size, 0, Math.PI * 2);
        pen.fill();
      }
    });

    const top = lanes[0] - 22;
    const barHeight = lanes[lanes.length - 1] - lanes[0] + 44;
    for (const x of [TRANSFORM, STORE]) {
      pen.fillStyle = BAR;
      pen.shadowColor = BAR;
      pen.shadowBlur = 22;
      pen.beginPath();
      pen.roundRect(x * width - 3.5, top, 7, barHeight, 3.5);
      pen.fill();
      pen.shadowBlur = 0;
    }
    for (const { x, y, age } of flashes) {
      pen.globalAlpha = 1 - age / FLASH;
      pen.drawImage(glows[1], x * width - 22, y - 30, 44, 60);
    }

    agents.forEach((y, index) => {
      const glow = agentGlow[index];
      const x = AGENT * width;
      const radius = Math.min(18, height * 0.075);
      // Never wider than the space beside the agent, or the edge would cut it off.
      const reach = Math.min(radius * 3.2, width - x);
      pen.globalAlpha = 0.35 + glow * 0.4;
      pen.drawImage(glows[2], x - reach, y - reach, reach * 2, reach * 2);
      pen.globalAlpha = 1;
      pen.strokeStyle = USED;
      pen.lineWidth = 2.5;
      pen.beginPath();
      pen.arc(x, y, radius + glow * 2.5, 0, Math.PI * 2);
      pen.stroke();
      pen.fillStyle = '#ffffff';
      pen.beginPath();
      pen.arc(x, y, radius * 0.3 + glow * 1.5, 0, Math.PI * 2);
      pen.fill();
    });
    pen.globalCompositeOperation = 'source-over';
  };

  const move = (seconds: number) => {
    const speed = (Math.min(120, 60 + width * 0.07) / width) * seconds;
    for (const dot of dots) {
      const before = dot.x;
      dot.x += speed * dot.pace;
      for (const bar of [TRANSFORM, STORE]) {
        if (before < bar && dot.x >= bar) flashes.push({ x: bar, y: lanes[dot.source.lane], age: 0 });
      }
      if (dot.x < AGENT) continue;
      agentGlow[dot.agent] = Math.min(1, agentGlow[dot.agent] + 0.4);
      dot.source = sources[Math.floor(Math.random() * sources.length)];
      dot.agent = Math.floor(Math.random() * agents.length);
      dot.x = dot.source.x;
    }
    for (const flash of flashes) flash.age += seconds;
    flashes = flashes.filter(({ age }) => age < FLASH);
    agentGlow = agentGlow.map((glow) => glow * Math.exp(-seconds / FLASH));
  };

  const tick = (time: number) => {
    move(Math.min(LONGEST_FRAME, (time - lastTime) / 1000));
    lastTime = time;
    draw();
    frame = requestAnimationFrame(tick);
  };

  return {
    /** Lays everything out for the canvas's current size. */
    resize() {
      const scale = Math.min(2, window.devicePixelRatio || 1);
      if (canvas.clientWidth === width && canvas.clientHeight === height) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      pen.setTransform(scale, 0, 0, scale, 0, 0);

      const laneCount = width < 500 ? 6 : 8;
      lanes = Array.from({ length: laneCount }, (_, index) => height * mix(0.14, 0.86, index / (laneCount - 1)));
      agents = Array.from({ length: AGENT_COUNT }, (_, index) => height * mix(0.2, 0.8, index / (AGENT_COUNT - 1)));
      agentGlow = agents.map(() => 0);
      const sourceCount = width < 500 ? 26 : 44;
      // One in every strip from top to bottom, so they look scattered but never clump.
      sources = Array.from({ length: sourceCount }, (_, index) => ({
        x: random(0.004, 0.115),
        y: height * mix(0.03, 0.97, (index + Math.random()) / sourceCount),
        lane: Math.floor(Math.random() * laneCount),
        bend: random(-0.16, 0.16) * height,
      }));
      dots = Array.from({ length: Math.round(Math.max(110, Math.min(280, width * 0.28))) }, () => {
        const source = sources[Math.floor(Math.random() * sourceCount)];
        return { source, agent: Math.floor(Math.random() * AGENT_COUNT), x: random(source.x, AGENT), pace: random(0.8, 1.25), size: random(1.2, 3) };
      });
      flashes = [];
      drawLines(scale);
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
  };
};
