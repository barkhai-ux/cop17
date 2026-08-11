"use client";

import { useId, useState } from "react";
import type { Language, VenueDoc } from "@/lib/program";
import {
  CONCOURSE,
  ICON_LEGEND,
  MAP_BLOCKS,
  MAP_COLOR,
  MAP_FACILITIES,
  MAP_LEGEND,
  MAP_VIEW,
  PLAZAS,
  SERVICE_BLOCKS,
  SITE_WALL,
  SITE_WALL_FOOT,
  type FacilityKind,
  type MapBlock,
} from "@/lib/site-map";

/* ------------------------------------------------------------------ *
 * Service icons. Each glyph is drawn in its own 16 × 16 box, so the same
 * definition serves the map — scaled down onto a white tile — and the icon
 * legend beneath it.
 * ------------------------------------------------------------------ */

/** The ground a glyph is cut out of — the tile it sits on, in both places. */
const TILE_BG = "#0d3a5e";

function Glyph({ kind }: { kind: FacilityKind }) {
  const ink = "currentColor";
  switch (kind) {
    case "parking":
      return (
        <text
          x="8"
          y="12.4"
          textAnchor="middle"
          fontSize="12"
          fontWeight="700"
          fill={ink}
        >
          P
        </text>
      );
    case "restroom":
      return (
        <g fill={ink}>
          <circle cx="5" cy="3.4" r="1.5" />
          <path d="M3.3 6h3.4l1 5H6.2v4H4.5v-4H2.4z" />
          <circle cx="11.2" cy="3.4" r="1.5" />
          <path d="M11.2 5.8 14 12.2h-1.5V15h-2.6v-2.8H8.4z" />
        </g>
      );
    case "shuttle":
      return (
        <g fill={ink}>
          <path d="M3 3.4h10a1.6 1.6 0 0 1 1.6 1.6v6.4a1.6 1.6 0 0 1-1.6 1.6H3a1.6 1.6 0 0 1-1.6-1.6V5A1.6 1.6 0 0 1 3 3.4Z" />
          <rect x="3" y="5.2" width="4.2" height="3.4" fill={TILE_BG} rx=".5" />
          <rect x="8.8" y="5.2" width="4.2" height="3.4" fill={TILE_BG} rx=".5" />
          <circle cx="4.6" cy="14" r="1.2" />
          <circle cx="11.4" cy="14" r="1.2" />
        </g>
      );
    case "coffee":
      return (
        <g fill={ink}>
          <path d="M2.6 6.4h8.2v3.3a3.1 3.1 0 0 1-3.1 3.1H5.7a3.1 3.1 0 0 1-3.1-3.1z" />
          <path
            d="M11 7.4h1.4a1.5 1.5 0 0 1 0 3H11z"
            fill="none"
            stroke={ink}
            strokeWidth="1.1"
          />
          <rect x="1.6" y="13.4" width="11.6" height="1.5" rx=".7" />
          <g stroke={ink} strokeWidth="1.1" strokeLinecap="round" fill="none">
            <path d="M5 4.6c-.9-.8.5-1.4-.4-2.4" />
            <path d="M8.4 4.6c-.9-.8.5-1.4-.4-2.4" />
          </g>
        </g>
      );
    case "eatery":
      return (
        <g stroke={ink} strokeWidth="1.4" strokeLinecap="round" fill="none">
          <path d="M4 1.8v5.4M6.3 1.8v5.4M5.15 7.2V14.2" />
          <path d="M11.4 14.2V1.8c1.6.8 2.2 2.4 2.2 4.2s-.6 2.8-2.2 3.1" />
        </g>
      );
    case "aid":
      return (
        <path
          d="M6.3 1.8h3.4v3.1h3.1v3.4H9.7v3.1H6.3V8.3H3.2V4.9h3.1z"
          fill={ink}
        />
      );
    case "smoking":
      return (
        <g fill={ink}>
          <rect x="1.6" y="9.6" width="9.2" height="2.8" rx=".6" />
          <rect x="11.6" y="9.6" width="1.4" height="2.8" rx=".5" />
          <rect x="13.6" y="9.6" width="1.2" height="2.8" rx=".5" />
          <g stroke={ink} strokeWidth="1.1" strokeLinecap="round" fill="none">
            <path d="M11.4 7.6c1.4-.7 1.4-2.2 0-3" />
            <path d="M13.9 7.6c1.5-1.2 1.5-3.5 0-4.7" />
          </g>
        </g>
      );
    case "reception":
      return (
        <g fill={ink}>
          <circle cx="10.6" cy="3.6" r="2" />
          <path d="M8 6.8h5.2c.9 0 1.6.7 1.6 1.6V10H6.6V8.4c0-.9.6-1.6 1.4-1.6Z" />
          <rect x="1.2" y="10.8" width="13.6" height="3.6" rx="1" />
        </g>
      );
    case "meditation":
      return (
        <g fill={ink}>
          <circle cx="8" cy="3" r="2" />
          <path d="M8 6c2 0 3.3 1.4 3.6 3.2l.3 1.8-2.6-.8h-2.6l-2.6.8.3-1.8C4.7 7.4 6 6 8 6Z" />
          <path d="M2.2 11.4h11.6c.6 0 1 .5.8 1-.4 1.3-2.8 2.2-6.6 2.2s-6.2-.9-6.6-2.2c-.2-.5.2-1 .8-1Z" />
        </g>
      );
    case "computer":
      return (
        <g fill={ink}>
          <path d="M2 2.4h12c.8 0 1.4.6 1.4 1.4v6.1c0 .8-.6 1.4-1.4 1.4H2c-.8 0-1.4-.6-1.4-1.4V3.8c0-.8.6-1.4 1.4-1.4Z" />
          <rect x="2.2" y="4" width="11.6" height="5.6" fill={TILE_BG} rx=".5" />
          <rect x="4.6" y="12.6" width="6.8" height="1.6" rx=".8" />
        </g>
      );
    case "media":
      return (
        <g fill={ink}>
          <rect x="5.6" y="1" width="4.8" height="8" rx="2.4" />
          <path
            d="M3.2 7.6a4.8 4.8 0 0 0 9.6 0"
            fill="none"
            stroke={ink}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <rect x="7.2" y="11.4" width="1.6" height="3.4" rx=".8" />
          <rect x="4.6" y="13.6" width="6.8" height="1.5" rx=".7" />
        </g>
      );
  }
}

