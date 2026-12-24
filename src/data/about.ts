// Portfolio Data - About me
import { certificationsData } from './certifications.js';
import { projectsData } from './projects.js';

export interface TextPart {
  text: string;
  /** Shown brighter or in color. */
  isStrong?: boolean;
}

export interface Stop {
  place: string;
  text: string;
}

const lead: TextPart[] = [
  { text: 'I’m Jason, a software engineer at Accenture. I work with' },
  { text: 'Azure data and AI agents,', isStrong: true },
  { text: 'and I build my own apps.' },
];

/** Oldest first. The last one is where Jason is now. */
const path: Stop[] = [
  { place: 'Hail, Saudi Arabia', text: 'I was born here and went to school here until 2018.' },
  { place: 'Binangonan, Rizal', text: 'Senior high, then college. I graduated Cum Laude in Information Technology in 2026.' },
  { place: 'TTEC, Cainta', text: 'My internship: taking desktop computers apart, fixing them and putting them back together.' },
  { place: 'Accenture', text: 'Where I am now, building data pipelines and the AI agents that use the data.' },
];

const outsideWork: TextPart[] = [
  { text: 'Outside work, you’ll find me at' },
  { text: 'the gym,', isStrong: true },
  { text: 'watching football and following' },
  { text: 'FC Barcelona,', isStrong: true },
  { text: 'or playing' },
  { text: 'VALORANT, Mobile Legends, Genshin Impact, Clash of Clans or FC Mobile.', isStrong: true },
  { text: 'I also keep' },
  { text: 'learning new skills', isStrong: true },
  { text: 'after hours, and I’m' },
  { text: 'meeting more people', isStrong: true },
  { text: 'to get better at communicating.' },
];

export const about = { lead, path, outsideWork };

export const stats = [
  { label: 'projects built', value: projectsData.length, href: '#projects' },
  { label: 'certifications', value: certificationsData.length + 1, href: '#certifications' }, // plus the featured one
];
