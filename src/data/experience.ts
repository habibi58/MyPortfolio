// Portfolio Data - Work experience

export interface ExperiencePhoto {
  src: string;
  caption: string;
}

export interface Experience {
  id: number;
  position: string;
  company: string;
  logo: string;
  /** Company color, light enough to read on black. */
  accent: string;
  duration: string;
  location: string;
  isCurrentRole: boolean;
  summary: string;
  description: string[];
  technologies: string[];
  photos?: ExperiencePhoto[];
}

export const experienceData: Experience[] = [
  {
    id: 1,
    position: 'Software Engineer',
    company: 'Accenture',
    logo: '/Logos/accenture-logo.svg',
    accent: '#c77dff',
    duration: 'July 2026 – Present',
    location: 'Hybrid / Remote · BGC, Mandaluyong & Quezon City, Philippines',
    isCurrentRole: true,
    summary: 'I work on Azure data engineering and agentic AI: getting data into shape, then building agents that can use it.',
    description: [
      'Build cloud data pipelines and ETL workflows on Microsoft Azure.',
      'Work on database storage and data transformations for analytics.',
      'Build AI agents and multi-agent workflows with agentic AI frameworks.',
      'Work in Agile sprints with the engineering team.',
    ],
    technologies: ['Azure Data Factory', 'Python', 'PySpark', 'SQL / T-SQL', 'LLM orchestration', 'Git / GitHub'],
  },
  {
    id: 2,
    position: 'Desktop Support Technician, Intern',
    company: 'TTEC',
    logo: '/Logos/ttec-logo.svg',
    accent: '#7db0ff',
    duration: 'November 2025 – March 2026',
    location: 'Cainta, Rizal, Philippines',
    isCurrentRole: false,
    summary: '500 hours of hands-on support, keeping the desktops on a busy office floor working.',
    description: [
      'Took apart, repaired, upgraded and rebuilt desktop computers.',
      'Solved Windows, application, connectivity and display problems.',
      'Kept accurate records of system units, monitors and peripherals.',
      'Passed complex issues to higher-level support.',
    ],
    technologies: ['Windows', 'IGEL OS', 'Microsoft 365', 'Asknow ticketing system', 'Hardware repair'],
    photos: [
      { src: '/Certificates/certficicatettec.webp', caption: 'Receiving my certificate of completion for 500 hours' },
      { src: '/ttecgallery/tttecgal2.webp', caption: 'Connecting a monitor' },
      { src: '/ttecgallery/tttecgal11.webp', caption: 'Working on an open desktop unit' },
      { src: '/ttecgallery/tttecgal7.webp', caption: 'Sorting cables and equipment with the team' },
      { src: '/ttecgallery/tttecgal10.webp', caption: 'Setting up a workstation' },
      { src: '/ttecgallery/tttecgal8.webp', caption: 'Working on small parts at the desk' },
      { src: '/ttecgallery/tttecgal4.webp', caption: 'Checking a computer in the office' },
      { src: '/ttecgallery/tttecgal5.webp', caption: 'At a workstation on the office floor' },
      { src: '/ttecgallery/tttecgal13.webp', caption: 'Testing a workstation' },
      { src: '/ttecgallery/tttecgal12.webp', caption: 'Moving equipment' },
      { src: '/ttecgallery/tttecgal1.webp', caption: 'On the office floor' },
    ],
  },
];
