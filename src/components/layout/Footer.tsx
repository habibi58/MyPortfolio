import { useEffect, useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, Copy } from 'lucide-react';
import { FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn } from 'react-icons/fa';
import { FaTiktok } from 'react-icons/fa6';
import { navItems, portfolioOwner } from '../../data';
import { Reveal, RevealWords } from '../ui/Reveal/Reveal';
import { StarName } from '../ui/StarName/StarName';
import './Footer.css';

const { email, phone, social } = portfolioOwner;

const profiles = [
  { label: 'GitHub', url: social.github, Icon: FaGithub },
  { label: 'LinkedIn', url: social.linkedin, Icon: FaLinkedinIn },
  { label: 'TikTok', url: social.tiktok, Icon: FaTiktok },
  { label: 'Instagram', url: social.instagram, Icon: FaInstagram },
  { label: 'Facebook', url: social.facebook, Icon: FaFacebookF },
];

const sections = navItems.filter(({ id }) => id !== 'home');

const readTime = () =>
  new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' });

/** The time where Jason lives, so visitors know when a reply is likely. */
const LocalTime = () => {
  const [time, setTime] = useState(readTime);

  useEffect(() => {
    const timer = setInterval(() => setTime(readTime()), 1000);
    return () => clearInterval(timer);
  }, []);

  return <time>{time}</time>;
};

const CopyEmail = () => {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [isCopied]);

  const copy = () => navigator.clipboard?.writeText(email).then(() => setIsCopied(true), () => undefined);

  return (
    <button type="button" onClick={copy} aria-live="polite">
      {isCopied ? <Check size={18} aria-hidden="true" /> : <Copy size={18} aria-hidden="true" />}
      {isCopied ? 'Copied' : 'Copy email'}
    </button>
  );
};

export const Footer = () => (
  <footer className="site-footer">
    <div className="container-custom">
      <div className="footer-top">
        <div>
          <h2><RevealWords text="Thanks for stopping by." /></h2>
          <Reveal as="p">It’s <LocalTime /> here in Binangonan, Philippines.</Reveal>
        </div>
        <Reveal className="footer-contact" delay={0.12}>
          <a className="footer-email" href={`mailto:${email}`}>{email}</a>
          <div>
            <CopyEmail />
            <a href={`tel:${phone.replace(/[^+\d]/g, '')}`}>{phone}</a>
          </div>
        </Reveal>
      </div>

      <ul className="footer-profiles">
        {profiles.map(({ label, url, Icon }, index) => (
          <Reveal as="li" key={label} delay={index * 0.08}>
            <a href={url} target="_blank" rel="noopener noreferrer">
              <Icon size={22} aria-hidden="true" />
              {label}
              <ArrowUpRight className="footer-arrow" size={20} aria-hidden="true" />
            </a>
          </Reveal>
        ))}
      </ul>

      <StarName text="Jason Celoza" />

      <div className="footer-end">
        <nav aria-label="Sections">
          {sections.map(({ id, label, href }) => <a key={id} href={href}>{label}</a>)}
        </nav>
        <p>© {new Date().getFullYear()} Mohamad Jason Celoza</p>
        <a href="#home"><ArrowUp size={18} aria-hidden="true" />Back to top</a>
      </div>
    </div>
  </footer>
);
