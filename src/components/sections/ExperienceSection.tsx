import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import { Calendar, Images, MapPin } from 'lucide-react';
import { experienceData, type ExperiencePhoto } from '../../data';
import { Lightbox } from '../ui/Lightbox/Lightbox';
import { Reveal } from '../ui/Reveal/Reveal';
import { SectionHeading } from '../ui/SectionHeading/SectionHeading';
import { DataFlow } from './DataFlow';
import './ExperienceSection.css';

/** Small versions of the first four photos, in the same order as the photo list. */
const WALL_THUMBS = ['certificate', 'monitor', 'desktop-unit', 'cables'].map((name) => `/ttecgallery/thumbs/${name}.webp`);

const PhotoWall = ({ photos }: { photos: ExperiencePhoto[] }) => {
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);

  return (
    <div className="photo-wall">
      {WALL_THUMBS.map((thumb, index) => (
        <button key={thumb} type="button" onClick={() => setOpenPhoto(index)} aria-label={`Enlarge photo: ${photos[index].caption}`}>
          <img src={thumb} alt={photos[index].caption} loading="lazy" />
        </button>
      ))}
      <button type="button" className="photo-wall-all" onClick={() => setOpenPhoto(0)}>
        <Images size={18} aria-hidden="true" />
        See all {photos.length} photos
      </button>
      <Lightbox images={photos} index={openPhoto} onChange={setOpenPhoto} onClose={() => setOpenPhoto(null)} />
    </div>
  );
};

export const ExperienceSection = () => {
  const timelineRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: timelineRef, offset: ['start 60%', 'end 60%'] });
  const lineProgress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section id="experience" className="relative w-full">
      <div className="container-custom">
        <SectionHeading title="Experience" description="From repairing computers to building data pipelines." />
        <div ref={timelineRef} className="timeline">
          <motion.div className="timeline-line" style={{ scaleY: lineProgress }} aria-hidden="true" />
          {experienceData.map((job) => (
            <article key={job.id} className="job" style={{ '--accent': job.accent } as CSSProperties}>
              <Reveal className="job-intro">
                <div className="job-logo"><img src={job.logo} alt="" width={36} height={36} /></div>
                <div className="job-heading">
                  <p className="job-company">
                    {job.company}
                    {job.isCurrentRole && <span>Current role</span>}
                  </p>
                  <h3>{job.position}</h3>
                  <p className="job-meta"><Calendar size={17} aria-hidden="true" />{job.duration}</p>
                  <p className="job-meta"><MapPin size={17} aria-hidden="true" />{job.location}</p>
                </div>
              </Reveal>
              <div className="job-body">
                <Reveal as="p" className="job-summary">{job.summary}</Reveal>
                <Reveal>{job.photos ? <PhotoWall photos={job.photos} /> : <DataFlow />}</Reveal>
                <ul className="job-points">
                  {job.description.map((point, index) => <Reveal as="li" key={point} delay={(index % 2) * 0.12}>{point}</Reveal>)}
                </ul>
                <Reveal as="p" className="job-tools">{job.technologies.join(', ')}</Reveal>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
