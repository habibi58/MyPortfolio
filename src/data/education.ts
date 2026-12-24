// Portfolio Data - Education

export interface School {
  id: string;
  name: string;
  level: string;
  location: string;
  startYear: number;
  endYear: number;
  /** Colour of this school on the years bar. */
  color: string;
}

export interface Degree extends School {
  program: string;
  honors: string;
  capstone: string;
}

export const degree: Degree = {
  id: 'college',
  name: 'Binangonan Catholic College',
  level: 'College',
  program: 'Bachelor of Science in Information Technology',
  honors: 'Cum Laude',
  capstone: 'Student Diagnostic Test System',
  location: 'Binangonan, Rizal',
  startYear: 2022,
  endYear: 2026,
  color: '#f5cd7d',
};

/** Oldest first, so the list reads in the same direction as the years bar. */
export const earlierSchools: School[] = [
  {
    id: 'llama',
    name: 'Llama International School',
    level: 'Elementary',
    location: 'Hail, Saudi Arabia',
    startYear: 2009,
    endYear: 2015,
    color: '#4468bd',
  },
  {
    id: 'rubus-al-hekma',
    name: 'Rubu’s Al Hekma Global School',
    level: 'Junior High',
    location: 'Hail, Saudi Arabia',
    startYear: 2015,
    endYear: 2018,
    color: '#4f83e6',
  },
  {
    id: 'new-era',
    name: 'New Era University',
    level: 'Junior High',
    location: 'Quezon City',
    startYear: 2018,
    endYear: 2019,
    color: '#6ca0fa',
  },
  {
    id: 'margarito-duavit',
    name: 'Margarito A. Duavit National High School',
    level: 'Junior High',
    location: 'Binangonan, Rizal',
    startYear: 2019,
    endYear: 2020,
    color: '#93bcff',
  },
  {
    id: 'senior-high',
    name: 'Binangonan Catholic College',
    level: 'Senior High, STEM',
    location: 'Binangonan, Rizal',
    startYear: 2020,
    endYear: 2022,
    color: '#c3dbff',
  },
];
