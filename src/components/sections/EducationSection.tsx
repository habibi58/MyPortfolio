import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { Reveal } from '../ui/Reveal/Reveal';
import { SectionHeading } from '../ui/SectionHeading/SectionHeading';
import { degree, earlierSchools } from '../../data/education';
import './EducationSection.css';

const EASE = [0.16, 1, 0.3, 1] as const;
const allSchools = [...earlierSchools, degree];
const barColumns = allSchools.map(({ startYear, endYear }) => `minmax(0, ${endYear - startYear}fr)`).join(' ');

/** One segment per school, as wide as the number of years spent there. */
const YearsBar = () => (
  <motion.div
    className="years-bar"
    style={{ gridTemplateColumns: barColumns }}
    initial="hidden"
    whileInView="visible"
    viewport={{ once: true, amount: 0.8 }}
    transition={{ staggerChildren: 0.12 }}
    aria-hidden="true"
  >
    {allSchools.map((school) => (
      <div key={school.id} className="years-segment" data-short={school.endYear - school.startYear === 1 || undefined}>
        <motion.span
          style={{ background: school.color }}
          variants={{ hidden: { scaleX: 0 }, visible: { scaleX: 1, transition: { duration: 0.5, ease: EASE } } }}
        />
        <b>{school.startYear}</b>
      </div>
    ))}
    <b className="years-end">{degree.endYear}</b>
  </motion.div>
);

export const EducationSection = () => (
  <section id="education" className="relative w-full">
    <div className="container-custom">
      <SectionHeading title="Education" description="From elementary school in Saudi Arabia to an IT degree in Rizal." />

      <Reveal as="article" className="degree" style={{ '--accent': degree.color } as CSSProperties}>
        <div>
          <p className="degree-school">{degree.name}</p>
          <h3>{degree.program}</h3>
          <p className="degree-meta">{degree.startYear} to {degree.endYear}, {degree.location}</p>
          <p className="degree-meta">Capstone project: <a href="#projects">{degree.capstone}</a></p>
        </div>
        <p className="degree-honors"><span>Graduated</span> {degree.honors}</p>
      </Reveal>

      <YearsBar />

      <ol className="schools">
        {earlierSchools.map((school) => (
          <Reveal as="li" key={school.id} style={{ '--accent': school.color } as CSSProperties}>
            <span className="school-years">{school.startYear} to {school.endYear}</span>
            <h3>{school.name}</h3>
            <span>{school.level}</span>
            <span>{school.location}</span>
          </Reveal>
        ))}
      </ol>
    </div>
  </section>
);
