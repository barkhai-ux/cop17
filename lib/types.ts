export type ShapeRect = {
  kind: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  rx?: number;
};

export type ShapeCircle = {
  kind: "circle";
  cx: number;
  cy: number;
  r: number;
};

export type Shape = ShapeRect | ShapeCircle;

/** Visual treatment of a venue on the printed map. */
export type VenueStyle = "zone" | "white" | "amber";

export type Venue = {
  /** Marker number on the map, 1–15. */
  id: number;
  slug: string;
  name: string;
  nameMn: string;
  /** Short label drawn inside the shape, e.g. "Zone C". */
  mapLabel?: string;
  /** Room range served by this venue, e.g. "MET 1 – MET 10". */
  rooms?: string;
  /** Extra descriptive line shown in the legend. */
  note?: string;
  style: VenueStyle;
  color: string;
  shape: Shape;
  capacity?: number;
};
