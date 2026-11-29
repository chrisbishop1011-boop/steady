import { CATEGORIES, type Category } from "@/lib/categories";

/** Each category's share of its weekly target, 0 to 1. */
export type GardenProgress = Record<Category, number>;

export const EMPTY_GARDEN: GardenProgress = {
  Rest: 0,
  Move: 0,
  Fuel: 0,
  People: 0,
  Play: 0,
};

/**
 * Colours are CSS variables on screen so the scene follows the theme. A
 * serialised SVG has no access to the document's variables, though, so the
 * share card passes literal hex values instead.
 */
export type GardenPalette = {
  sand: string;
  sandLine: string;
  water: string;
  moss: string;
  lake: string;
  ginkgo: string;
};

export const THEMED_PALETTE: GardenPalette = {
  sand: "var(--sand)",
  sandLine: "var(--sand-line)",
  water: "var(--water)",
  moss: "var(--moss)",
  lake: "var(--lake)",
  ginkgo: "var(--ginkgo)",
};

/** The light theme, resolved — for canvas and anything else off-document. */
export const LITERAL_PALETTE: GardenPalette = {
  sand: "#EFE8D9",
  sandLine: "#E0D7C2",
  water: "#8BA9B5",
  moss: "#55663F",
  lake: "#7D97A5",
  ginkgo: "#C9A04A",
};

const clamp = (value: number) => Math.min(1, Math.max(0, value || 0));

/** How many whole things to draw for a 0..1 value across `count` slots. */
const steps = (value: number, count: number) =>
  Math.round(clamp(value) * count);

/**
 * A dry garden read from the week's progress. Rest spreads moss over raked
 * sand, Move stacks a cairn, Fuel fills the pond, People light lanterns and
 * Play scatters ginkgo leaves.
 *
 * Everything is positioned from fixed tables rather than randomness, so the
 * server and client render the same scene.
 */
