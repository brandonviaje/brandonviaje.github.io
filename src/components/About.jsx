import { GitHubCalendar } from "react-github-calendar";
import "react-github-calendar/tooltips.css";
import NavBar from "./NavBar";
import MononokeFlower from "./MononokeFlower";
import SleepingCat from "./SleepingCat";

const year = new Date().getFullYear();
const DAY_MS = 24 * 60 * 60 * 1000;

function fillPartialWeeks(days) {
  if (days.length === 0) return days;
  const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
  const toISO = (date) => date.toISOString().slice(0, 10);
  const empty = (date) => ({ date: toISO(date), count: 0, level: 0 });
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

const calendarTheme = {
  dark: ["#1e1e22", "#0e4429", "#006d32", "#26a641", "#39d353"],
};

const links = [
  { label: "email", href: "mailto:viajebrandon@gmail.com" },
  { label: "github", href: "https://github.com/brandonviaje" },
  { label: "linkedin", href: "https://www.linkedin.com/in/brandon-viaje/" },
  { label: "devpost", href: "https://devpost.com/brandonviaje" },
  { label: "leetcode", href: "https://leetcode.com/u/Bvftw/" },
  { label: "resume", href: "/BrandonViajeResume.pdf" },
];

function About() {
  return (
    <section
      id="about"
      className="flex justify-center px-6 sm:px-8 text-[#F6F8FF] min-h-screen"
    >
      <div className="flex flex-col mt-16 w-full max-w-2xl items-start">
        <NavBar />

        <div className="mt-16 w-full">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Brandon Viaje
            <MononokeFlower />
          </h1>
          <ul className="mt-2 space-y-2 text-gray-400">
            <li className="flex flex-wrap gap-x-3">
              <span>
                <span className="text-white">swe</span> @ ontario government
              </span>
              <span className="text-gray-300 font-black">·</span>
              <span>
                <span className="text-white">cs</span> @ ontario tech university
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
              Open to Fall 2027 internships
            </li>
          </ul>

          <div className="mt-5 space-y-4 leading-relaxed text-gray-400">
            <p>
              I work on high-performance systems, machine learning pipelines,
              and backend architecture mostly in C++ and CUDA, squeezing
              efficiency out of modern hardware.
            </p>
            <p>
              Outside of code: piano, chess, fishing, baking, gym
            </p>
          </div>

          <div className="relative mt-14 w-full text-gray-500">
            <SleepingCat />
            <GitHubCalendar
              username="brandonviaje"
              year={year}
              transformData={fillPartialWeeks}
              labels={{ totalCount: `{{count}} contributions in ${year}` }}
              colorScheme="dark"
              theme={calendarTheme}
              blockSize={9}
              blockMargin={3}
              fontSize={12}
              tooltips={{
                activity: {
                  text: (a) =>
                    a.date.startsWith(String(year))
                      ? `${a.count} contribution${a.count === 1 ? "" : "s"} on ${a.date}`
                      : `not part of ${year}`,
                },
              }}
            />
          </div>

          <div className="mt-10 flex flex-wrap gap-x-5 gap-y-2 text-sm text-gray-500">
            {links.map(({ label, href }) => (
              <a
                key={label}
                href={href}
                {...(href.startsWith("http") || href.endsWith(".pdf")
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
                className="underline underline-offset-4 decoration-gray-700 hover:text-white hover:decoration-white transition-colors"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default About;
