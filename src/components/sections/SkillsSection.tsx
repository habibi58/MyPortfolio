// Skills: the tools as a star map, then how Jason works.
import { strengths } from '../../data';
import { SectionHeading } from '../ui/SectionHeading/SectionHeading';
import { Reveal, RevealWords } from '../ui/Reveal/Reveal';
import { StarMap } from './StarMap';
import './SkillsSection.css';

export const SkillsSection = () => (
  <section id="skills" className="relative w-full">
    <div className="container-custom">
      <SectionHeading title="Skills" description="Pick a star to see what I use it for." />
      <StarMap />

      <h3 className="strengths-title"><RevealWords text="How I work" /></h3>
      <ul className="strengths">
        {strengths.map(({ name, text }, index) => (
          <Reveal as="li" key={name} delay={index * 0.12}>
            <h4>{name}</h4>
            <p>{text}</p>
          </Reveal>
        ))}
      </ul>
    </div>
  </section>
);
