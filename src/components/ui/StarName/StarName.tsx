import { useEffect, useRef } from 'react';
import './StarName.css';

interface Star {
  homeX: number;
  homeY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  isBlue: boolean;
  /** Only some stars twinkle; the rest are drawn together, which is much faster. */
  twinkle: number | null;
  /** Frames to wait before flying home, so the name fills in from left to right. */
  wait: number;
}

const FAMILY = "'Plus Jakarta Sans', 'Inter', sans-serif";
const COLORS = { white: '#ffffff', blue: '#7db0ff' };
/** Room around the name for stars that fly past its edges. Matches StarName.css. */
const BLEED = 80;
const NARROW = 560;
const FAR_AWAY = -9999;

/** Turns the text into star positions by drawing it off screen and reading the pixels. */
const createStars = (text: string, width: number, height: number) => {
  const sheet = document.createElement('canvas');
  sheet.width = Math.ceil(width);
  sheet.height = Math.ceil(height);
  const pen = sheet.getContext('2d', { willReadFrequently: true });
  if (!pen) return { stars: [], fontSize: 0 };

  const lines = width < NARROW ? text.split(' ') : [text];
  pen.font = `800 100px ${FAMILY}`;
  const widest = Math.max(...lines.map((line) => pen.measureText(line).width));
  const fontSize = Math.min((100 * width) / widest, height / (0.78 + (lines.length - 1) * 0.94));
  pen.font = `800 ${fontSize}px ${FAMILY}`;
  lines.forEach((line, index) => pen.fillText(line, 0, fontSize * (0.76 + index * 0.94)));

  const { data } = pen.getImageData(0, 0, sheet.width, sheet.height);
  const gap = fontSize / 31;
  const stars: Star[] = [];
  for (let y = gap / 2; y < sheet.height; y += gap) {
    for (let x = gap / 2; x < sheet.width; x += gap) {
      if (data[(Math.floor(y) * sheet.width + Math.floor(x)) * 4 + 3] < 128) continue;
      stars.push({
        homeX: x + (Math.random() - 0.5) * gap * 0.5,
        homeY: y + (Math.random() - 0.5) * gap * 0.5,
        x: Math.random() * (width + BLEED * 2) - BLEED,
        y: Math.random() * (height + BLEED * 2) - BLEED,
        vx: 0,
        vy: 0,
        size: gap * (0.2 + Math.random() ** 2 * 0.28),
        isBlue: Math.random() < 0.22,
        twinkle: Math.random() < 0.15 ? Math.random() * Math.PI * 2 : null,
        wait: (x / width) * 45 + Math.random() * 25,
      });
    }
  }
  return { stars, fontSize };
};

