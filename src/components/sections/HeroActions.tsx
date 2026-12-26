// The two buttons of the first screen.
import type { MouseEvent } from 'react';
import { ArrowDown, Download } from 'lucide-react';
import { heroContent } from '../../data';
import { findSection } from '../../utils/findSection';
import './HeroActions.css';

const RESUME = '/Resume/MohamadjasonCV.pdf';

export const HeroActions = () => {
  const showProjects = async (event: MouseEvent) => {
    event.preventDefault();
    const projects = await findSection('projects');
    projects.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="hero-actions">
      <a className="hero-button is-main" href="#projects" onClick={showProjects}>
        {heroContent.ctaPrimary}
        <ArrowDown size={19} aria-hidden="true" />
      </a>
      <a className="hero-button" href={RESUME} download>
        {heroContent.ctaSecondary}
        <Download size={18} aria-hidden="true" />
      </a>
    </div>
  );
};
