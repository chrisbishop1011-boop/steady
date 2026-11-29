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
  sky: string;
  cloud: string;
  pine: string;
  pineLight: string;
  moss: string;
  maple: string;
  mapleSoft: string;
  ginkgo: string;
  stone: string;
  stoneShadow: string;
  roof: string;
  water: string;
  waterDeep: string;
  glow: string;
};

export const THEMED_PALETTE: GardenPalette = {
  sky: "var(--g-sky)",
  cloud: "var(--g-cloud)",
  pine: "var(--g-pine)",
  pineLight: "var(--g-pine-light)",
  moss: "var(--g-moss)",
  maple: "var(--g-maple)",
  mapleSoft: "var(--g-maple-soft)",
  ginkgo: "var(--g-ginkgo)",
  stone: "var(--g-stone)",
  stoneShadow: "var(--g-stone-shadow)",
  roof: "var(--g-roof)",
  water: "var(--g-water)",
  waterDeep: "var(--g-water-deep)",
  glow: "var(--g-glow)",
};

/** Daylight, resolved — for canvas and anything else off-document. */
export const LITERAL_PALETTE: GardenPalette = {
  sky: "#DCE8EE",
  cloud: "#F4F6F5",
  pine: "#2F4A3A",
  pineLight: "#4E6B4F",
  moss: "#55663F",
  maple: "#C2452D",
  mapleSoft: "#D9774F",
  ginkgo: "#E2C24A",
  stone: "#CFCBC0",
  stoneShadow: "#A9A497",
  roof: "#5F6466",
  water: "#9FB7C2",
  waterDeep: "#6E8A99",
  glow: "#F3D28A",
};

const clamp = (v: number) => Math.min(1, Math.max(0, v || 0));

/** The scene is 320x200 with the water's edge here. */
const WATERLINE = 118;

// ---------------------------------------------------------------------------
// Foliage, laid out once from a fixed seed so every render is identical.
// ---------------------------------------------------------------------------

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Leaf = {
  x: number;
  y: number;
  r: number;
  /** How far Play must rise before this leaf turns. */
  turn: number;
  /** Picks between the two autumn tones. */
  warm: boolean;
};

function cluster(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  random: () => number,
): Leaf[] {
  return Array.from({ length: count }, () => {
    const angle = random() * Math.PI * 2;
    const spread = Math.sqrt(random());

    return {
      x: cx + Math.cos(angle) * rx * spread,
      y: cy + Math.sin(angle) * ry * spread,
      r: 4.6 + random() * 4.2,
      // Leaves nearer the edge catch the cold first, so they turn sooner.
      turn: Math.min(0.92, 0.08 + (1 - spread) * 0.8 + random() * 0.18),
      warm: random() > 0.45,
    };
  });
}

const seeded = mulberry32(20261129);

const MAPLE_LEFT = cluster(60, 64, 25, 20, 24, seeded);
const MAPLE_MID = cluster(114, 84, 16, 13, 16, seeded);
const GINKGO = cluster(256, 68, 21, 18, 19, seeded);

// ---------------------------------------------------------------------------

