import { FiArrowUpRight } from "react-icons/fi";

function ProjectCard({ project, featured = false }) {
  const techs = project.tech.split(",").map((t) => t.trim());

  const wrapper = featured
    ? "group block p-5 sm:p-6 rounded-xl border border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.04] transition-colors duration-300"
    : "group block -mx-4 px-4 py-6 rounded-lg hover:bg-white/[0.025] transition-colors duration-300";

  return (
    <a
      target="_blank"
      href={project.link}
      rel="noopener noreferrer"
      className={wrapper}
    >
      <div className="flex items-baseline justify-between gap-4">
        <h3
          className={`font-semibold tracking-tight text-gray-100 group-hover:text-white transition-colors ${
            featured ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
          }`}
        >
          {project.name}
        </h3>
        <FiArrowUpRight className="shrink-0 text-gray-600 group-hover:text-blue-400 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all duration-300" />
      </div>

      {featured && project.highlight && (
        <p className="mt-1 font-mono text-xs text-blue-400">
          {project.highlight}
        </p>
      )}

      <p className="mt-2 text-sm sm:text-[15px] leading-relaxed text-gray-400">
        {project.description}
      </p>

      <ul className="mt-4 flex flex-wrap gap-1.5">
        {techs.map((t) => (
          <li
            key={t}
            className="font-mono text-[11px] text-gray-500 px-2 py-0.5 rounded border border-white/10 group-hover:border-white/15 transition-colors"
          >
            {t}
          </li>
        ))}
      </ul>
    </a>
  );
}

export default ProjectCard;
