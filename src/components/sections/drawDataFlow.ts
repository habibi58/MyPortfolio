// Draws the moving data like a medallion pipeline: a crowd of raw bronze dots, fewer clean silver ones, then very few gold.
// Everything across is a share of the width (0 to 1), so it fits any screen.

/** The two bars. They stand above the "Transform" and "Store" labels. */
const TRANSFORM = 0.254;
const STORE = 0.496;
const AGENT = 0.9;
const AGENT_COUNT = 3;

/** Before the first bar, between the bars, and after the second one. */
const COLORS = ['#a06c38', '#b9cbe6', '#ffb52e'];
const GOLD = COLORS[2];
/** Of this many dots that reach a bar, one goes on. The rest start over as raw data. */
const KEEP_ONE_IN = [5, 6];

const TRAIL = 26;
const TRAIL_STEPS = 4;
/** Seconds a bar or an agent keeps glowing after a dot reaches it. */
const FLASH = 0.45;
const LONGEST_FRAME = 0.05;
/** The space the loose dots keep from the top and bottom, in pixels. */
const EDGE = 9;

interface Source { x: number; y: number; lane: number; bend: number }
interface Dot { source: Source; agent: number; x: number; pace: number; size: number }
interface Flash { x: number; y: number; bar: number; age: number }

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

/** A small ball of polished bronze: light from the top left, dark at the far edge. */
const createBead = () => {
  const bead = document.createElement('canvas');
  bead.width = bead.height = 32;
  const pen = bead.getContext('2d')!;
  const metal = pen.createRadialGradient(11, 10, 0, 16, 16, 16);
  metal.addColorStop(0, '#ffe9c9');
  metal.addColorStop(0.3, '#cf9a5c');
  metal.addColorStop(0.65, '#97642f');
  metal.addColorStop(1, '#553414');
  pen.fillStyle = metal;
  pen.arc(16, 16, 16, 0, Math.PI * 2);
  pen.fill();
  return bead;
};

