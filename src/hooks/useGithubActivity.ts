import { useEffect, useState } from 'react';
import { GITHUB_USERNAME, type ContributionDay } from '../lib/data/githubActivity';

const REFRESH_MS = 5 * 60_000;
const TICK_MS = 30_000;
const STORAGE_KEY = 'github-activity';

interface Activity {
  days: ContributionDay[];
  checkedAt: number;
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`${url} answered with status ${response.status}`);
  return (await response.json()) as T;
}

/** GitHub itself first, then a public mirror of the same calendar if our own function is down. */
async function loadDays(): Promise<ContributionDay[]> {
  try {
    return (await getJson<{ days: ContributionDay[] }>('/api/github')).days;
  } catch {
    const mirror = `https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`;
    return (await getJson<{ contributions: ContributionDay[] }>(mirror)).contributions;
  }
}

function readSaved(): Activity | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Activity | null;
    return saved?.days?.length ? saved : null;
  } catch {
    return null;
  }
}

function save(activity: Activity) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(activity));
  } catch {
    // Private browsing can block storage. The page works without the saved copy.
  }
}

/** Loads once `enabled`, then again every five minutes and whenever the visitor comes back to the tab. */
export function useGithubActivity(enabled: boolean) {
  const [activity, setActivity] = useState(readSaved);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let loading = false;
    let lastSuccess = 0;

    const refresh = async () => {
      if (document.hidden) return;
      setNow(Date.now());
      if (loading || Date.now() - lastSuccess < REFRESH_MS) return;

      loading = true;
      const days = await loadDays().catch(() => null);
      loading = false;
      if (!active) return;

      setFailed(!days);
      if (!days) return;

      lastSuccess = Date.now();
      setNow(lastSuccess);
      const next = { days, checkedAt: lastSuccess };
      setActivity(next);
      save(next);
    };

    void refresh();
    const timer = window.setInterval(refresh, TICK_MS);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('online', refresh);

    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('online', refresh);
    };
  }, [enabled]);

  return { activity, failed, now };
}
