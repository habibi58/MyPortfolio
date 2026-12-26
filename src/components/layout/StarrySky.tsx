// The moving stars behind the whole page. Preparing them takes a moment, so they start behind the loading intro.
import { ParticlesBackground } from '../ui/Particles/ParticlesBackground';

const particleColors = ['#ffffff'];

export const StarrySky = () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  return (
    <div className="fixed inset-0 z-0">
      <ParticlesBackground
        particleColors={particleColors}
        particleCount={prefersReducedMotion || isMobile ? 90 : 180}
        particleSpread={isMobile ? 12 : 20}
        speed={prefersReducedMotion ? 0.06 : isMobile ? 0.5 : 0.15}
        particleBaseSize={isMobile ? 120 : 150}
        moveParticlesOnHover={!prefersReducedMotion && !isMobile}
        disableRotation={prefersReducedMotion || isMobile}
        pixelRatio={Math.min(window.devicePixelRatio, 2)}
      />
    </div>
  );
};
