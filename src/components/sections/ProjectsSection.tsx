import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import type { MotionValue } from 'framer-motion';
import { ArrowUpRight, Check, Maximize2 } from 'lucide-react';
import { projectsData, type Project } from '../../data';
import { GithubContributions } from '../ui/GithubContributions/GithubContributions';
import { Lightbox } from '../ui/Lightbox/Lightbox';
import { Reveal } from '../ui/Reveal/Reveal';
import { SectionHeading } from '../ui/SectionHeading/SectionHeading';
import './ProjectsSection.css';

const SCALE_STEP = 0.018;
const lightboxImages = projectsData.map(({ image, imageAlt }) => ({ src: image, caption: imageAlt }));

interface ProjectPanelProps {
  project: Project;
  index: number;
  progress: MotionValue<number>;
  onOpenImage: () => void;
}

/** On large screens each panel sticks near the top and shrinks a little as the next one slides over it. */
const ProjectPanel = ({ project, index, progress, onOpenImage }: ProjectPanelProps) => {
  const panelsAbove = projectsData.length - 1 - index;
  const scale = useTransform(progress, [index / projectsData.length, 1], [1, 1 - panelsAbove * SCALE_STEP]);

  return (
    <li className="project-slot" style={{ '--slot': index } as CSSProperties}>
      <Reveal>
        <motion.article
          className="project-panel"
          style={{ '--tint': project.tint, '--accent': project.accent, '--panel-scale': scale } as unknown as CSSProperties}
        >
          <div className="project-text">
            <h3>{project.title}</h3>
            {project.status && <p className="project-status">{project.status}</p>}
            <p className="project-description">{project.description}</p>
            <ul className="project-features">
              {project.features.map((feature) => (
                <li key={feature}>
                  <Check size={18} strokeWidth={2.5} aria-hidden="true" />
                  {feature}
                </li>
              ))}
            </ul>
            <p className="project-tech">{project.technologies.join(', ')}</p>
            {project.link && (
              <a className="project-link" href={project.link.url} target="_blank" rel="noopener noreferrer">
                {project.link.label}
                <ArrowUpRight size={20} aria-hidden="true" />
              </a>
            )}
          </div>
          <button type="button" className="project-image" onClick={onOpenImage} aria-label={`Enlarge image: ${project.title}`}>
            <img src={project.image} alt={project.imageAlt} loading="lazy" width={1376} height={768} />
            <span aria-hidden="true"><Maximize2 size={18} /></span>
          </button>
        </motion.article>
      </Reveal>
    </li>
  );
};

export const ProjectsSection = () => {
  const stackRef = useRef<HTMLUListElement>(null);
  const [openImage, setOpenImage] = useState<number | null>(null);
  const { scrollYProgress } = useScroll({ target: stackRef, offset: ['start start', 'end end'] });

  return (
    <section id="projects" className="relative w-full">
      <div className="container-custom">
        <SectionHeading title="Featured Projects" description="Apps and systems I designed and built." />
        <ul ref={stackRef} className="project-stack">
          {projectsData.map((project, index) => (
            <ProjectPanel
              key={project.id}
              project={project}
              index={index}
              progress={scrollYProgress}
              onOpenImage={() => setOpenImage(index)}
            />
          ))}
        </ul>
        <GithubContributions />
      </div>
      <Lightbox images={lightboxImages} index={openImage} onChange={setOpenImage} onClose={() => setOpenImage(null)} />
    </section>
  );
};
