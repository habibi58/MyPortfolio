import { Fragment, lazy, Suspense, useEffect, useRef } from 'react';
import { motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { about, stats } from '../../data';
import type { TextPart } from '../../data';
import { useWindowSize } from '../../hooks';
import { Reveal, RevealWords } from '../ui/Reveal/Reveal';
import { SectionHeading } from '../ui/SectionHeading/SectionHeading';
import { StarPath } from './StarPath';
import './AboutSection.css';

/** The 3D badge is a big download, so only screens wide enough to show it load it. */
const Lanyard = lazy(() => import('../ui/Lanyard/Lanyard'));
const BADGE_MIN_WIDTH = 1024;

const CountUp = ({ value }: { value: number }) => {
  const ref = useRef<HTMLElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-50px' });
  const spring = useSpring(0, { bounce: 0, duration: 2500 });
  const shown = useTransform(spring, (current) => Math.round(current));

  useEffect(() => {
    if (isInView) spring.set(value);
  }, [isInView, spring, value]);

  return <motion.strong ref={ref}>{shown}</motion.strong>;
};

interface LitWordProps {
  word: string;
  isStrong?: boolean;
  progress: MotionValue<number>;
  range: [start: number, end: number];
}

const LitWord = ({ word, isStrong, progress, range }: LitWordProps) => {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return <motion.span className={isStrong ? 'is-strong' : undefined} style={{ opacity }}>{word}</motion.span>;
};

/** Text that lights up word by word as the page scrolls. */
const LitText = ({ parts, className }: { parts: TextPart[]; className: string }) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const isStill = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.92', 'end 0.78'] });
  const words = parts.flatMap(({ text, isStrong }) => text.split(' ').map((word) => ({ word, isStrong })));

  return (
    <p ref={ref} className={className}>
      {words.map(({ word, isStrong }, index) => (
        <Fragment key={index}>
          {isStill
            ? <span className={isStrong ? 'is-strong' : undefined}>{word}</span>
            : <LitWord word={word} isStrong={isStrong} progress={scrollYProgress} range={[index / words.length, Math.min(1, (index + 3) / words.length)]} />}{' '}
        </Fragment>
      ))}
    </p>
  );
};

const HangingBadge = () => {
  const ref = useRef<HTMLDivElement>(null);
  const isNear = useInView(ref, { once: true, margin: '800px 0px' });
  const isOnScreen = useInView(ref);
  const hasArrived = useInView(ref, { once: true, amount: 0.5 });

  return (
    <div ref={ref} className="about-badge-3d">
      <Suspense fallback={null}>
        {isNear && <Lanyard position={[0, 0, 17]} isOnScreen={isOnScreen} hasArrived={hasArrived} />}
      </Suspense>
    </div>
  );
};

/** A picture of the same badge for phones and tablets. */
const FlatBadge = () => (
  <Reveal className="about-badge">
    <img
      src="/Profile/jason-card.webp"
      alt="Glossy ID card on a blue strap, with a photo of Jason by the sea. Jason Celoza, Data and AI Engineer, Binangonan, Philippines"
      width={760}
      height={1449}
      fetchPriority="low"
    />
  </Reveal>
);

export const AboutSection = () => {
  const { width } = useWindowSize();

  return (
    <section id="about" className="relative w-full">
      <div className="container-custom">
        <SectionHeading title="About Me" />

        <div className="about-top">
          <div className="about-intro">
            <LitText parts={about.lead} className="about-lead" />
            <ul className="about-stats">
              {stats.map(({ label, value, href }, index) => (
                <Reveal as="li" key={label} delay={index * 0.12}>
                  <a href={href}>
                    <CountUp value={value} />
                    {label}
                    <ArrowDown size={20} aria-hidden="true" />
                  </a>
                </Reveal>
              ))}
            </ul>
          </div>
          {width >= BADGE_MIN_WIDTH ? <HangingBadge /> : <FlatBadge />}
        </div>

        <h3 className="about-path-title"><RevealWords text="How I got here" /></h3>
        <StarPath stops={about.path} />

        <Reveal as="p" className="about-outside">
          {about.outsideWork.map(({ text, isStrong }) => (
            <Fragment key={text}>{isStrong ? <strong>{text}</strong> : text} </Fragment>
          ))}
        </Reveal>
      </div>
    </section>
  );
};
