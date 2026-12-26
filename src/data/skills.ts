// Portfolio Data - Skills
import { experienceData } from './experience.js';
import { projectsData } from './projects.js';

export interface Tool {
  id: string;
  name: string;
  /** What the tool is for, in a few plain words. */
  about: string;
  /** Where Jason has used it, or an empty string when the site doesn't show it. */
  usedIn: string;
  /** 3: used in the current job or in many projects. 2: used somewhere. 1: the site doesn't show where. */
  brightness: 1 | 2 | 3;
}

export interface ToolGroup {
  id: string;
  title: string;
  tools: Tool[];
}

const list = new Intl.ListFormat('en-GB');

/** `alsoCalled`: how the jobs and projects write this tool, when that differs from its name. */
const tool = (id: string, name: string, about: string, ...alsoCalled: string[]): Tool => {
  // Looked up in the jobs and projects, so this stays right when those change.
  const isUsed = ({ technologies }: { technologies: string[] }) => technologies.some((item) => [name, ...alsoCalled].includes(item));
  const jobs = experienceData.filter(isUsed);
  const projects = projectsData.filter(isUsed);
  const places = [
    jobs.length && `at ${list.format(jobs.map(({ company }) => company))}`,
    projects.length && `in ${list.format(projects.map(({ title }) => title))}`,
  ].filter(Boolean);
  const isBright = jobs.some(({ isCurrentRole }) => isCurrentRole) || projects.length > 2;

  return { id, name, about, usedIn: places.length ? `Used ${places.join(', and ')}.` : '', brightness: isBright ? 3 : places.length ? 2 : 1 };
};

/** In each group, the tools follow the outline of its constellation (see StarMap). The first one starts out picked. */
export const toolGroups: ToolGroup[] = [
  {
    id: 'data',
    title: 'Data and cloud',
    tools: [
      tool('azure', 'Azure', 'Microsoft’s cloud, where my data pipelines run.', 'Azure Data Factory'),
      { ...tool('databricks', 'Databricks', 'Working with large sets of data.'), usedIn: 'Used at Accenture.', brightness: 3 },
      tool('pyspark', 'PySpark', 'Reshaping big data with Python.'),
      tool('python', 'Python', 'Data work and pipelines.'),
      tool('sql', 'SQL', 'Asking a database questions.', 'SQL / T-SQL'),
      tool('sql-server', 'SQL Server', 'Microsoft’s database.'),
      tool('sqlite', 'SQLite', 'Keeps an app’s data on the device.'),
      tool('power-bi', 'Power BI', 'Reports and dashboards.'),
    ],
  },
  {
    id: 'apps',
    title: 'Apps and web',
    tools: [
      tool('react', 'React', 'Building the screens of websites and apps.'),
      tool('typescript', 'TypeScript', 'JavaScript that catches mistakes early.'),
      tool('javascript', 'JavaScript', 'Makes web pages do things.'),
      tool('html', 'HTML', 'The structure of a web page.'),
      tool('css', 'CSS', 'The look of a web page.'),
      tool('tailwind', 'Tailwind', 'A faster way to write CSS.', 'Tailwind CSS'),
      tool('vite', 'Vite', 'Runs and builds my web projects.'),
      tool('php', 'PHP', 'Server code for my web systems.'),
      tool('vb-net', 'VB.NET', 'Windows desktop programs.'),
      tool('csharp', 'C#', 'Programming with .NET.'),
      tool('dart', 'Dart', 'The language behind Flutter.'),
      tool('flutter', 'Flutter', 'One app for phones and tablets.'),
    ],
  },
  {
    id: 'ai',
    title: 'AI and everyday tools',
    tools: [
      tool('claude-code', 'Claude Code', 'An AI coding partner.'),
      tool('cursor', 'Cursor', 'A code editor with AI built in.'),
      tool('windsurf', 'Windsurf', 'A code editor with AI built in.'),
      tool('antigravity', 'Antigravity', 'Google’s code editor with AI agents.'),
      tool('vs-code', 'VS Code', 'A code editor.'),
      tool('github', 'GitHub', 'Keeps my code and its history.', 'Git / GitHub'),
      tool('windows', 'Windows', 'The system I set up, fixed and supported.'),
    ],
  },
];

export const strengths = [
  { name: 'Problem solving', text: '500 hours at TTEC finding out what was wrong with a computer, then fixing it.' },
  { name: 'Teamwork', text: 'At Accenture I build data pipelines and AI agents together with my fellow associates.' },
  { name: 'Communication', text: 'At TTEC I helped the people using the computers, not only the computers. I’m still practicing this one.' },
  { name: 'Typing', text: '50 words per minute.' },
];