export function Garden({
  progress,
  grown,
  className,
  title = "Your garden this week",
  palette = THEMED_PALETTE,
  detail = "full",
}: {
  progress: GardenProgress;
  /** A category that has just reached 100% — it grows in once. */
  grown?: Category | null;
  className?: string;
  title?: string;
  palette?: GardenPalette;
  /** Thumbnails drop leaf counts; the silhouette is unchanged. */
  detail?: "full" | "compact";
}) {
  const rest = clamp(progress.Rest);
  const move = clamp(progress.Move);
  const fuel = clamp(progress.Fuel);
  const people = clamp(progress.People);
  const play = clamp(progress.Play);

  const grow = (category: Category) =>
    grown === category ? "garden-grow" : undefined;

  const compact = detail === "compact";
  const density = compact ? 0.5 : 1;

  const scene = { palette, fuel, people, play, density };

  return (
    <svg
      viewBox="0 0 320 200"
      className={className}
      role="img"
      aria-label={gardenLabel(progress, title)}
      preserveAspectRatio="xMidYMid slice"
    >
      {/* 1 — sky */}
      <rect width="320" height={WATERLINE} fill={palette.sky} />
      <Clouds palette={palette} compact={compact} />

      {/* 2 — distant: the temple roof and the pines in front of it */}
      <g className={grow("Fuel")}>
        <Roof palette={palette} />
        <Pines {...scene} />
      </g>

      {/* 3 — mid: the trees, the bank, the lanterns */}
      <g className={grow("Play")}>
        <Foliage {...scene} />
      </g>
      <Bank palette={palette} />
      <g className={grow("People")}>
        <Lanterns palette={palette} people={people} />
      </g>

      {/* 4 — the pond, with everything above it mirrored */}
      <g className={grow("Rest")}>
        <rect
          y={WATERLINE}
          width="320"
          height={200 - WATERLINE}
          fill={palette.waterDeep}
        />
        <rect
          y={WATERLINE}
          width="320"
          height={(200 - WATERLINE) * 0.55}
          fill={palette.water}
          opacity="0.55"
        />

        {/* The mirror. Flipping about the waterline puts the scene below it. */}
        {/* Flipped and foreshortened: a mirror on water reads compressed,
            and at full height the trees would land as blobs mid-pond. */}
        <g
          transform={`translate(0 ${WATERLINE}) scale(1 -0.55) translate(0 ${-WATERLINE})`}
          opacity={0.3 + rest * 0.22}
        >
          <Roof palette={palette} />
          <Pines {...scene} density={density * 0.6} />
          <Foliage {...scene} density={density * 0.55} />
          <Lanterns palette={palette} people={people} />
          <Bridge palette={palette} move={move} />
        </g>

        {/* Water over the reflection, then the chop that breaks it up. */}
        <rect
          y={WATERLINE}
          width="320"
          height={200 - WATERLINE}
          fill={palette.water}
          opacity="0.22"
        />
        <Chop palette={palette} rest={rest} />
      </g>

      {/* 5 — the bridge, in front of the water */}
      <g className={grow("Move")}>
        <Bridge palette={palette} move={move} />
      </g>
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Layers
// ---------------------------------------------------------------------------

function Clouds({
  palette,
  compact,
}: {
  palette: GardenPalette;
  compact: boolean;
}) {
  return (
    <g fill={palette.cloud} opacity="0.75">
      <ellipse cx="78" cy="30" rx="34" ry="9" />
      <ellipse cx="96" cy="25" rx="22" ry="7" />
      {compact ? null : (
        <>
          <ellipse cx="232" cy="20" rx="30" ry="7.5" />
          <ellipse cx="214" cy="25" rx="18" ry="5.5" />
        </>
      )}
    </g>
  );
}

/** A tiled roof glimpsed through the trees, with the eaves turned up. */
function Roof({ palette }: { palette: GardenPalette }) {
  return (
    <g>
      {/* walls */}
      <rect x="200" y="80" width="48" height="16" fill={palette.stoneShadow} />
      <rect
        x="208"
        y="84"
        width="10"
        height="12"
        fill={palette.roof}
        opacity="0.5"
      />
      {/* swept tile roof */}
      <path
        d="M224 56 Q 250 66 276 84 Q 258 79 246 81 L 202 81 Q 190 79 172 84 Q 198 66 224 56 Z"
        fill={palette.roof}
      />
      <path
        d="M224 60 Q 244 68 262 80 Q 244 76 224 76 Q 204 76 186 80 Q 204 68 224 60 Z"
        fill={palette.stone}
        opacity="0.18"
      />
      <ellipse cx="224" cy="56" rx="3" ry="2" fill={palette.roof} />
    </g>
  );
}

/** Dark layered pines. More of them, and fuller, as Fuel fills. */
function Pines({
  palette,
  fuel,
  density,
}: {
  palette: GardenPalette;
  fuel: number;
  density: number;
}) {
  const count = 2 + Math.round(fuel * 3);
  const spots = [18, 86, 198, 272, 306].slice(0, count);

  const height = 44 + fuel * 26;
  const width = 13 + fuel * 10;
  const tiers = density < 1 ? 3 : 4;

  return (
    <g>
      {spots.map((x, index) => {
        const h = height * (index % 2 === 0 ? 1 : 0.84);
        const w = width * (index % 2 === 0 ? 1 : 0.9);
        const base = WATERLINE;

        return (
          <g key={x}>
            <rect
              x={x - 1.4}
              y={base - h * 0.28}
              width="2.8"
              height={h * 0.3}
              fill={palette.stoneShadow}
              opacity="0.7"
            />
            {Array.from({ length: tiers }, (_, tier) => {
              const t = tier / tiers;
              const tierWidth = w * (1 - t * 0.34);
              const tierBase = base - h * (0.14 + t * 0.3);
              const tierTop = tierBase - h * 0.46;

              return (
                <path
                  key={tier}
                  d={`M${x - tierWidth} ${tierBase} L${x} ${tierTop} L${x + tierWidth} ${tierBase} Z`}
                  fill={tier === tiers - 1 ? palette.pineLight : palette.pine}
                  opacity={0.92 - tier * 0.04}
                />
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

/** The maples and the ginkgo, turning as Play rises. */
function Foliage({
  palette,
  play,
  density,
}: {
  palette: GardenPalette;
  play: number;
  density: number;
}) {
  const take = (leaves: Leaf[]) =>
    leaves.slice(0, Math.max(5, Math.round(leaves.length * density)));

  return (
    <g>
      <Trunk x={60} top={78} palette={palette} />
      <Trunk x={114} top={92} palette={palette} thin />
      <Trunk x={256} top={82} palette={palette} />

      {take(MAPLE_LEFT).map((leaf, i) => (
        <circle
          key={`ml${i}`}
          cx={leaf.x}
          cy={leaf.y}
          r={leaf.r}
          fill={
            play > leaf.turn
              ? leaf.warm
                ? palette.maple
                : palette.mapleSoft
              : palette.pineLight
          }
          opacity="0.95"
        />
      ))}

      {take(MAPLE_MID).map((leaf, i) => (
        <circle
          key={`mm${i}`}
          cx={leaf.x}
          cy={leaf.y}
          r={leaf.r * 0.85}
          fill={
            play > leaf.turn
              ? leaf.warm
                ? palette.mapleSoft
                : palette.maple
              : palette.pineLight
          }
          opacity="0.95"
        />
      ))}

      {take(GINKGO).map((leaf, i) => (
        <circle
          key={`g${i}`}
          cx={leaf.x}
          cy={leaf.y}
          r={leaf.r}
          fill={play > leaf.turn ? palette.ginkgo : palette.pineLight}
          opacity="0.95"
        />
      ))}
    </g>
  );
}

function Trunk({
  x,
  top,
  palette,
  thin,
}: {
  x: number;
  top: number;
  palette: GardenPalette;
  thin?: boolean;
}) {
  const w = thin ? 2 : 3.2;
  return (
    <rect
      x={x - w / 2}
      y={top}
      width={w}
      height={WATERLINE - top}
      fill={palette.stoneShadow}
      opacity="0.8"
    />
  );
}

/** The mossy bank along the water's edge. */
function Bank({ palette }: { palette: GardenPalette }) {
  return (
    <g>
      {/* far shore, hazier than the near bank */}
      <rect
        y={WATERLINE - 13}
        width="320"
        height="8"
        fill={palette.pineLight}
        opacity="0.35"
      />
      <path
        d={`M0 ${WATERLINE - 6} Q 70 ${WATERLINE - 10} 150 ${WATERLINE - 6} Q 240 ${WATERLINE - 2.5} 320 ${WATERLINE - 7} L320 ${WATERLINE} L0 ${WATERLINE} Z`}
        fill={palette.moss}
      />
      <path
        d={`M0 ${WATERLINE - 2} Q 90 ${WATERLINE - 5} 170 ${WATERLINE - 2} Q 250 ${WATERLINE} 320 ${WATERLINE - 3} L320 ${WATERLINE} L0 ${WATERLINE} Z`}
        fill={palette.pine}
        opacity="0.25"
      />
    </g>
  );
}

/** One tall lantern in the middle, one small on each bank. Lit in turn. */
function Lanterns({
  palette,
  people,
}: {
  palette: GardenPalette;
  people: number;
}) {
  const lit = Math.min(3, Math.floor(people * 3 + 1e-9));

  return (
    <g>
      <Lantern x={160} scale={1} palette={palette} lit={lit >= 1} />
      <Lantern x={44} scale={0.6} palette={palette} lit={lit >= 2} />
      <Lantern x={282} scale={0.55} palette={palette} lit={lit >= 3} />
    </g>
  );
}

function Lantern({
  x,
  scale,
  palette,
  lit,
}: {
  x: number;
  scale: number;
  palette: GardenPalette;
  lit: boolean;
}) {
  return (
    <g transform={`translate(${x} ${WATERLINE}) scale(${scale})`}>
      <ellipse cx="0" cy="-1" rx="11" ry="3" fill={palette.stoneShadow} />
      <rect x="-3.4" y="-26" width="6.8" height="25" fill={palette.stone} />
      <rect x="-9" y="-30" width="18" height="5" rx="1" fill={palette.stone} />
      {/* the light box */}
      <rect x="-8" y="-44" width="16" height="14" rx="1.5" fill={palette.stone} />
      <rect
        x="-4.6"
        y="-40.5"
        width="9.2"
        height="7.5"
        rx="1"
        fill={lit ? palette.glow : palette.stoneShadow}
      />
      {lit ? (
        <circle cx="0" cy="-36.7" r="13" fill={palette.glow} opacity="0.16" />
      ) : null}
      {/* cap */}
      <path d="M-12 -44 Q 0 -54 12 -44 Z" fill={palette.stone} />
      <path
        d="M-12 -44 Q 0 -49 12 -44 Z"
        fill={palette.stoneShadow}
        opacity="0.4"
      />
      <circle cx="0" cy="-54" r="2" fill={palette.stone} />
    </g>
  );
}

/**
 * The bridge, built in five stages: footings, a plank, the arch, a rail,
 * then the posts.
 */
function Bridge({
  palette,
  move,
}: {
  palette: GardenPalette;
  move: number;
}) {
  const stage = Math.round(clamp(move) * 4);

  const left = 92;
  const right = 228;
  const deck = WATERLINE - 6;
  const peak = 96;

  return (
    <g>
      {/* footings — always there, even at zero */}
      <rect x={left - 6} y={deck} width="12" height="18" fill={palette.stone} />
      <rect x={right - 6} y={deck} width="12" height="18" fill={palette.stone} />
      <rect
        x={left - 6}
        y={deck + 12}
        width="12"
        height="6"
        fill={palette.stoneShadow}
        opacity="0.6"
      />
      <rect
        x={right - 6}
        y={deck + 12}
        width="12"
        height="6"
        fill={palette.stoneShadow}
        opacity="0.6"
      />

      {stage === 1 ? (
        <rect
          x={left}
          y={deck - 3}
          width={right - left}
          height="4.5"
          fill={palette.stone}
          opacity="0.9"
        />
      ) : null}

      {stage >= 2 ? (
        <>
          <path
            d={`M${left} ${deck} Q 160 ${peak - 16} ${right} ${deck}`}
            fill="none"
            stroke={palette.stone}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path
            d={`M${left} ${deck + 3} Q 160 ${peak - 12} ${right} ${deck + 3}`}
            fill="none"
            stroke={palette.stoneShadow}
            strokeWidth="2"
            opacity="0.55"
          />
        </>
      ) : null}

      {stage >= 3 ? (
        <path
          d={`M${left + 4} ${deck - 9} Q 160 ${peak - 26} ${right - 4} ${deck - 9}`}
          fill="none"
          stroke={palette.stone}
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : null}

      {stage >= 4
        ? [0.18, 0.5, 0.82].map((t) => {
            const x = left + (right - left) * t;
            // Height on the quadratic the rail follows.
            const railY =
              (1 - t) * (1 - t) * (deck - 9) +
              2 * (1 - t) * t * (peak - 26) +
              t * t * (deck - 9);
            const deckY =
              (1 - t) * (1 - t) * deck +
              2 * (1 - t) * t * (peak - 16) +
              t * t * deck;

            return (
              <rect
                key={t}
                x={x - 1}
                y={railY}
                width="2"
                height={Math.max(2, deckY - railY)}
                fill={palette.stone}
              />
            );
          })
        : null}
    </g>
  );
}

/** Ripples, and the bands that break the reflection when Rest is low. */
function Chop({ palette, rest }: { palette: GardenPalette; rest: number }) {
  const bands = Math.round((1 - rest) * 6);
  const ripples = 3 + Math.round((1 - rest) * 7);

  return (
    <g>
      {Array.from({ length: bands }, (_, i) => (
        <rect
          key={`b${i}`}
          y={WATERLINE + 5 + i * 12}
          width="320"
          height="4.5"
          fill={palette.water}
          opacity="0.6"
        />
      ))}
      {Array.from({ length: ripples }, (_, i) => {
        const y = WATERLINE + 7 + ((i * 71) % (200 - WATERLINE - 10));
        const inset = 10 + ((i * 37) % 70);

        return (
          <line
            key={`r${i}`}
            x1={inset}
            y1={y}
            x2={320 - inset * 0.6}
            y2={y}
            stroke={palette.waterDeep}
            strokeWidth="1"
            opacity="0.3"
          />
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------------------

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
