import { useMemo, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { useInView } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useGithubActivity } from '../../../hooks/useGithubActivity';
import { GITHUB_USERNAME, type ContributionDay } from '../../../lib/data/githubActivity';
import { Reveal } from '../Reveal/Reveal';
import { SectionHeading } from '../SectionHeading/SectionHeading';
import './GithubContributions.css';

const PROFILE_URL = `https://github.com/${GITHUB_USERNAME}`;
const DAY_MS = 86_400_000;
/** The year is drawn as two halves: side by side on wide screens, stacked on phones. */
const HALF_WEEKS = 27;
const MIN_LABEL_WEEKS = 3;

type Week = (ContributionDay | null)[];

const toUtc = (date: string) => new Date(`${date}T00:00:00Z`);
const formatDate = (date: string, options: Intl.DateTimeFormatOptions) =>
  toUtc(date).toLocaleDateString('en-US', { ...options, timeZone: 'UTC' });
const countLabel = (count: number) => `${count === 0 ? 'No' : count.toLocaleString('en-US')} contribution${count === 1 ? '' : 's'}`;

const relativeTime = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
function timeAgo(time: number, now: number) {
  const minutes = Math.max(0, Math.floor((now - time) / 60_000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return relativeTime.format(-minutes, 'minute');
  if (minutes < 1440) return relativeTime.format(-Math.floor(minutes / 60), 'hour');
  if (minutes < 43_200) return relativeTime.format(-Math.floor(minutes / 1440), 'day');
  return relativeTime.format(-Math.floor(minutes / 43_200), 'month');
}

/** Empty calendar with the real size, so nothing jumps when the data arrives. */
function emptyYear(): ContributionDay[] {
  const today = new Date();
  const total = 52 * 7 + today.getUTCDay() + 1;
  return Array.from({ length: total }, (_, index) => ({
    date: new Date(today.getTime() - (total - 1 - index) * DAY_MS).toISOString().slice(0, 10),
    count: 0,
    level: 0,
  }));
}

function toWeeks(days: ContributionDay[]): Week[] {
  const cells: Week = [...Array<null>(toUtc(days[0].date).getUTCDay()).fill(null), ...days];
  return Array.from({ length: Math.ceil(cells.length / 7) }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

/** One label per month, skipped where the month has too few columns to hold its name. */
function monthLabels(weeks: Week[]) {
  const months = weeks.map((week) => week.find((day) => day !== null)?.date.slice(0, 7) ?? '');
  return months
    .map((month, start) => ({ month, start, span: months.filter((other) => other === month).length }))
    .filter(({ month, start, span }) => months.indexOf(month) === start && span >= MIN_LABEL_WEEKS);
}

function summarize(days: ContributionDay[]) {
  const months = new Map<string, number>();
  for (const { date, count } of days) months.set(date.slice(0, 7), (months.get(date.slice(0, 7)) ?? 0) + count);
  const [bestMonth, bestMonthCount] = [...months].reduce((best, month) => (month[1] > best[1] ? month : best));

  return {
    total: days.reduce((sum, { count }) => sum + count, 0),
    bestMonth: formatDate(`${bestMonth}-01`, { month: 'long' }),
    bestMonthCount,
    bestDay: days.reduce((best, day) => (day.count > best.count ? day : best)),
    byMonth: [...months].map(([month, count]) => `${formatDate(`${month}-01`, { month: 'long', year: 'numeric' })}: ${count}`),
  };
}

export const GithubContributions = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const isNear = useInView(sectionRef, { once: true, margin: '1200px 0px' });
  const isVisible = useInView(calendarRef, { once: true, amount: 0.4 });
  const { activity, failed, now } = useGithubActivity(isNear);
  const [picked, setPicked] = useState<string | null>(null);

  const days = useMemo(() => activity?.days ?? emptyYear(), [activity]);
  const summary = useMemo(() => (activity ? summarize(activity.days) : null), [activity]);
  const halves = useMemo(() => {
    const weeks = toWeeks(days);
    return [weeks.slice(0, HALF_WEEKS), weeks.slice(HALF_WEEKS)];
  }, [days]);
  const pickedDay = activity && days.find(({ date }) => date === picked);

  const pickDay = (event: PointerEvent) => {
    // A finger keeps its first target while sliding, so look up what is under it now.
    const cell = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-date]');
    if (cell?.dataset.date) setPicked(cell.dataset.date);
  };

  let status = 'Loading from GitHub.';
  if (activity && failed) status = `GitHub is not answering. These numbers were checked ${timeAgo(activity.checkedAt, now)}.`;
  else if (activity) status = `Live from GitHub, checked ${timeAgo(activity.checkedAt, now)}.`;
  else if (failed) status = 'GitHub is not answering. Trying again shortly.';

  return (
    <div ref={sectionRef} className="github">
      <SectionHeading title="GitHub Activity" description={status} />

      <Reveal className="github-panel" aria-busy={!summary}>
        <div className="github-top">
          <p className="github-total">
            <strong>{summary ? summary.total.toLocaleString('en-US') : '000'}</strong>
            <span>contributions in the last year</span>
          </p>
          <dl className="github-facts">
            <dt>Busiest month</dt>
            <dd>{summary ? `${summary.bestMonthCount} in ${summary.bestMonth}` : '00 in month'}</dd>
            <dt>Busiest day</dt>
            <dd>{summary ? `${summary.bestDay.count} on ${formatDate(summary.bestDay.date, { month: 'long', day: 'numeric' })}` : '00 on day'}</dd>
          </dl>
        </div>

        <div
          ref={calendarRef}
          className="github-calendar"
          data-filled={isVisible && activity !== null}
          role="img"
          aria-label={summary ? `Contributions by month. ${summary.byMonth.join(', ')}.` : 'Contribution calendar, loading'}
          onPointerDown={pickDay}
          onPointerMove={pickDay}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setPicked(null)}
        >
          {halves.map((weeks, half) => (
            <div key={half} className="github-half" style={{ '--weeks': weeks.length } as CSSProperties}>
              <div className="github-months">
                {monthLabels(weeks).map(({ month, start, span }) => (
                  <span key={month} style={{ gridColumn: `${start + 1} / span ${span}` }}>
                    {formatDate(`${month}-01`, { month: 'short' })}
                  </span>
                ))}
              </div>
              <div className="github-weeks">
                {weeks.map((week, index) => (
                  <div key={index} style={{ '--week': half * HALF_WEEKS + index } as CSSProperties}>
                    {week.map((day, weekday) =>
                      day ? (
                        <i key={day.date} data-date={day.date} data-level={day.level} data-picked={day.date === pickedDay?.date || undefined} />
                      ) : (
                        <i key={weekday} hidden />
                      ),
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="github-bottom">
          <p className="github-readout">
            {pickedDay ? (
              <>
                <strong>{countLabel(pickedDay.count)}</strong> on {formatDate(pickedDay.date, { weekday: 'long', month: 'long', day: 'numeric' })}
              </>
            ) : (
              'Pick any day to see its count.'
            )}
          </p>
          <p className="github-legend" aria-hidden="true">
            Less {[0, 1, 2, 3, 4].map((level) => <i key={level} data-level={level} />)} More
          </p>
        </div>
      </Reveal>

      <a className="github-profile" href={PROFILE_URL} target="_blank" rel="noopener noreferrer">
        View my GitHub
        <ArrowUpRight size={20} aria-hidden="true" />
      </a>
    </div>
  );
};
