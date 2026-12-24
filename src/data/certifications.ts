// Portfolio Data - Certifications
import { portfolioOwner } from './portfolio.js';

interface CredentialBase {
  id: string;
  title: string;
  issuer: string;
  date?: string;
  /** Page or file that proves the credential. */
  credentialUrl: string;
}

export interface FeaturedCertification extends CredentialBase {
  code: string;
  topics: string[];
  certificateImage: string;
  certificatePdf: string;
}

export interface Certification extends CredentialBase {
  badge: string;
}

const FILES = '/Certificatescredentials';

export const certificationNotice = {
  message: 'Not every certification is listed here.',
  link: { label: 'See the rest on LinkedIn', url: portfolioOwner.social.linkedin },
};

export const featuredCertification: FeaturedCertification = {
  id: 'microsoft-azure-data-fundamentals',
  title: 'Azure Data Fundamentals',
  code: 'DP-900',
  issuer: 'Microsoft Certified',
  date: 'December 19, 2026',
  topics: [
    'Core data concepts',
    'Relational data on Azure',
    'Non-relational data on Azure',
    'Analytics workloads on Azure',
  ],
  credentialUrl: 'https://learn.microsoft.com/en-us/users/mohamadjasonlabisceloza-2238/credentials/165a2a4a01bd45d0',
  certificateImage: `${FILES}/microsoft-azure-data-fundamentals-dp-900.webp`,
  certificatePdf: `${FILES}/microsoft-azure-data-fundamentals-dp-900.pdf`,
};

export const certificationsData: Certification[] = [
  {
    id: 'google-cloud-gemini-enterprise-agent-development',
    title: 'Gemini Enterprise Agent Development',
    issuer: 'Google Cloud Certified Partner Specialist',
    date: 'September 27, 2026',
    credentialUrl: `${FILES}/google-cloud-gemini-enterprise-agent-development.pdf`,
    badge: `${FILES}/google-cloud-gemini-enterprise-badge-transparent.webp`,
  },
  {
    id: 'google-cloud-gemini-enterprise-deployment',
    title: 'Gemini Enterprise Deployment',
    issuer: 'Google Cloud Certified Partner Specialist',
    date: 'September 26, 2026',
    credentialUrl: `${FILES}/google-cloud-gemini-enterprise-deployment.pdf`,
    badge: `${FILES}/google-cloud-gemini-enterprise-deployment-badge.webp`,
  },
  {
    id: 'accenture-reinvention-with-agentic-ai',
    title: 'Reinvention with Agentic AI',
    issuer: 'Accenture learning program',
    date: 'August 28, 2026',
    credentialUrl: `${FILES}/accenture-reinvention-with-agentic-ai-certificate.png`,
    badge: `${FILES}/accenture-reinvention-with-agentic-ai-badge.webp`,
  },
  {
    id: 'openai-partner-network-cyber-solutions-practitioner',
    title: 'Cyber Solutions Practitioner',
    issuer: 'OpenAI Partner Network',
    credentialUrl: 'https://oaipartnernetwork.credential.net/663addec-1c96-4d44-94f4-77040a6c337f#acc.E9LX6zso',
    badge: `${FILES}/openai-partner-network-cyber-solutions-practitioner.webp`,
  },
];
