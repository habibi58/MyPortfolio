// Jason in front of a planet. Two rings of stars circle around, and the main tools travel along them.
import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { toolGroups } from '../../data';
import { createOrbits, RINGS } from './drawOrbits';
import { createPlanet } from './drawPlanet';
import { toolIcons } from './toolIcons';

const allTools = toolGroups.flatMap(({ tools }) => tools);
const moons = RINGS.flatMap(({ tools }) => tools).map((id) => ({ id, name: allTools.find((tool) => tool.id === id)!.name }));

export const HeroOrbits = () => {
  const figure = useRef<HTMLDivElement>(null);
  const planet = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const box = figure.current!;
    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const orbits = createOrbits({ box, planet: createPlanet(planet.current!), back: back.current!, front: front.current!, moons: [...box.querySelectorAll<HTMLElement>('.moon')], isStill });
    const sizes = new ResizeObserver(orbits.resize);
    sizes.observe(box);
    if (isStill) return () => sizes.disconnect();

    const view = new IntersectionObserver((changes) => (changes[changes.length - 1].isIntersecting ? orbits.start() : orbits.stop()));
    view.observe(box);
    const lookAt = ({ clientX, clientY, pointerType }: PointerEvent) => {
      if (pointerType === 'mouse') orbits.lookAt((clientX / window.innerWidth) * 2 - 1, (clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', lookAt, { passive: true });
    return () => {
      orbits.stop();
      sizes.disconnect();
      view.disconnect();
      window.removeEventListener('pointermove', lookAt);
    };
  }, []);

  return (
    <div ref={figure} className="hero-figure">
      <div className="hero-planet"><canvas ref={planet} aria-hidden="true" /></div>
      <canvas ref={back} className="hero-ring" aria-hidden="true" />
      <img className="hero-photo" src="/Profile/jason-hero.webp" alt="Jason, smiling, in a navy suit and tie" width={896} height={1196} />
      <canvas ref={front} className="hero-ring is-front" aria-hidden="true" />
      {moons.map(({ id, name }) => (
        <div key={id} className="moon" aria-hidden="true" style={{ '--light': toolIcons[id].color } as CSSProperties}>
          <span className="moon-logo"><span style={{ scale: toolIcons[id].scale }}>{toolIcons[id].logo}</span></span>
          <span className="moon-name">{name}</span>
        </div>
      ))}
    </div>
  );
};
