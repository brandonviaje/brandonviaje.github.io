import { useEffect, useState } from "react";
import { ActivityCalendar } from "react-activity-calendar";
import "react-activity-calendar/tooltips.css";

const USERNAME = "brandonviaje";
const API = "https://github-contributions-api.jogruber.de/v4/";
const DAY_MS = 24 * 60 * 60 * 1000;
const theme = { dark: ["#1e1e22", "#0e4429", "#006d32", "#26a641", "#39d353"] };

const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const toISO = (date) => date.toISOString().slice(0, 10);
const empty = (date) => ({ date: toISO(date), count: 0, level: 0 });

function fillPartialWeeks(days) {
  if (days.length === 0) return days;
  const first = toDate(days[0].date);
  const last = toDate(days.at(-1).date);
  const before = [];
  for (let back = first.getUTCDay(); back > 0; back--) {
    before.push(empty(new Date(first.getTime() - back * DAY_MS)));
  }
  const after = [];
  for (let ahead = 1; ahead <= 6 - last.getUTCDay(); ahead++) {
    after.push(empty(new Date(last.getTime() + ahead * DAY_MS)));
  }
  return [...before, ...days, ...after];
}

function blankYear(year) {
  const days = [];
  for (let t = Date.UTC(year, 0, 1); t <= Date.UTC(year, 11, 31); t += DAY_MS) {
    days.push(empty(new Date(t)));
  }
  return days;
}

const cacheKey = (year) => `github-contributions-${USERNAME}-${year}`;

function readCache(year) {
  try {
    const days = JSON.parse(localStorage.getItem(cacheKey(year)));
    return Array.isArray(days) && days.length > 0 ? days : null;
  } catch {
    return null;
  }
}

function ContributionGraph({ year }) {
  // Last visit's numbers show instantly; fresh ones replace them once fetched.
  const [days, setDays] = useState(() => readCache(year));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}${USERNAME}?y=${year}`, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(res.statusText))))
      .then((data) => {
        setDays(data.contributions);
        try {
          localStorage.setItem(cacheKey(year), JSON.stringify(data.contributions));
        } catch {
          // storage full or blocked: the graph still works, just without the head start
        }
      })
      .catch((err) => {
        if (err.name !== "AbortError") setFailed(true);
      });
    return () => controller.abort();
  }, [year]);

  const ready = days !== null;
  const totalLabel = ready
    ? `{{count}} contributions in ${year}`
    : failed
      ? "contributions unavailable right now"
      : "loading contributions…";

  return (
    <ActivityCalendar
      data={fillPartialWeeks(ready ? days : blankYear(year))}
      labels={{ totalCount: totalLabel }}
      colorScheme="dark"
      theme={theme}
      maxLevel={4}
      blockSize={9}
      blockMargin={3}
      fontSize={12}
      tooltips={
        ready
          ? {
              activity: {
                text: (a) =>
                  a.date.startsWith(String(year))
                    ? `${a.count} contribution${a.count === 1 ? "" : "s"} on ${a.date}`
                    : `not part of ${year}`,
              },
            }
          : undefined
      }
    />
  );
}

export default ContributionGraph;
