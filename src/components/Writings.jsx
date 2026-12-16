import { Link } from "react-router-dom";
import NavBar from "./NavBar";
import { posts } from "../posts";

function Writings() {
  return (
    <section className="flex justify-center px-6 sm:px-8 text-[#F6F8FF] min-h-screen">
      <div className="flex flex-col mt-16 w-full max-w-xl items-start">
        <NavBar />

        <div className="mt-16 w-full">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Writings
          </h1>

          {posts.length === 0 ? (
            <p className="mt-5 text-gray-400">nothing here yet, coming s00n.</p>
          ) : (
            <ul className="mt-5 space-y-3">
              {posts.map(({ slug, title, date }) => (
                <li key={slug} className="flex items-baseline gap-4">
                  <span className="w-24 shrink-0 text-sm tabular-nums text-gray-600">
                    {date}
                  </span>
                  <Link
                    to={`/writings/${slug}`}
                    className="text-gray-400 underline underline-offset-4 decoration-gray-700 hover:text-white hover:decoration-white transition-colors"
                  >
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

export default Writings;
