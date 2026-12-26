import { useEffect, useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { PLANET_MAP } from '../../sections/drawPlanet';
import { LOGO_J, LOGO_M, LOGO_STAR, LOGO_VIEW_BOX } from '../Logo/logoShapes';
import { createIntro } from './drawIntro';
import './LoadingScreen.css';

interface LoadingScreenProps {
  /** True once the page is behind the intro, which then moves out of the way. */
  isPageThere: boolean;
  /** The intro has played and can be uncovered. Should keep the same identity between renders. */
  onWritten: () => void;
  onFinished: () => void;
}

const NAME = 'Mohamad Jason Celoza';
const WORDS = NAME.split(' ');
const WELCOME = 'Welcome to my portfolio';
const HERO_PICTURES = ['/Profile/jason-hero.webp', PLANET_MAP];
/** Don't keep visitors on slow connections waiting longer than this for the font and the pictures. */
const LONGEST_WAIT = 3500;
const STILL_TIME = 2000;
const STILL_FADE = 300; // Keep in sync with the fade in LoadingScreen.css
const SKIP_EVENTS = ['pointerdown', 'keydown', 'wheel'];

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

const loadFirstView = () => {
  const pictures = HERO_PICTURES.map((src) => {
    const picture = new Image();
    picture.src = src;
    return picture.decode();
  });
  const parts = [...pictures, document.fonts.load("800 40px 'Plus Jakarta Sans'")];
  return Promise.race([Promise.allSettled(parts), wait(LONGEST_WAIT)]);
};

/** The name, letter by letter. `--order` starts each letter a little after the one before it. */
const Name = () => (
  <p className="intro-name" aria-label={NAME}>
    {WORDS.map((word) => (
      <span key={word} className="intro-word" aria-hidden="true">
        {[...word].map((letter, index) => (
          <i key={index} style={{ '--order': NAME.indexOf(word) + index } as CSSProperties}>{letter}</i>
        ))}
      </span>
    ))}
  </p>
);

export default function LoadingScreen({ isPageThere, onWritten, onFinished }: LoadingScreenProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const logo = useRef<SVGSVGElement>(null);
  const letterM = useRef<SVGPathElement>(null);
  const letterJ = useRef<SVGPathElement>(null);
  const star = useRef<SVGPathElement>(null);
  const intro = useRef<ReturnType<typeof createIntro>>(null);

  // A layout effect runs before the browser shows anything.
  useLayoutEffect(() => {
    let isGone = false;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const firstView = loadFirstView();
    if (isStill) {
      Promise.all([firstView, wait(STILL_TIME)]).then(() => !isGone && onWritten());
      return () => {
        isGone = true;
      };
    }

    const drawing = createIntro({
      root: root.current!,
      canvas: canvas.current!,
      logo: logo.current!,
      letters: [letterM.current!, letterJ.current!],
      star: star.current!,
      onWritten,
      onFinished,
    });
    intro.current = drawing;
    drawing.resize();
    drawing.start();
    firstView.then(drawing.setReady);
    window.addEventListener('resize', drawing.resize);
    SKIP_EVENTS.forEach((name) => window.addEventListener(name, drawing.skip, { passive: true }));
    return () => {
      drawing.stop();
      intro.current = null;
      window.removeEventListener('resize', drawing.resize);
      SKIP_EVENTS.forEach((name) => window.removeEventListener(name, drawing.skip));
    };
  }, [onWritten, onFinished]);

  useEffect(() => {
    if (!isPageThere) return;
    // The page's first frame is the slow one. The logo leaves after it, so it doesn't stutter.
    let timer = 0;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (intro.current) return intro.current.leave();
        root.current!.dataset.leaving = 'true';
        timer = window.setTimeout(onFinished, STILL_FADE);
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [isPageThere, onFinished]);

  return (
    <div ref={root} className="intro" role="status">
      <div className="intro-dark">
        <div className="intro-glow" />
      </div>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="intro-text">
        <Name />
        <p className="intro-welcome">{WELCOME}</p>
      </div>
      <svg ref={logo} className="intro-logo" viewBox={LOGO_VIEW_BOX} aria-hidden="true">
        <path ref={letterM} className="intro-letter" d={LOGO_M} />
        <path ref={letterJ} className="intro-letter" d={LOGO_J} />
        <path ref={star} className="intro-star" d={LOGO_STAR} />
      </svg>
    </div>
  );
}
