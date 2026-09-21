declare module "jsts/org/locationtech/jts/io/GeoJSONReader.js" {
  export default class GeoJSONReader {
    read(value: unknown): unknown;
  }
}
declare module "jsts/org/locationtech/jts/io/GeoJSONWriter.js" {
  export default class GeoJSONWriter {
    write(value: unknown): unknown;
  }
}
declare module "jsts/org/locationtech/jts/operation/union/UnaryUnionOp.js" {
  export default class UnaryUnionOp {
    static union(value: unknown): unknown;
  }
}
declare module "jsts/org/locationtech/jts/operation/polygonize/Polygonizer.js" {
  export default class Polygonizer {
    add(value: unknown): void;
    getPolygons(): { toArray(): unknown[] };
  }
}
declare module "jsts/org/locationtech/jts/operation/valid/IsValidOp.js" {
  export default class IsValidOp {
    static isValid(value: unknown): boolean;
  }
}
declare module "jsts/org/locationtech/jts/operation/overlay/OverlayOp.js" {
  export default class OverlayOp {
    static intersection(a: unknown, b: unknown): { isEmpty(): boolean };
  }
}