/** A name made of stars: they gather when it scrolls into view and move away from the cursor. */
export const StarName = ({ text }: { text: string }) => {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const pen = canvas?.getContext('2d');
    if (!box || !canvas || !pen) return;

    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointer = { x: FAR_AWAY, y: FAR_AWAY };
    let stars: Star[] = [];
    let fontSize = 0;
    let builtWidth = 0;
    let hasGathered = isStill;
    let frame = 0;
    let lastTime = 0;

    const draw = (time: number) => {
      pen.clearRect(-BLEED, -BLEED, box.clientWidth + BLEED * 2, box.clientHeight + BLEED * 2);
      for (const color of [COLORS.white, COLORS.blue]) {
        pen.fillStyle = color;
        pen.globalAlpha = 0.92;
        pen.beginPath();
        for (const star of stars) {
          if (star.twinkle !== null || star.isBlue !== (color === COLORS.blue)) continue;
          pen.moveTo(star.x + star.size, star.y);
          pen.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        }
        pen.fill();
      }
      pen.fillStyle = COLORS.white;
      for (const star of stars) {
        if (star.twinkle === null) continue;
        const glow = 0.5 + 0.5 * Math.sin(time / 600 + star.twinkle);
        pen.globalAlpha = 0.25 + 0.75 * glow;
        pen.beginPath();
        pen.arc(star.x, star.y, star.size * (1 + glow * 0.5), 0, Math.PI * 2);
        pen.fill();
      }
    };

    const move = (step: number) => {
      const reach = Math.max(48, fontSize * 0.42);
      const drag = 0.85 ** step;
      for (const star of stars) {
        if (hasGathered && star.wait > 0) star.wait -= step;
        if (hasGathered && star.wait <= 0) {
          star.vx += (star.homeX - star.x) * 0.012 * step;
          star.vy += (star.homeY - star.y) * 0.012 * step;
        }
        const dx = star.x - pointer.x;
        const dy = star.y - pointer.y;
        const distance = Math.hypot(dx, dy);
        if (distance < reach && distance > 0) {
          const push = ((1 - distance / reach) ** 2 * 3.2 * step) / distance;
          star.vx += dx * push;
          star.vy += dy * push;
        }
        star.vx *= drag;
        star.vy *= drag;
        star.x += star.vx * step;
        star.y += star.vy * step;
      }
    };

    const tick = (time: number) => {
      const step = Math.min((time - lastTime) / (1000 / 60), 2);
      lastTime = time;
      move(step);
      draw(time);
      frame = requestAnimationFrame(tick);
    };

    const build = () => {
      const { clientWidth: width, clientHeight: height } = box;
      if (!width || width === builtWidth) return;
      builtWidth = width;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = (width + BLEED * 2) * ratio;
      canvas.height = (height + BLEED * 2) * ratio;
      pen.setTransform(ratio, 0, 0, ratio, BLEED * ratio, BLEED * ratio);
      ({ stars, fontSize } = createStars(text, width, height));
      if (hasGathered) stars.forEach((star) => Object.assign(star, { x: star.homeX, y: star.homeY, wait: 0 }));
      draw(0);
    };

    const handleMove = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    const clearPointer = () => {
      pointer.x = FAR_AWAY;
      pointer.y = FAR_AWAY;
    };
    const handlePointerEnd = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') clearPointer();
    };
    /** A click or tap throws the stars outward; they fly back on their own. */
    const handleBurst = (event: PointerEvent) => {
      handleMove(event);
      for (const star of stars) {
        const dx = star.x - pointer.x;
        const dy = star.y - pointer.y;
        const force = (14 + Math.random() * 22) / (1 + Math.hypot(dx, dy) / (fontSize * 1.5));
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5);
        star.vx += Math.cos(angle) * force;
        star.vy += Math.sin(angle) * force;
      }
      if (event.pointerType !== 'mouse') clearPointer();
    };

    const sizes = new ResizeObserver(build);
    const view = new IntersectionObserver(
      (changes) => {
        // Several changes can arrive at once. Only the newest one is still true.
        const entry = changes[changes.length - 1];
        cancelAnimationFrame(frame);
        if (!entry.isIntersecting) return;
        if (entry.intersectionRatio >= 0.5) hasGathered = true;
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      },
      { threshold: [0, 0.5] },
    );

    let isActive = true;
    document.fonts.load(`800 100px ${FAMILY}`).catch(() => undefined).then(() => {
      if (!isActive) return;
      sizes.observe(box);
      if (isStill) return;
      view.observe(box);
      box.addEventListener('pointerdown', handleBurst);
      window.addEventListener('pointermove', handleMove, { passive: true });
      window.addEventListener('pointerup', handlePointerEnd);
      window.addEventListener('pointercancel', clearPointer);
      document.documentElement.addEventListener('pointerleave', clearPointer);
    });

    return () => {
      isActive = false;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      view.disconnect();
      box.removeEventListener('pointerdown', handleBurst);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', clearPointer);
      document.documentElement.removeEventListener('pointerleave', clearPointer);
    };
  }, [text]);

  return (
    <div ref={boxRef} className="star-name" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
};
