import { useLayoutEffect, useRef } from "react";

function SleepingCat() {
  const catRef = useRef(null);

  useLayoutEffect(() => {
    const cat = catRef.current;
    const wrapper = cat?.parentElement;
    if (!wrapper) return;
    const place = () => {
      const firstSquare = wrapper.querySelector(".react-activity-calendar__calendar rect");
      if (!firstSquare) return;
      const offset = wrapper.getBoundingClientRect().bottom - firstSquare.getBoundingClientRect().top;
      cat.style.bottom = `${offset}px`;
      cat.style.visibility = "visible";
    };
    place();

    const observer = new ResizeObserver(place);
    observer.observe(wrapper);
    const mutations = new MutationObserver(place);
    mutations.observe(wrapper, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  return (
    <svg
      ref={catRef}
      className="sleepy-cat"
      viewBox="0 0 64 46"
      width="64"
      height="46"
      aria-hidden="true"
      focusable="false"
    >
      <g className="cat-zzz" fill="#c7d2fe" fontFamily="system-ui, sans-serif" fontWeight="700">
        <text x="46" y="20" fontSize="7">z</text>
        <text x="46" y="20" fontSize="9">z</text>
        <text x="46" y="20" fontSize="11">Z</text>
      </g>
      <g transform="translate(64 0) scale(-1 1)">
      <ellipse cx="34" cy="44.5" rx="28" ry="2" fill="#000" fillOpacity="0.3" />
      <g className="cat-body">
        {/* tail curling around the front */}
        <path
          d="M56 40C63 38 63 30 58 29"
          stroke="#8f95a3"
          strokeWidth="4.5"
          fill="none"
          strokeLinecap="round"
        />
        <path d="M10 44C8 31 18 22 35 22C51 22 60 31 58 44Z" fill="#a3a9b6" />
        <path d="M33 25Q36 28 34 31M41 24Q44 27 43 30M49 27Q51 30 50 33" stroke="#868c9a" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M18 44C22 38 46 38 52 44Z" fill="#b8bdc8" />
        <path d="M8.5 25L9 15.5L15.5 20.5Z" fill="#a3a9b6" />
        <path d="M27.5 20.5L32 14L33 24Z" fill="#a3a9b6" />
        <path d="M10 22.5L10.3 18L13.6 20.6Z" fill="#f4b6c8" />
        <path d="M28.6 21.2L31 17.8L31.6 22.8Z" fill="#f4b6c8" />
        <ellipse cx="20.5" cy="31" rx="13" ry="11" fill="#adb3bf" />
        <ellipse cx="14" cy="42" rx="4.5" ry="2.6" fill="#c3c8d2" />
        <ellipse cx="24" cy="42.3" rx="4.5" ry="2.6" fill="#c3c8d2" />
        <path d="M13 30.5Q15.5 33 18 30.5M23 30.5Q25.5 33 28 30.5" stroke="#2b2d33" strokeWidth="1.1" fill="none" strokeLinecap="round" />
        <ellipse cx="12" cy="34.5" rx="2.6" ry="1.5" fill="#f4a7b9" fillOpacity="0.65" />
        <ellipse cx="29" cy="34.5" rx="2.6" ry="1.5" fill="#f4a7b9" fillOpacity="0.65" />
        <path d="M19.6 33.4h1.8l-0.9 1.1Z" fill="#f08aa5" />
        <path d="M18.6 35.2Q19.6 36.4 20.5 35.2Q21.4 36.4 22.4 35.2" stroke="#2b2d33" strokeWidth="0.7" fill="none" strokeLinecap="round" />
      </g>
      </g>
    </svg>
  );
}

export default SleepingCat;