export const createDataFlow = (canvas: HTMLCanvasElement) => {
  const pen = canvas.getContext('2d')!;
  const lines = document.createElement('canvas');
  const glows = COLORS.map(createGlow);
  const bead = createBead();

  let width = 0;
  let scale = 1;
  let height = 0;
  let lanes: number[] = [];
  let agents: number[] = [];
  let sources: Source[] = [];
  let dots: Dot[] = [];
  let flashes: Flash[] = [];
  let agentGlow: number[] = [];
  /** How many dots have reached each bar. */
  let reached = [0, 0];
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
  const drawLines = () => {
    lines.width = canvas.width;
    lines.height = canvas.height;
    const target = lines.getContext('2d')!;
    target.scale(scale, scale);
    const color = target.createLinearGradient(0, 0, width, 0);
    color.addColorStop(0, `${COLORS[0]}14`);
    color.addColorStop(TRANSFORM, `${COLORS[0]}52`);
    color.addColorStop(TRANSFORM, `${COLORS[1]}48`);
    color.addColorStop(STORE, `${COLORS[1]}48`);
    color.addColorStop(STORE, `${GOLD}30`);
    color.addColorStop(AGENT, `${GOLD}48`);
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
    target.fillStyle = `${COLORS[0]}99`;
    for (const { x, y } of sources) {
      target.beginPath();
      target.arc(x * width, y, 1.6, 0, Math.PI * 2);
      target.fill();
    }
  };

  const draw = () => {
    // In real pixels. Screens set to 125% have a last row that is only partly covered otherwise, and light piles up in it.
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(lines, 0, 0);
    pen.setTransform(scale, 0, 0, scale, 0, 0);

    COLORS.forEach((color, stage) => {
      const group = dots.filter(({ x }) => stageOf(x) === stage);
      // Silver and gold shine by adding light. Bronze is painted, because added light turns brown into orange.
      pen.globalCompositeOperation = stage ? 'lighter' : 'source-over';
      pen.strokeStyle = color;
      pen.globalAlpha = [0.55, 0.45, 0.7][stage];
      pen.lineWidth = [1.7, 1.9, 2.8][stage];
      pen.lineCap = 'round';
      pen.beginPath();
      for (const dot of group) trace(pen, dot, Math.max(dot.source.x, dot.x - TRAIL / width), dot.x, TRAIL_STEPS);
      pen.stroke();

      pen.globalAlpha = 1;
      pen.fillStyle = stage === 1 ? '#ffffff' : '#fff0c4';
      for (const dot of group) {
        const x = dot.x * width;
        const y = heightAt(dot, dot.x);
        if (!stage) {
          pen.drawImage(bead, x - dot.size, y - dot.size, dot.size * 2, dot.size * 2);
          continue;
        }
        const size = stage === 1 ? 2.2 : 3.3;
        pen.drawImage(glows[stage], x - size * 5, y - size * 5, size * 10, size * 10);
        pen.beginPath();
        pen.arc(x, y, size, 0, Math.PI * 2);
        pen.fill();
      }
    });

    const top = lanes[0] - 22;
    const barHeight = lanes[lanes.length - 1] - lanes[0] + 44;
    // Painted over the dots instead of added to them, so silver and gold keep their own color.
    pen.globalCompositeOperation = 'source-over';
    [TRANSFORM, STORE].forEach((x, bar) => {
      pen.fillStyle = COLORS[bar + 1];
      pen.shadowColor = COLORS[bar + 1];
      pen.shadowBlur = 22;
      pen.beginPath();
      pen.roundRect(x * width - 3.5, top, 7, barHeight, 3.5);
      pen.fill();
      pen.shadowBlur = 0;
    });
    for (const { x, y, bar, age } of flashes) {
      pen.globalAlpha = (1 - age / FLASH) * 0.75;
      pen.drawImage(glows[bar + 1], x * width - 22, y - 26, 44, 52);
    }

    agents.forEach((y, index) => {
      const glow = agentGlow[index];
      const x = AGENT * width;
      const radius = Math.min(18, height * 0.075);
      // Never wider than the space around the agent, or the edge would cut it off.
      const reach = Math.min(radius * 3.2, width - x, y, height - y);
      pen.globalAlpha = 0.35 + glow * 0.4;
      pen.drawImage(glows[2], x - reach, y - reach, reach * 2, reach * 2);
      pen.globalAlpha = 1;
      pen.strokeStyle = GOLD;
      pen.lineWidth = 2.5;
      pen.beginPath();
      pen.arc(x, y, radius + glow * 2.5, 0, Math.PI * 2);
      pen.stroke();
      pen.fillStyle = '#ffffff';
      pen.beginPath();
      pen.arc(x, y, radius * 0.3 + glow * 1.5, 0, Math.PI * 2);
      pen.fill();
    });
  };

  const startOver = (dot: Dot) => {
    dot.source = sources[Math.floor(Math.random() * sources.length)];
    dot.agent = Math.floor(Math.random() * agents.length);
    dot.x = dot.source.x;
  };

  const move = (seconds: number) => {
    const speed = (Math.min(120, 60 + width * 0.07) / width) * seconds;
    for (const dot of dots) {
      const before = dot.x;
      dot.x += speed * dot.pace;
      const bar = [TRANSFORM, STORE].findIndex((x) => before < x && dot.x >= x);
      if (bar >= 0) {
        flashes.push({ x: [TRANSFORM, STORE][bar], y: lanes[dot.source.lane], bar, age: 0 });
        reached[bar] += 1;
        if (reached[bar] % KEEP_ONE_IN[bar]) startOver(dot);
      } else if (dot.x >= AGENT) {
        agentGlow[dot.agent] = 1;
        startOver(dot);
      }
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
      if (canvas.clientWidth === width && canvas.clientHeight === height) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      scale = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);

      const laneCount = width < 500 ? 6 : 8;
      lanes = Array.from({ length: laneCount }, (_, index) => height * mix(0.14, 0.86, index / (laneCount - 1)));
      agents = Array.from({ length: AGENT_COUNT }, (_, index) => height * mix(0.2, 0.8, index / (AGENT_COUNT - 1)));
      agentGlow = agents.map(() => 0);
      const sourceCount = width < 500 ? 26 : 44;
      // One in every strip from top to bottom, so they look scattered but never clump.
      sources = Array.from({ length: sourceCount }, (_, index) => {
        const y = height * mix(0.05, 0.95, (index + Math.random()) / sourceCount);
        const most = height * 0.16;
        // Bends less near the top and bottom, so no dot leaves the drawing.
        const bend = random(-Math.min(most, y - EDGE), Math.min(most, height - EDGE - y));
        return { x: random(0.004, 0.115), y, lane: Math.floor(Math.random() * laneCount), bend };
      });

      // Starts as full as it stays once the dots have been flowing for a while.
      const total = Math.round(Math.max(84, Math.min(170, width * 0.2)));
      const zones = [[0.06, TRANSFORM], [TRANSFORM, STORE], [STORE, AGENT]];
      const shares = [1, 1 / KEEP_ONE_IN[0], 1 / (KEEP_ONE_IN[0] * KEEP_ONE_IN[1])].map((kept, zone) => kept * (zones[zone][1] - zones[zone][0]));
      const sum = shares[0] + shares[1] + shares[2];
      dots = Array.from({ length: total }, (_, index) => {
        const place = (index / total) * sum;
        const zone = place < shares[0] ? 0 : place < shares[0] + shares[1] ? 1 : 2;
        const source = sources[Math.floor(Math.random() * sourceCount)];
        const x = random(Math.max(source.x, zones[zone][0]), zones[zone][1]);
        return { source, agent: Math.floor(Math.random() * AGENT_COUNT), x, pace: random(0.8, 1.25), size: random(1.9, 4) };
      });
      reached = [0, 0];
      flashes = [];
      drawLines();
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
