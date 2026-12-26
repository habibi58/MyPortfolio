// The menu at the top. The sections are stars on a line, and a bright star travels along it with the page.
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { navItems } from '../../data';
import { getLenisInstance } from '../../hooks/useLenis';
import { LOGO_J, LOGO_M, LOGO_STAR, LOGO_VIEW_BOX } from '../ui/Logo/logoShapes';
import { findSection } from '../../utils/findSection';
import './Navbar.css';

const WIDE_SCREEN = '(min-width: 1024px)';
/** The star leaves for the next section once that one comes into view: this share of the screen before it arrives. */
const GLIDE = 0.6;
const FOLLOW_RATE = 9;
/** The speed, in pixels per second, at which the star's tail is longest. */
const FULL_TAIL_SPEED = 700;
const LONGEST_FRAME = 0.05;
/** Where each star sits in the phone menu, in pixels from the left. */
const SHEET_STARS = [16, 42, 22, 50, 32, 12, 40, 24];
const SHEET_ROW = 100;

const limit = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Where the visitor is among the sections: 2.5 means halfway between the third star and the fourth. */
function readPosition() {
  const line = window.innerHeight / 3;
  const tops = navItems.map(({ id }) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity);
  const current = Math.max(0, tops.findLastIndex((top) => top <= line));
  const next = tops[current + 1] ?? Infinity;
  if (next === Infinity) return current;
  const glide = Math.min(window.innerHeight, next - tops[current]) * GLIDE;
  const share = limit(1 - (next - line) / glide, 0, 1);
  return current + share * share * (3 - 2 * share);
}

const STAR = 'M12 0l.85 11.15L24 12l-11.15.85L12 24l-.85-11.15L0 12l11.15-.85z';

const Logo = () => (
  <svg viewBox={LOGO_VIEW_BOX} aria-hidden="true">
    <path className="nav-logo-letters" d={LOGO_M + LOGO_J} />
    <path className="nav-logo-star" d={LOGO_STAR} />
  </svg>
);

