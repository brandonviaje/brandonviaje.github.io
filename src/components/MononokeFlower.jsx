const petalAngles = [10, 82, 154, 226, 298];

function MononokeFlower() {
  return (
    <svg
      className="mononoke-flower"
      viewBox="0 0 22 37"
      width="22"
      height="37"
      aria-hidden="true"
      focusable="false"
    >
      <g className="plant">
        <g fill="none" strokeLinecap="round">
          <path className="sprout grass-left" d="M7.6 37 Q7.2 34.2 5 32.4" pathLength="1" stroke="#5f9f69" strokeWidth="1.1" />
          <path className="sprout grass-right" d="M10.4 37 Q11.2 34.6 13.6 33.6" pathLength="1" stroke="#5f9f69" strokeWidth="1.1" />
          <path className="sprout stem" d="M9 37 C9 29 12.5 24 12 10" pathLength="1" stroke="#7fbf86" strokeWidth="1.4" />
        </g>
        <path className="leaf leaf-left" d="M10 28.2 Q4.6 28.8 2 23.5 Q7.8 23.2 10 28.2 Z" fill="#6db477" />
        <path className="leaf leaf-right" d="M11.6 21.8 Q16.9 22.3 19 17 Q13.6 16.6 11.6 21.8 Z" fill="#82c48a" />
        <g transform="translate(12 8.4)">
          {petalAngles.map((angle, i) => (
            <g key={angle} transform={`rotate(${angle})`}>
              <ellipse
                className="petal"
                style={{ animationDelay: `${0.8 + i * 0.07}s` }}
                cy="-4"
                rx="2.8"
                ry="4"
                fill="#fdf2f5"
              />
            </g>
          ))}
          <circle className="flower-center" r="2.5" fill="#f6c85f" />
        </g>
      </g>
    </svg>
  );
}

export default MononokeFlower;
