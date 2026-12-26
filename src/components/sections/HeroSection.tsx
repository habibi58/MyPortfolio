// The first screen: the name, what Jason does, and Jason in the night sky with the tools circling around.
import { heroContent } from '../../data';
import { SocialIcons } from '../ui/SocialIcons/SocialIcons';
import { HeroActions } from './HeroActions';
import { HeroOrbits } from './HeroOrbits';
import './HeroSection.css';

export const HeroSection = () => {
  return (
    <section id="home" className="hero">
      <div className="container-custom hero-columns">
        <div className="hero-text">
          {/* The loading intro finds the words by data-word and flies its own to them. */}
          <h1 className="hero-name" aria-label={heroContent.name.join(' ')}>
            {heroContent.name.map((line) => (
              <span key={line} className="hero-line" aria-hidden="true">
                {line.split(' ').map((word) => <span key={word} data-word={word}>{word}</span>)}
              </span>
            ))}
          </h1>
          <p className="hero-role">{heroContent.role}</p>
          <p className="hero-about">{heroContent.description}</p>
          <HeroActions />
          <SocialIcons />
        </div>
        <HeroOrbits />
      </div>
    </section>
  );
};