export const Navbar = () => {
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  /** The middle of every star, in pixels from the left of the bar. */
  const [centers, setCenters] = useState<number[]>([]);
  const header = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const links = useRef<HTMLUListElement>(null);
  const path = useRef<HTMLDivElement>(null);
  /** The page can't scroll behind the open menu, so the chosen section waits here until it has closed. */
  const waitingSection = useRef<string | null>(null);
  const isStill = useReducedMotion();

  useEffect(() => {
    if (!bar.current || !links.current) return;
    const box = bar.current;
    const list = links.current;
    const observer = new ResizeObserver(() => {
      const { left, width } = box.getBoundingClientRect();
      const isWide = list.offsetWidth > 0;
      const edge = parseFloat(getComputedStyle(box).paddingLeft);
      setCenters(
        [...list.children].map((item, index) => {
          if (!isWide) return edge + ((width - edge * 2) * index) / (navItems.length - 1);
          const { left: itemLeft, width: itemWidth } = item.getBoundingClientRect();
          return itemLeft - left + itemWidth / 2;
        }),
      );
    });
    observer.observe(box);
    // The labels change width once the web font has loaded.
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const line = path.current;
    if (!line || centers.length === 0) return;

    const toPixels = (position: number) => {
      const index = Math.floor(position);
      return centers[index] + ((centers[index + 1] ?? centers[index]) - centers[index]) * (position - index);
    };
    const place = (x: number, tail: number) => {
      line.style.setProperty('--x', `${x.toFixed(1)}px`);
      line.style.setProperty('--tail', tail.toFixed(3));
    };

    let shown = toPixels(readPosition());
    let target = shown;
    let frame = 0;
    let lastTime = 0;

    const follow = (time: number) => {
      const seconds = limit((time - lastTime) / 1000, 0.001, LONGEST_FRAME);
      lastTime = time;
      const step = (target - shown) * (1 - Math.exp(-FOLLOW_RATE * seconds));
      shown += step;
      const hasArrived = Math.abs(target - shown) < 0.3;
      place(hasArrived ? target : shown, hasArrived ? 0 : limit(step / seconds / FULL_TAIL_SPEED, -1, 1));
      frame = hasArrived ? 0 : requestAnimationFrame(follow);
    };

    const update = () => {
      const position = readPosition();
      setActive(Math.round(position));
      if (header.current) header.current.dataset.scrolled = String(window.scrollY > 10);
      target = toPixels(position);
      if (isStill) {
        place(target, 0);
      } else if (!frame) {
        lastTime = performance.now();
        frame = requestAnimationFrame(follow);
      }
    };

    place(shown, 0);
    const first = requestAnimationFrame(update);
    window.addEventListener('scroll', update, { passive: true });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', update);
    };
  }, [centers, isStill]);

  useEffect(() => {
    if (!isOpen) return;
    const page = document.documentElement;
    const lenis = getLenisInstance();
    const wide = window.matchMedia(WIDE_SCREEN);
    const close = () => setIsOpen(false);
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close();
    };
    lenis?.stop();
    page.style.overflow = 'hidden';
    wide.addEventListener('change', close);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      page.style.overflow = '';
      lenis?.start();
      wide.removeEventListener('change', close);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const scrollToSection = async (id: string) => {
    const section = await findSection(id);
    const lenis = getLenisInstance();
    // The page may just have grown, and Lenis would stop at its old end.
    lenis?.resize();
    // Both stop below the menu: the space for it is the scroll-margin-top in globals.css.
    if (lenis) lenis.scrollTo(section);
    else section.scrollIntoView({ behavior: isStill ? 'auto' : 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (isOpen || !waitingSection.current) return;
    scrollToSection(waitingSection.current);
    waitingSection.current = null;
  });

  const handleLink = (event: MouseEvent, id: string) => {
    event.preventDefault();
    if (!isOpen) return scrollToSection(id);
    waitingSection.current = id;
    setIsOpen(false);
  };

  return (
    <>
      <header ref={header} className="site-navbar">
        <div ref={bar} className="container-custom nav-bar">
          <a className="nav-logo" href="#home" aria-label="Jason, back to the top" onClick={(event) => handleLink(event, 'home')}>
            <Logo />
            <span>Jason</span>
          </a>

          <nav className="nav-menu" aria-label="Main">
            <ul ref={links}>
              {navItems.map(({ id, href, label }, index) => (
                <li key={id} style={{ '--order': index } as CSSProperties}>
                  <a
                    href={href}
                    aria-current={index === active ? 'location' : undefined}
                    onClick={(event) => handleLink(event, id)}
                    onPointerEnter={() => setHovered(index)}
                    onPointerLeave={() => setHovered(null)}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <button
            type="button"
            className="nav-toggle"
            data-open={isOpen}
            aria-label={isOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            onClick={() => setIsOpen(!isOpen)}
          >
            <span key={isOpen ? 'menu' : active} className="nav-here">
              {isOpen ? 'Menu' : navItems[active].label}
            </span>
            <span className="nav-lines" />
          </button>

          <div
            ref={path}
            className="nav-path"
            aria-hidden="true"
            data-hidden={isOpen}
            style={{ '--start': `${centers[0] ?? 0}px`, '--end': `${centers.at(-1) ?? 0}px` } as CSSProperties}
          >
            {centers.map((x, index) => (
              <i key={index} style={{ left: x, '--order': index } as CSSProperties} data-passed={index <= active} data-hovered={index === hovered} />
            ))}
            {centers.length > 0 && <span key={active} className="nav-ring" style={{ left: centers[active] }} />}
            <span className="nav-star">
              <svg viewBox="0 0 24 24">
                <path d={STAR} />
                <circle cx="12" cy="12" r="2.6" />
              </svg>
            </span>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {isOpen && (
          <motion.nav
            id="mobile-navigation"
            className="nav-sheet"
            aria-label="Main"
            data-lenis-prevent
            initial={isStill ? { opacity: 0 } : { clipPath: 'circle(0px at calc(100% - 60px) 36px)' }}
            animate={isStill ? { opacity: 1 } : { clipPath: 'circle(150% at calc(100% - 60px) 36px)' }}
            exit={isStill ? { opacity: 0 } : { clipPath: 'circle(0px at calc(100% - 60px) 36px)', transition: { duration: 0.4, ease: [0.5, 0, 0.7, 0.3] } }}
            transition={{ duration: isStill ? 0.15 : 0.75, ease: [0.3, 0, 0.1, 1] }}
          >
            <div className="sheet-map">
              <svg viewBox={`0 0 64 ${SHEET_ROW * navItems.length}`} preserveAspectRatio="none" aria-hidden="true">
                <polyline points={SHEET_STARS.map((x, index) => `${x},${SHEET_ROW * (index + 0.5)}`).join(' ')} pathLength="1" />
              </svg>
              <ul>
                {navItems.map(({ id, href, label }, index) => (
                  <li key={id} style={{ '--order': index, '--star': `${SHEET_STARS[index]}px` } as CSSProperties}>
                    <a href={href} aria-current={index === active ? 'location' : undefined} onClick={(event) => handleLink(event, id)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d={STAR} />
                        <circle cx="12" cy="12" r="2.6" />
                      </svg>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
};