/** A glyph on the tile it sits on out in the open, as the sheet draws them. */
function FacilityTile({
  kind,
  x,
  y,
  size = 20,
}: {
  kind: FacilityKind;
  x: number;
  y: number;
  size?: number;
}) {
  const scale = (size * 0.72) / 16;
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2})`}>
      <rect
        width={size}
        height={size}
        rx={size * 0.22}
        fill={TILE_BG}
        stroke="rgba(234,246,248,.28)"
        strokeWidth=".8"
      />
      <g
        transform={`translate(${size * 0.14} ${size * 0.14}) scale(${scale})`}
        color="#dceff3"
      >
        <Glyph kind={kind} />
      </g>
    </g>
  );
}

/* ------------------------------------------------------------------ *
 * The map itself.
 * ------------------------------------------------------------------ */

type Props = {
  /** Venue documents, joined to the drawing by marker number. */
  venues: VenueDoc[];
  /** How many sessions the programme puts in each venue. */
  counts: Map<number, number>;
  /** The venue the dashboard is filtered to, if any. */
  activeZone: number | null;
  onPick: (venueNumber: number | null) => void;
  lang: Language;
};

export function SiteMap({ venues, counts, activeZone, onPick, lang }: Props) {
  const [hovered, setHovered] = useState<number | null>(null);
  const patternId = useId();
  const plazaPatternId = useId();

  const venueByNumber = new Map(venues.map((venue) => [venue.number, venue]));

  /** The database's wording wins where it has any; the sheet's is the floor. */
  const nameOf = (number: number) => {
    const venue = venueByNumber.get(number);
    const printed = MAP_LEGEND.find((row) => row.number === number);
    if (lang === "mn") return venue?.nameMn ?? printed?.mn ?? "";
    return venue?.name ?? printed?.en ?? "";
  };

  const focus = hovered ?? activeZone;
  const focusVenue = focus !== null ? venueByNumber.get(focus) : undefined;
  const focusCount = focus !== null ? (counts.get(focus) ?? 0) : 0;

  return (
    <figure className="overflow-hidden rounded-2xl border border-cop-line/30 bg-cop-base/60 text-cop-ink">
      <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-cop-line/25 px-5 pt-4 pb-3">
        <h2 className="text-xl font-bold">General map</h2>
        <p className="text-sm text-cop-muted">Ерөнхий газрын зураг</p>
        <p className="ml-auto text-xs text-cop-muted">
          {activeZone === null
            ? "Tap a numbered block to filter the programme"
            : `Filtered to ${nameOf(activeZone)}`}
        </p>
        {activeZone !== null && (
          <button
            type="button"
            onClick={() => onPick(null)}
            className="rounded-full border border-cop-line/40 px-2.5 py-0.5 text-xs font-semibold text-cop-cyan hover:bg-cop-cyan/10"
          >
            Clear
          </button>
        )}
      </figcaption>

      <div className="px-3 pt-3">
        <svg
          viewBox={`${MAP_VIEW.x} ${MAP_VIEW.y} ${MAP_VIEW.w} ${MAP_VIEW.h}`}
          role="group"
          aria-label="COP17 venue map"
          className="w-full"
        >
          <defs>
            {/* The ornament printed over every building block, faint enough
                to read as texture rather than as a second drawing. */}
            <pattern
              id={patternId}
              width="22"
              height="22"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="22" height="22" fill="none" />
              <path
                d="M0 4h22M0 11h22M0 18h22"
                stroke="#fff"
                strokeOpacity=".05"
                strokeWidth="3"
              />
              <path d="M6 0v22M17 0v22" stroke="#fff" strokeOpacity=".035" />
            </pattern>
            <pattern
              id={plazaPatternId}
              width="26"
              height="26"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M0 0l26 26M26 0L0 26"
                stroke="#8fc7dd"
                strokeOpacity=".16"
                strokeWidth="1"
                fill="none"
              />
            </pattern>
          </defs>

          {/* Paving first, then the wall, then the buildings on top. */}
          <g>
            {PLAZAS.map((plaza, i) => (
              <g key={i}>
                <rect
                  x={plaza.x}
                  y={plaza.y}
                  width={plaza.w}
                  height={plaza.h}
                  rx={plaza.r ?? 8}
                  fill={MAP_COLOR.plaza}
                />
                <rect
                  x={plaza.x}
                  y={plaza.y}
                  width={plaza.w}
                  height={plaza.h}
                  rx={plaza.r ?? 8}
                  fill={`url(#${plazaPatternId})`}
                />
              </g>
            ))}
            <rect
              x={CONCOURSE.x}
              y={CONCOURSE.y}
              width={CONCOURSE.w}
              height={CONCOURSE.h}
              rx={CONCOURSE.r}
              fill={MAP_COLOR.plazaSoft}
            />
          </g>

          <path
            d={SITE_WALL}
            fill={MAP_COLOR.wall}
            fillRule="evenodd"
            stroke="none"
          />
          <rect
            x={SITE_WALL_FOOT.x}
            y={SITE_WALL_FOOT.y}
            width={SITE_WALL_FOOT.w}
            height={SITE_WALL_FOOT.h}
            rx={SITE_WALL_FOOT.r}
            fill={MAP_COLOR.wall}
          />

          {SERVICE_BLOCKS.map((block, i) => (
            <g key={i}>
              <rect
                x={block.x}
                y={block.y}
                width={block.w}
                height={block.h}
                rx={block.r ?? 8}
                fill={MAP_COLOR.panel}
              />
              <rect
                x={block.x}
                y={block.y}
                width={block.w}
                height={block.h}
                rx={block.r ?? 8}
                fill={`url(#${patternId})`}
              />
            </g>
          ))}

          {MAP_BLOCKS.map((block) => (
            <Block
              key={block.number}
              block={block}
              patternId={patternId}
              name={nameOf(block.number)}
              count={counts.get(block.number) ?? 0}
              active={activeZone === block.number}
              dimmed={activeZone !== null && activeZone !== block.number}
              hovered={hovered === block.number}
              onHover={setHovered}
              onPick={onPick}
            />
          ))}

          {MAP_FACILITIES.map((facility, i) => (
            <FacilityTile
              key={i}
              kind={facility.kind}
              x={facility.x}
              y={facility.y}
              size={facility.kind === "parking" ? 22 : 20}
            />
          ))}

        </svg>
      </div>

      {/* What the pointer is over, spelled out under the drawing — the SVG
          labels are small, and a marker number on its own says little. */}
      <p className="min-h-[1.75rem] px-5 pt-1 text-sm">
        {focus !== null ? (
          <>
            <span className="font-semibold">
              {focus}. {nameOf(focus)}
            </span>
            {focusVenue?.rooms && (
              <span className="text-cop-muted"> · {focusVenue.rooms}</span>
            )}
            <span className="text-cop-muted">
              {" · "}
              {focusCount === 0
                ? "no sessions"
                : `${focusCount} session${focusCount === 1 ? "" : "s"}`}
            </span>
          </>
        ) : (
          <span className="text-cop-muted/70">
            Blocks with a session count are part of today&apos;s programme.
          </span>
        )}
      </p>

      <div className="grid gap-6 px-5 py-5 lg:grid-cols-[1.45fr_1fr]">
        <section>
          <h3 className="text-sm font-bold">
            Map legend{" "}
            <span className="font-normal text-cop-muted">
              Газрын зургийн тайлбар
            </span>
          </h3>
          <ul className="mt-3 grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
            {MAP_LEGEND.map((row) => {
              const count = counts.get(row.number) ?? 0;
              const block = MAP_BLOCKS.find((b) => b.number === row.number);
              const selectable = count > 0;
              return (
                <li key={row.number}>
                  <button
                    type="button"
                    disabled={!selectable}
                    onClick={() =>
                      onPick(activeZone === row.number ? null : row.number)
                    }
                    onMouseEnter={() => setHovered(row.number)}
                    onMouseLeave={() => setHovered(null)}
                    className={`flex w-full items-start gap-2 rounded-lg px-2 py-1 text-left transition-colors ${
                      activeZone === row.number
                        ? "bg-cop-cyan/15"
                        : selectable
                          ? "hover:bg-cop-raised/40"
                          : "cursor-default"
                    }`}
                  >
                    <span
                      className="mt-[3px] grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-white"
                      style={{
                        backgroundColor: block
                          ? MAP_COLOR[block.fill]
                          : MAP_COLOR.wall,
                        color:
                          block?.fill === "amber" ? "#0d3a5e" : "#ffffff",
                      }}
                    >
                      {row.number}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[13px] leading-tight font-semibold">
                        {lang === "mn"
                          ? (venueByNumber.get(row.number)?.nameMn ?? row.mn)
                          : (venueByNumber.get(row.number)?.name ?? row.en)}
                        {count > 0 && (
                          <span className="ml-1.5 rounded-full bg-cop-raised px-1.5 text-[10px] tabular-nums">
                            {count}
                          </span>
                        )}
                      </span>
                      <span className="block text-[11px] leading-tight text-cop-muted">
                        {lang === "mn" ? row.en : row.mn}
                      </span>
                      {row.details?.map((detail, i) => (
                        <span
                          key={i}
                          className="block text-[11px] leading-tight text-cop-muted/80"
                        >
                          {lang === "mn" ? (detail.mn ?? detail.en) : detail.en}
                          {detail.rooms && (
                            <span className="text-cop-cyan"> {detail.rooms}</span>
                          )}
                        </span>
                      ))}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section>
          <h3 className="text-sm font-bold">
            Icon legend{" "}
            <span className="font-normal text-cop-muted">
              Таних тэмдгийн тайлбар
            </span>
          </h3>
          <ul className="mt-3 grid gap-x-4 gap-y-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {ICON_LEGEND.map((row) => (
              <li key={row.kind} className="flex items-start gap-2">
                <span className="mt-[2px] grid size-5 shrink-0 place-items-center rounded-md border border-cop-line/40 bg-cop-deep text-cop-cyan-soft">
                  <svg viewBox="0 0 16 16" className="size-3.5" aria-hidden>
                    <Glyph kind={row.kind} />
                  </svg>
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] leading-tight font-semibold">
                    {row.en}
                  </span>
                  <span className="block text-[11px] leading-tight text-cop-muted">
                    {row.mn}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </figure>
  );
}

/** A block's outline, drawn as whichever primitive the print used for it. */
function BlockShape({
  shape,
  ...rest
}: { shape: MapBlock["shape"] } & React.SVGProps<SVGRectElement> &
  React.SVGProps<SVGCircleElement>) {
  return shape.kind === "rect" ? (
    <rect
      x={shape.x}
      y={shape.y}
      width={shape.w}
      height={shape.h}
      rx={shape.r}
      {...rest}
    />
  ) : (
    <circle cx={shape.cx} cy={shape.cy} r={shape.r} {...rest} />
  );
}

/** Everything drawn inside a block, as one column down its middle. */
type Stack = {
  badgeR: number;
  badgeY: number;
  /** Baseline of the first English line; the rest follow at `size * 1.15`. */
  enTop: number;
  /** Baseline of the first Mongolian line. */
  mnTop: number;
  iconSize: number;
  iconY: number;
};

/**
 * Works out where the badge, the two labels and any service icons sit, given
 * only how tall the block is. Stacking them rather than placing each by hand
 * is what keeps a long Mongolian name off the marker number above it.
 */
function stackOf(block: MapBlock, size: number, sizeMn: number): Stack {
  const { shape } = block;
  const centre = shape.kind === "rect" ? shape.y + shape.h / 2 : shape.cy;
  const room = shape.kind === "rect" ? shape.h : shape.r * 2;

  const badgeR =
    shape.kind === "circle"
      ? Math.min(17, shape.r * 0.38)
      : Math.min(17, shape.h * 0.22, shape.w * 0.22);

  const iconSize = Math.min(17, room * 0.2);
  const enH = block.label.en.length * size * 1.15;
  const mnH = block.label.mn.length * sizeMn * 1.25;
  const iconH = block.icons?.length ? iconSize + 1 : 0;

  const total = badgeR * 2 + size * 0.25 + enH + (mnH ? mnH + 1 : 0) + iconH;
  const top = centre - total / 2;

  const enTop = top + badgeR * 2 + size * 0.25 + size * 0.85;
  const mnTop = enTop + (block.label.en.length - 1) * size * 1.15 + sizeMn + 1;
  return {
    badgeR,
    badgeY: top + badgeR,
    enTop,
    mnTop,
    iconSize,
    iconY:
      mnTop +
      Math.max(0, block.label.mn.length - 1) * sizeMn * 1.25 +
      1 +
      iconSize / 2,
  };
}

/** One numbered building, with its badge, its label and its session count. */
function Block({
  block,
  patternId,
  name,
  count,
  active,
  dimmed,
  hovered,
  onHover,
  onPick,
}: {
  block: MapBlock;
  patternId: string;
  name: string;
  count: number;
  active: boolean;
  dimmed: boolean;
  hovered: boolean;
  onHover: (n: number | null) => void;
  onPick: (n: number | null) => void;
}) {
  const fill = MAP_COLOR[block.fill];
  const selectable = count > 0;
  const onAmber = block.fill === "amber";
  const labelFill = onAmber ? "#123f4f" : "#ffffff";
  const labelFillMn = onAmber ? "rgba(18,63,79,.8)" : "rgba(255,255,255,.85)";

  const size = block.label.size ?? 13.5;
  const sizeMn = block.label.sizeMn ?? 9.5;
  const layout = stackOf(block, size, sizeMn);

  /* The count rides on the top-right corner of the block, inside the arc on
     the two round ones. */
  const corner =
    block.shape.kind === "rect"
      ? { x: block.shape.x + block.shape.w - 4, y: block.shape.y + 4 }
      : {
          x: block.shape.cx + block.shape.r * 0.58,
          y: block.shape.cy - block.shape.r * 0.62,
        };

  return (
    <g
      role={selectable ? "button" : undefined}
      tabIndex={selectable ? 0 : undefined}
      aria-pressed={selectable ? active : undefined}
      aria-label={
        selectable
          ? `${name}, ${count} session${count === 1 ? "" : "s"}`
          : undefined
      }
      onClick={selectable ? () => onPick(active ? null : block.number) : undefined}
      onKeyDown={
        selectable
          ? (event) => {
              if (event.key !== "Enter" && event.key !== " ") return;
              event.preventDefault();
              onPick(active ? null : block.number);
            }
          : undefined
      }
      onMouseEnter={() => onHover(block.number)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(block.number)}
      onBlur={() => onHover(null)}
      style={{
        cursor: selectable ? "pointer" : "default",
        opacity: dimmed ? 0.45 : 1,
        transition: "opacity 160ms ease",
        outline: "none",
      }}
    >
      <title>
        {block.number}. {name}
        {selectable ? ` — ${count} session${count === 1 ? "" : "s"}` : ""}
      </title>

      <BlockShape shape={block.shape} fill={fill} />
      <BlockShape shape={block.shape} fill={`url(#${patternId})`} />
      {(active || hovered) && (
        <BlockShape
          shape={block.shape}
          fill="none"
          stroke={active ? MAP_COLOR.ink : "rgba(18,63,79,.55)"}
          strokeWidth={active ? 5 : 3.5}
        />
      )}

      {/* The marker badge, as printed: white disc, dark numeral. */}
      <circle
        cx={block.badge.x}
        cy={layout.badgeY}
        r={layout.badgeR}
        fill="#f2fafb"
      />
      <text
        x={block.badge.x}
        y={layout.badgeY + layout.badgeR * 0.36}
        textAnchor="middle"
        fontSize={layout.badgeR}
        fontWeight="700"
        fill="#0d3a5e"
      >
        {block.number}
      </text>

      {block.label.en.map((line, i) => (
        <text
          key={`en-${i}`}
          x={block.label.x}
          y={layout.enTop + i * size * 1.15}
          textAnchor="middle"
          fontSize={size}
          fontWeight="700"
          fill={labelFill}
        >
          {line}
        </text>
      ))}
      {block.label.mn.map((line, i) => (
        <text
          key={`mn-${i}`}
          x={block.label.x}
          y={layout.mnTop + i * sizeMn * 1.25}
          textAnchor="middle"
          fontSize={sizeMn}
          fill={labelFillMn}
        >
          {line}
        </text>
      ))}

      {block.icons?.map((icon, i) => (
        <FacilityTile
          key={i}
          kind={icon.kind}
          x={icon.x}
          y={layout.iconY}
          size={layout.iconSize}
        />
      ))}

      {selectable && (
        <g transform={`translate(${corner.x} ${corner.y})`}>
          <rect
            x={-20}
            y={0}
            width={20}
            height={15}
            rx={7.5}
            fill="#f2fafb"
          />
          <text
            x={-10}
            y={11.4}
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#0d3a5e"
          >
            {count}
          </text>
        </g>
      )}
    </g>
  );
}
