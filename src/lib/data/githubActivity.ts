// Shared by the website, the Vercel function (api/github.ts) and the local dev server.
export const GITHUB_USERNAME = 'habibi58';

export interface ContributionDay {
  date: string;
  count: number;
  level: number;
}

/** Reads the calendar GitHub shows on the public profile. Throws when the page no longer looks as expected. */
export function parseContributions(html: string): ContributionDay[] {
  const tooltips = new Map(
    [...html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([^<]*)</g)].map((match) => [match[1], match[2].trim()]),
  );

  const days = [...html.matchAll(/<td[^>]*\bContributionCalendar-day\b[^>]*>/g)].map(([cell]) => {
    const read = (name: string) => cell.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? '';
    const count = tooltips.get(read('id'))?.match(/^([\d,]+) contribution/)?.[1] ?? '0';
    return { date: read('data-date'), count: Number(count.replace(/,/g, '')), level: Number(read('data-level')) };
  });

  const looksWrong = days.length < 360 || days.some(({ date, count, level }) => !date || (level > 0) !== (count > 0));
  if (looksWrong) throw new Error('GitHub returned a calendar in an unknown format.');

  return days.sort((a, b) => a.date.localeCompare(b.date));
}

export async function fetchContributions(): Promise<ContributionDay[]> {
  const response = await fetch(`https://github.com/users/${GITHUB_USERNAME}/contributions`, {
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error(`GitHub answered with status ${response.status}.`);
  return parseContributions(await response.text());
}
