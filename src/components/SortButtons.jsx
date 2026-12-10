function SortButtons({ categories, currentFilter, onFilterChange, counts }) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-white/5">
      {categories.map((cat) => {
        const active = currentFilter === cat;
        return (
          <button
            key={cat}
            onClick={() => onFilterChange(cat)}
            aria-pressed={active}
            className={`relative pb-3 text-sm transition-colors duration-200 ${
              active ? "text-white" : "text-gray-500 hover:text-gray-300"
            }`}
          >
            {cat}
            <span className="ml-1.5 font-mono text-[11px] text-gray-600">
              {counts[cat]}
            </span>
            {active && (
              <span className="absolute left-0 right-0 -bottom-px h-px bg-white" />
            )}
          </button>
        );
      })}
    </div>
  );
}

export default SortButtons;
