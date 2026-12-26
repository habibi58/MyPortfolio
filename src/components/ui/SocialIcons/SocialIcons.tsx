// The links to Jason's profiles.
import type { CSSProperties } from 'react';
import { FaFacebookF, FaGithub, FaInstagram, FaLinkedinIn, FaTiktok } from 'react-icons/fa6';
import { portfolioOwner } from '../../../data';
import './SocialIcons.css';

const { social } = portfolioOwner;

const links = [
  { label: 'GitHub', url: social.github, Icon: FaGithub, color: '#57606a' },
  { label: 'LinkedIn', url: social.linkedin, Icon: FaLinkedinIn, color: '#0a66c2' },
  { label: 'Facebook', url: social.facebook, Icon: FaFacebookF, color: '#1877f2' },
  { label: 'Instagram', url: social.instagram, Icon: FaInstagram, color: '#d62f7f' },
  { label: 'TikTok', url: social.tiktok, Icon: FaTiktok, color: '#e1194b' },
];

export const SocialIcons = () => (
  <ul className="social-icons">
    {links.map(({ label, url, Icon, color }) => (
      <li key={label}>
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={label} style={{ '--brand': color } as CSSProperties}>
          <Icon size={20} aria-hidden="true" />
        </a>
      </li>
    ))}
  </ul>
);