export function Garden({
  progress,
  grown,
  className,
  title = "Your garden this week",
  palette = THEMED_PALETTE,
}: {
  progress: GardenProgress;
  /** A category that has just reached 100% — it grows in once. */
  grown?: Category | null;
  className?: string;
  title?: string;
  palette?: GardenPalette;
}) {
  const rest = clamp(progress.Rest);
  const move = clamp(progress.Move);
  const fuel = clamp(progress.Fuel);
  const people = clamp(progress.People);
  const play = clamp(progress.Play);

  const growClass = (category: Category) =>
    grown === category ? "garden-grow" : undefined;

  // Pond: a still ellipse that deepens and widens as Fuel fills.
  const pondRx = 46 + fuel * 26;
  const pondRy = 9 + fuel * 11;

  // Cairn: one to five stones, widest at the bottom.
  const stoneCount = 1 + steps(move, 4);
  const stones = Array.from({ length: stoneCount }, (_, i) => ({
    rx: 19 - i * 2.6,
    ry: 6.4 - i * 0.55,
    y: 168 - i * 11.5,
  }));

  const lanternCount = steps(people, 3);
  const leafCount = steps(play, 9);

  return (
    <svg
      viewBox="0 0 320 200"
      className={className}
      role="img"
      aria-label={gardenLabel(progress, title)}
      preserveAspectRatio="xMidYMid slice"
    >
      <rect width="320" height="200" fill={palette.sand} />

      {/* Raked sand, fading as the moss takes over. */}
      <g
        stroke={palette.sandLine}
        strokeWidth="1.5"
        fill="none"
        opacity={0.9 - rest * 0.55}
      >
        <path d="M-10 128 Q 160 118 330 128" />
        <path d="M-10 142 Q 160 132 330 142" />
        <path d="M-10 156 Q 160 146 330 156" />
        <path d="M-10 170 Q 160 160 330 170" />
        <path d="M-10 184 Q 160 174 330 184" />
      </g>

      {/* Fuel — the pond. */}
      <g className={growClass("Fuel")}>
        <ellipse
          cx="74"
          cy="162"
          rx={pondRx}
          ry={pondRy}
          fill={palette.water}
          opacity={0.25 + fuel * 0.6}
        />
        {fuel > 0.35 ? (
          <ellipse
            cx="74"
            cy="160"
            rx={pondRx * 0.58}
            ry={pondRy * 0.5}
            fill="none"
            stroke={palette.sand}
            strokeWidth="1.2"
            opacity={0.35}
          />
        ) : null}
        {fuel > 0.75 ? (
          <ellipse
            cx="74"
            cy="159"
            rx={pondRx * 0.3}
            ry={pondRy * 0.26}
            fill="none"
            stroke={palette.sand}
            strokeWidth="1"
            opacity={0.3}
          />
        ) : null}
      </g>

      {/* People — stone lanterns along the back. */}
      <g className={growClass("People")}>
        {[
          { x: 42, scale: 0.78 },
          { x: 158, scale: 0.92 },
          { x: 268, scale: 0.72 },
        ]
          .slice(0, lanternCount)
          .map((lantern) => (
            <Lantern
              key={lantern.x}
              x={lantern.x}
              scale={lantern.scale}
              palette={palette}
            />
          ))}
      </g>

      {/* Rest — the moss bed, spreading over the sand. */}
      {rest > 0 ? (
        <g className={growClass("Rest")} opacity={0.35 + rest * 0.65}>
          <ellipse
            cx="196"
            cy="170"
            rx={34 + rest * 72}
            ry={12 + rest * 18}
            fill={palette.moss}
          />
          <ellipse
            cx={150 - rest * 24}
            cy="178"
            rx={20 + rest * 42}
            ry={8 + rest * 12}
            fill={palette.moss}
            opacity="0.85"
          />
          <ellipse
            cx={246 + rest * 18}
            cy="163"
            rx={14 + rest * 30}
            ry={6 + rest * 10}
            fill={palette.moss}
            opacity="0.7"
          />
        </g>
      ) : null}

      {/* Move — the cairn. */}
      <g className={growClass("Move")}>
        {stones.map((stone, index) => (
          <ellipse
            key={stone.y}
            cx="238"
            cy={stone.y}
            rx={stone.rx}
            ry={stone.ry}
            fill={palette.lake}
            opacity={0.95 - index * 0.06}
          />
        ))}
      </g>

      {/* Play — ginkgo leaves on the sand. */}
      <g className={growClass("Play")} fill={palette.ginkgo}>
        {LEAVES.slice(0, leafCount).map((leaf) => (
          <path
            key={`${leaf.x}-${leaf.y}`}
            d="M0 0 Q -5.5 -4.5 -4.4 -9.4 Q -1.6 -7.4 0 -11 Q 1.6 -7.4 4.4 -9.4 Q 5.5 -4.5 0 0 Z"
            transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.rotate}) scale(${leaf.scale})`}
            opacity="0.9"
          />
        ))}
      </g>
    </svg>
  );
}

function Lantern({
  x,
  scale,
  palette,
}: {
  x: number;
  scale: number;
  palette: GardenPalette;
}) {
  return (
    <g transform={`translate(${x} 132) scale(${scale})`}>
      {/* post */}
      <rect x="-3" y="-6" width="6" height="22" fill={palette.lake} />
      {/* light box */}
      <rect
        x="-11"
        y="-24"
        width="22"
        height="18"
        rx="3"
        fill={palette.lake}
      />
      <rect
        x="-6.5"
        y="-19.5"
        width="13"
        height="9"
        rx="1.5"
        fill={palette.ginkgo}
        opacity="0.85"
      />
      {/* cap */}
      <path d="M-15 -24 L 0 -33 L 15 -24 Z" fill={palette.lake} />
      {/* base */}
      <ellipse cx="0" cy="16" rx="11" ry="3.5" fill={palette.lake} opacity="0.8" />
    </g>
  );
}

/** Fixed scatter — deterministic so SSR and the client agree. */
const LEAVES = [
  { x: 118, y: 196, rotate: 18, scale: 1 },
  { x: 288, y: 190, rotate: -24, scale: 0.9 },
  { x: 62, y: 128, rotate: 42, scale: 0.8 },
  { x: 196, y: 198, rotate: -8, scale: 1.05 },
  { x: 304, y: 150, rotate: 64, scale: 0.75 },
  { x: 24, y: 192, rotate: -40, scale: 0.95 },
  { x: 152, y: 126, rotate: 10, scale: 0.7 },
  { x: 250, y: 196, rotate: 30, scale: 0.85 },
  { x: 96, y: 186, rotate: -56, scale: 0.8 },
];

function gardenLabel(progress: GardenProgress, title: string) {
  const parts = CATEGORIES.map(
    (category) => `${category} ${Math.round(clamp(progress[category]) * 100)}%`,
  );
  return `${title}: ${parts.join(", ")}`;
}

/** The small key that sits under the scene. */
export function GardenLegend({
  progress,
  className,
}: {
  progress: GardenProgress;
  className?: string;
}) {
  return (
    <ul className={`grid grid-cols-5 gap-1 ${className ?? ""}`}>
      {CATEGORIES.map((category) => (
        <li key={category} className="text-center">
          <span className="block text-[11px] text-muted">{category}</span>
          <span className="block text-sm tabular-nums">
            {Math.round(clamp(progress[category]) * 100)}%
          </span>
        </li>
      ))}
    </ul>
  );
}
