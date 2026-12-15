import { formatNumber } from "@/lib/date";
import type { ReactNode } from "react";

// Parallel projection, in room coordinates. Furniture is painted back to front.
function point(x: number, y: number, z: number) {
  return `${360 + x - y},${148 + (x + y) * 0.47 - z}`;
}
const wood = ["#ffdda6", "#b77c48", "#e8ae70"],
  white = ["#fffef3", "#c9d8c6", "#e5ecdc"],
  pine = ["#458073", "#184b40", "#296156"],
  lime = ["#e1f59b", "#8eb25b", "#acd574"],
  ink = ["#587273", "#163735", "#304b4b"];
export default function RoomScene({
  kind,
  capacity,
  guests = 0,
  selection,
}: {
  kind: string;
  capacity: number;
  guests?: number;
  selection?: {
    chosen: number[];
    occupied: number[];
    toggle: (n: number) => void;
  };
}) {
  const conference = kind === "conference",
    hall = kind === "hall",
    office = kind === "office";
  const labels: ReactNode[] = [];
  const objects: { depth: number; node: ReactNode }[] = [];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
    palette: string[],
  ) {
    const a = point(x, y, z + h),
      b = point(x + w, y, z + h),
      c = point(x + w, y + d, z + h),
      e = point(x, y + d, z + h),
      f = point(x + w, y + d, z);
    return (
      <g>
        <polygon
          points={[b, c, f, point(x + w, y, z)].join(" ")}
          fill={palette[2]}
        />
        <polygon
          points={[c, e, point(x, y + d, z), f].join(" ")}
          fill={palette[1]}
        />
        <polygon points={[a, b, c, e].join(" ")} fill={palette[0]} />
      </g>
    );
  }
  function add(x: number, y: number, node: ReactNode) {
    objects.push({ depth: x + y, node });
  }
  function plant(x: number, y: number) {
    add(
      x,
      y,
      <g transform={`translate(${point(x, y, 0)})`}>
        <ellipse rx="23" ry="9" fill="#204b3b22" />
        <path d="M-14 -20H14L10 0Q0 7 -10 0Z" fill="#daa675" />
        <ellipse cy="-20" rx="14" ry="6" fill="#835b3c" />
        {[-58, -32, 0, 28, 58].map((r, i) => (
          <path
            key={r}
            transform={`rotate(${r} 0 -18)`}
            d="M0 -17Q-18 -44 0 -64Q16 -44 0 -17"
            fill={["#307258", "#80ab53", "#397e5c", "#acd26e", "#49975e"][i]}
          />
        ))}
      </g>,
    );
  }
  let n = 0;
  function chair(
    x: number,
    y: number,
    size: number,
    front = true,
    seat?: number,
  ) {
    const taken = seat && selection?.occupied.includes(seat);
    const selected = seat && selection?.chosen.includes(seat);
    const color = taken
      ? ["#cdd3ca", "#87918a", "#b8bfb8"]
      : selected || ++n <= guests
        ? lime
        : pine;
    if (seat && selection) {
      const toggle = () => {
        if (!taken) selection.toggle(seat);
      };
      labels.push(
        <g
          key={seat}
          transform={`translate(${point(x + size / 2, y + size / 2, 18)})`}
          className="seat-marker"
          role="button"
          aria-pressed={!!selected}
          aria-disabled={!!taken}
          aria-label={"صندلی " + formatNumber(seat)}
          tabIndex={taken ? -1 : 0}
          onClick={toggle}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggle();
            }
          }}
        >
          <circle
            r="11.5"
            stroke={taken ? "#a8b2aa" : "#235745"}
            fill={taken ? "#cdd3ca" : selected ? "#235745" : "#fff"}
          />
          <text
            y="4.3"
            textAnchor="middle"
            fontSize="12"
            fontWeight="bold"
            fill={selected ? "white" : "#163935"}
          >
            {formatNumber(seat)}
          </text>
        </g>,
      );
    }
    add(
      x + size / 2,
      y + size / 2,
      <g>
        {box(x, y, 0, size, size, 1, [
          "#36544529",
          "transparent",
          "transparent",
        ])}
        {box(
          x + size * 0.4,
          y + size * 0.4,
          0,
          size * 0.2,
          size * 0.2,
          size * 0.65,
          ink,
        )}
        {box(x, y, size * 0.6, size, size, 4, color)}
        {box(
          x,
          y + (front ? size - 3 : 0),
          size * 0.6,
          size,
          3,
          size * 0.82,
          color,
        )}
      </g>,
    );
  }
  function desk(
    x: number,
    y: number,
    w: number,
    d: number,
    h: number,
    monitor = false,
  ) {
    add(
      x + w / 2,
      y + d / 2,
      <g>
        {box(x, y, 0, w, d, 1, ["#54401912", "transparent", "transparent"])}
        {[x + 4, x + w - 8].map((l) => (
          <g key={l}>{box(l, y + 4, 0, 4, d - 8, h, white)}</g>
        ))}
        {box(x, y, h, w, d, 5, wood)}
        {monitor && (
          <>
            {box(x + w * 0.34, y + d * 0.42, h + 5, w * 0.32, 12, 2, ink)}
            {box(x + w * 0.34, y + d * 0.42, h + 6, w * 0.32, 2, 16, ink)}
            {box(x + w * 0.35, y + d * 0.42 + 2, h + 8, w * 0.3, 1, 13, [
              "#d7f0db",
              "#b6dccb",
              "#fff",
            ])}
          </>
        )}
        {box(x + w * 0.15, y + d * 0.45, h + 5, 9, 10, 2, white)}
      </g>,
    );
  }
  if (conference) {
    add(0, 0, box(28, 9, 0, 264, 38, 10, wood));
    add(20, 0, box(54, 15, 10, 35, 20, 34, pine));
    for (let row = 0; row < 7; row++)
      for (let i = 0; i < 10; i++)
        if (row * 10 + i < capacity)
          chair(22 + i * 26 + (i >= 5 ? 22 : 0), 58 + row * 34, 17);
  } else if (hall && capacity === 1) {
    desk(85, 110, 150, 76, 37, true);
    chair(140, 195, 34);
    plant(255, 235);
  } else if (hall) {
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < 2; c++) {
        const x = 18 + c * 155,
          y = 30 + r * 96;
        if ((r * 2 + 1 - c) * 10 >= capacity) continue;
        desk(x, y + 21, 126, 30, 21, true);
        for (let i = 0; i < 5; i++) {
          const id = (r * 2 + 1 - c) * 10 + 5 - i;
          if (id <= capacity) chair(x + 5 + i * 24, y, 16, false, id);
          if (id + 5 <= capacity)
            chair(x + 5 + i * 24, y + 55, 16, true, id + 5);
        }
      }
  } else {
    const count = Math.max(1, Math.min(12, capacity)),
      side = Math.ceil(count / 2),
      step = Math.min(54, 228 / side);
    if (office) {
      desk(68, 114, 86, 72, 37, true);
      desk(158, 114, 86, 72, 37, true);
    } else desk(44, 110, 232, 82, 37, true);
    for (let i = 0; i < count; i++)
      chair(
        145 + ((i % side) - (side - 1) / 2) * step,
        i < side ? 68 : 202,
        30,
        i >= side,
      );
    add(18, 150, box(8, 92, 0, 28, 133, 36, white));
    plant(23, 180);
    plant(277, 266);
  }
  plant(30, 34);
  plant(292, 30);
  plant(23, 279);
  return (
    <svg
      className="isometric"
      aria-hidden={selection ? undefined : true}
      viewBox="0 0 720 490"
    >
      <ellipse
        cx="360"
        cy="324"
        rx="276"
        ry="100"
        fill="#0c251d"
        opacity=".14"
      />
      {box(0, 0, -18, 320, 320, 18, white)}
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i}>
          {box(0, i * 20, 0, 320, 19.5, 0.4, [
            i % 2 ? "#f5e9d4" : "#faf0dd",
            "#dfd4bb",
            "#dfd4bb",
          ])}
        </g>
      ))}
      {box(-8, -8, 0, 8, 328, 122, white)}
      {box(0, -8, 0, 320, 8, 122, white)}
      {[24, 92, 160, 228].map((y) => (
        <g key={y}>
          {box(0, y, 28, 3, 58, 79, ["#a3c6b7", "#90b4b1", "#abd7d1"])}
          {box(3, y + 3, 31, 2, 51, 72, ["#fff", "#a7d2ca", "#dff7f2"])}
          {box(5, y + 26, 28, 3, 3, 79, white)}
          {box(5, y, 28, 7, 58, 4, wood)}
        </g>
      ))}
      {box(68, 0, 34, 184, 6, 78, ink)}
      {box(73, 6, 39, 174, 1, 68, ["#fff", "#306858", "#fff"])}
      <g transform="matrix(1 .47 0 1 459 115)">
        <path
          d="M0 26V9L8 4V26ZM12 26V0L20 -5V26ZM24 26V6L32 1V26Z"
          fill="#d8e8b4"
        />
        <text
          x="43"
          y="21"
          direction="ltr"
          fontFamily="Arial"
          fontSize="18"
          fontWeight="bold"
          letterSpacing="3"
          fill="white"
        >
          KAVIN
        </text>
      </g>
      {objects
        .sort((a, b) => a.depth - b.depth)
        .map(({ node }, i) => (
          <g key={i}>{node}</g>
        ))}
      {labels}
    </svg>
  );
}
