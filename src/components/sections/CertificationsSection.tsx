import { useState } from 'react';
import { ArrowUpRight, Check, FileText, Maximize2 } from 'lucide-react';
import { certificationNotice, certificationsData, featuredCertification as featured } from '../../data';
import { Lightbox } from '../ui/Lightbox/Lightbox';
import { Reveal } from '../ui/Reveal/Reveal';
import { SectionHeading } from '../ui/SectionHeading/SectionHeading';
import './CertificationsSection.css';

const NEW_TAB = { target: '_blank', rel: 'noopener noreferrer' };

const certificateCaption = `${featured.issuer}: ${featured.title} (${featured.code}), earned ${featured.date}`;

export const CertificationsSection = () => {
  const [isEnlarged, setIsEnlarged] = useState(false);

  return (
    <section id="certifications" className="relative w-full">
      <div className="container-custom">
        <SectionHeading title="Certifications" description="What I've studied in data, cloud and AI, with proof for each one." />

        <article className="cert-feature">
          <Reveal>
            <button type="button" className="cert-paper" onClick={() => setIsEnlarged(true)} aria-label={`Enlarge the ${featured.code} certificate`}>
              <img src={featured.certificateImage} alt={certificateCaption} width={1600} height={894} loading="lazy" />
              <span aria-hidden="true"><Maximize2 size={18} /></span>
            </button>
          </Reveal>

          <Reveal className="cert-feature-text" delay={0.12}>
            <p className="cert-feature-issuer">{featured.issuer}</p>
            <h3>{featured.title} <span>{featured.code}</span></h3>
            <p className="cert-feature-date">Earned {featured.date}</p>
            <ul>
              {featured.topics.map((topic) => (
                <li key={topic}><Check size={18} aria-hidden="true" />{topic}</li>
              ))}
            </ul>
            <div className="cert-actions">
              <a className="cert-verify" href={featured.credentialUrl} {...NEW_TAB}>
                Verify on Microsoft Learn
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
              <a className="cert-pdf" href={featured.certificatePdf} {...NEW_TAB}>
                <FileText size={18} aria-hidden="true" />
                Open the PDF
              </a>
            </div>
          </Reveal>
        </article>

        <ul className="cert-shelf">
          {certificationsData.map((cert, index) => (
            <Reveal as="li" key={cert.id} delay={index * 0.12}>
              <a href={cert.credentialUrl} {...NEW_TAB}>
                <span className="cert-badge"><img src={cert.badge} alt="" width={480} height={480} loading="lazy" /></span>
                <span className="cert-info">
                  <strong>{cert.title}</strong>
                  <span>{cert.issuer}</span>
                  {cert.date && <span>{cert.date}</span>}
                  <em>View credential<ArrowUpRight size={16} aria-hidden="true" /></em>
                </span>
              </a>
            </Reveal>
          ))}
        </ul>

        <Reveal as="p" className="cert-more">
          {certificationNotice.message}{' '}
          <a href={certificationNotice.link.url} {...NEW_TAB}>{certificationNotice.link.label}</a>
        </Reveal>
      </div>

      <Lightbox
        images={[{ src: featured.certificateImage, caption: certificateCaption }]}
        index={isEnlarged ? 0 : null}
        onChange={() => undefined}
        onClose={() => setIsEnlarged(false)}
      />
    </section>
  );
};
