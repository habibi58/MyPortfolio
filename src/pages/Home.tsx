// Home Page
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import {
  HeroSection,
  AboutSection,
  SkillsSection,
  ExperienceSection,
  ProjectsSection,
  CertificationsSection,
  EducationSection,
  ContactSection,
} from '../components';

interface HomeProps {
  isIntroOver: boolean;
  footer: ReactNode;
}

/** The sections below the first screen, in the parts they are built in. */
const PARTS = [
  [AboutSection, SkillsSection],
  [ExperienceSection, ProjectsSection],
  [CertificationsSection, EducationSection, ContactSection],
];
/** Milliseconds between two parts, so the screen can move in between. */
const PAUSE = 20;

export const Home = ({ isIntroOver, footer }: HomeProps) => {
  /** Building everything at once would freeze the intro, so the lower sections follow after it, from top to bottom. */
  const [built, setBuilt] = useState(0);
  const isComplete = built === PARTS.length;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    if (!isIntroOver || isComplete) return;
    const timer = setTimeout(() => setBuilt(built + 1), PAUSE);
    return () => clearTimeout(timer);
  }, [isIntroOver, isComplete, built]);

  return (
    <>
      {/* overflow-clip, not overflow-hidden: hidden would stop the sticky panels from sticking. */}
      <main className="relative w-full min-w-0 overflow-clip space-y-32">
        <HeroSection />
        {PARTS.slice(0, built).flat().map((Section, index) => (
          <Section key={index} />
        ))}
        <div className="h-32" />
      </main>
      {isComplete && footer}
    </>
  );
};
