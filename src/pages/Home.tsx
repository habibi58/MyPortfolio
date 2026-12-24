// Home Page
import { useEffect } from 'react';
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

export const Home = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    // overflow-clip, not overflow-hidden: hidden would stop the sticky panels from sticking.
    <main className="relative w-full min-w-0 overflow-clip space-y-32">

      {/* Hero Section */}
      <HeroSection />

      <AboutSection />
      <SkillsSection />
      <ExperienceSection />
      <ProjectsSection />
      <CertificationsSection />
      <EducationSection />
      <ContactSection />
      <div className="h-32" />

    </main>
  );
};