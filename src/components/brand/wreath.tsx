/** The Wishwreath mark: a leafy ring with four ornaments (one per list) and a bow. Decorative. */

const TAU = Math.PI * 2;

const leaves = Array.from({ length: 44 }, (_, i) => {
  const outer = i % 2 === 0;
  const angle = (i / 44) * TAU;
  const r = outer ? 74 : 63;
  return {
    key: i,
    x: 100 + r * Math.cos(angle),
    y: 100 + r * Math.sin(angle),
    rotate: (angle * 180) / Math.PI + 90 + (outer ? 28 : -28),
    fill: outer ? "var(--leaf-a)" : "var(--leaf-b)",
  };
});

// Want, Need, Wear, Read.
const ornaments = [
  { angle: -50, fill: "var(--berry)" },
  { angle: 30, fill: "var(--foil)" },
  { angle: 150, fill: "#8fb4ea" },
  { angle: 220, fill: "#f6f1e7" },
].map((o, i) => {
  const a = (o.angle * Math.PI) / 180;
  return {
    ...o,
    x: 100 + 69 * Math.cos(a),
    y: 100 + 69 * Math.sin(a),
    delay: 0.3 + i * 0.18,
  };
});

export function Wreath({
  size = 220,
  className,
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 200 200"
      width={size}
      height={size}
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="100"
        cy="100"
        r="68"
        fill="none"
        stroke="var(--leaf-b)"
        strokeWidth="10"
      />
      {leaves.map((l) => (
        <ellipse
          key={l.key}
          cx={l.x}
          cy={l.y}
          rx="15"
          ry="5.5"
          fill={l.fill}
          transform={`rotate(${l.rotate} ${l.x} ${l.y})`}
        />
      ))}
      {ornaments.map((o) => (
        <g
          key={o.angle}
          className="orn"
          style={{ "--delay": `${o.delay}s` } as React.CSSProperties}
        >
          <circle cx={o.x} cy={o.y} r="9" fill={o.fill} />
          <circle
            cx={o.x - 3}
            cy={o.y - 3}
            r="2.6"
            fill="#fff"
            opacity="0.55"
          />
          <rect
            x={o.x - 2.5}
            y={o.y - 12}
            width="5"
            height="4"
            rx="1"
            fill="var(--foil)"
          />
        </g>
      ))}
      <g className="orn" style={{ "--delay": "0.1s" } as React.CSSProperties}>
        <path
          d="M100 168 C84 154 74 166 82 176 C90 182 98 174 100 168Z"
          fill="var(--berry)"
        />
        <path
          d="M100 168 C116 154 126 166 118 176 C110 182 102 174 100 168Z"
          fill="var(--berry)"
        />
        <circle cx="100" cy="169" r="5" fill="#b3243a" />
      </g>
    </svg>
  );
}

const flakes = Array.from({ length: 26 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  s: 2 + (i % 4),
  d: 10 + (i % 7) * 2,
  delay: -((i * 1.7) % 12),
  x: ((i % 5) - 2) * 18,
}));

/** Gentle falling snow for dark hero areas. Hidden when motion is reduced. */
export function Snow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snow"
          style={
            {
              left: f.left,
              "--s": `${f.s}px`,
              "--d": `${f.d}s`,
              "--delay": `${f.delay}s`,
              "--x": `${f.x}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
