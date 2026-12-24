// Portfolio Data - Projects

export interface Project {
  id: string;
  title: string;
  description: string;
  features: string[];
  image: string;
  imageAlt: string;
  technologies: string[];
  /** Short note shown under the title, such as a release stage. */
  status?: string;
  link?: { label: string; url: string };
  /** Dark panel color, picked to suit the project's image. */
  tint: string;
  /** Lighter version of the same color, for small details on the panel. */
  accent: string;
}

export const projectsData: Project[] = [
  {
    id: 'tindaly',
    title: 'Tindaly',
    status: 'In testing on Google Play',
    description:
      'A records app for small shops in the Philippines, such as sari-sari stores and market sellers. It shows the real profit, not just the sales.',
    features: [
      'Stock, sales, spending and utang in one place',
      'Works offline, in English and Filipino',
      'Made for both phones and tablets',
    ],
    image: '/projectimages/tindaly.webp',
    imageAlt: 'Tindaly on a phone and a tablet, showing monthly profit, sales and low stock',
    technologies: ['Flutter', 'Dart', 'SQLite'],
    link: { label: 'Visit the website', url: 'https://tindaly.vercel.app/' },
    tint: '#0c3322',
    accent: '#86e0b0',
  },
  {
    id: 'fintra',
    title: 'Fintra',
    description:
      'A personal finance tracker that works without internet. Your accounts, budgets, cash flow and savings goals stay on your device.',
    features: [
      'Net worth and balances across all accounts',
      'Budgets with spending progress',
      'Backup and import tools',
    ],
    image: '/projectimages/fintra-promo.webp',
    imageAlt: 'Fintra promo: Your money, offline, beside a phone showing balances in pesos',
    technologies: ['React', 'TypeScript', 'Dexie.js', 'IndexedDB', 'Recharts', 'Capacitor'],
    link: { label: 'Open the app', url: 'https://getyourfintra.vercel.app/' },
    tint: '#0a1838',
    accent: '#7db0ff',
  },
  {
    id: 'gym-tracker',
    title: 'Gym Tracker',
    description:
      'An Android app for logging workouts, meals and water. It works offline and needs no account.',
    features: [
      '268 exercises with animated guides',
      'Sets, reps and weight, with a rest timer',
      'Progress over time, and backup to a file',
    ],
    image: '/projectimages/gym-tracker.webp',
    imageAlt: 'Gym Tracker on three phones, showing the food log, a workout and the daily plan',
    technologies: ['React', 'TypeScript', 'Dexie.js', 'Capacitor'],
    tint: '#3d130e',
    accent: '#ff9d8f',
  },
  {
    id: 'farm-management',
    title: 'Farm Management System',
    description:
      'Runs the daily records of a farm, from animals and eggs to sales and expenses, so profit and loss is always clear.',
    features: [
      'Works out and tracks the age of every animal',
      'Follows egg collection and hatching',
      'Exports sales, expenses and egg records to CSV',
    ],
    image: '/projectimages/project2.webp',
    imageAlt: 'Farm analytics dashboard with livestock and finance charts on a laptop',
    technologies: ['PHP', 'MySQL', 'JavaScript', 'HTML', 'CSS'],
    tint: '#0b2a3a',
    accent: '#7fd6f5',
  },
  {
    id: 'student-records',
    title: 'Student Record Management System',
    description:
      'Enrollment, grades and student information in one place, with a dashboard that shows the numbers at a glance.',
    features: [
      'Imports student data from Excel files',
      'Prints transcripts, prospectuses and certificates',
      'Exports data for reports',
    ],
    image: '/projectimages/project1.webp',
    imageAlt: 'Student records dashboard on a desktop monitor and a laptop',
    technologies: ['PHP', 'MySQL', 'JavaScript', 'HTML', 'CSS'],
    tint: '#330d14',
    accent: '#ff9b9b',
  },
  {
    id: 'diagnostic-test',
    title: 'Student Diagnostic Test System',
    description:
      'Teachers create the exams, students take them on screen, and grading is automatic. Admins, teachers and students each get their own access.',
    features: [
      'Timed tests with questions in random order',
      'Detailed results and history for each student',
      'Exports results to CSV and PDF',
    ],
    image: '/projectimages/project3.webp',
    imageAlt: 'A computer lab with the diagnostic test system open on every screen',
    technologies: ['PHP', 'MySQL', 'JavaScript', 'HTML', 'CSS'],
    tint: '#35240c',
    accent: '#f5cd7d',
  },
  {
    id: 'portfolio',
    title: 'My Portfolio Website',
    description:
      'The site you are on now: a moving starfield, an AI assistant that answers questions about my work, and a contact form that reaches my inbox.',
    features: [
      'Built for phones as well as desktops',
      'AI assistant you can chat with',
      'Email delivery through the Resend API',
    ],
    image: '/projectimages/project4.webp',
    imageAlt: 'This portfolio website on a laptop and a phone',
    technologies: ['React', 'TypeScript', 'Tailwind CSS', 'Vite'],
    tint: '#22123f',
    accent: '#c4a5ff',
  },
];
