/**
 * Hand-kept corrections to how OpenHistoricalMap classifies Dependencies.
 * Adding an id to any of these lists changes the next build.
 */

/**
 * Dependencies OHM leaves without a protectorate, colony or mandate
 * border_type: Spain's North African Dependencies.
 */
export const LISTED_DEPENDENCIES: ReadonlySet<number> = new Set([
  2860422, // Spanish protectorate in Morocco
  2860428, // Saguia el-Hamra
  2860429, // Colony of the Rio de Oro
  2964463, // Territory of Ifni
]);

/** Relations OHM tags as Dependencies that are really subdivisions of one. */
export const NOT_DEPENDENCIES: ReadonlySet<number> = new Set([
  2870652, // Northern Inspectorate of Greenland, inside the Greenland colony
]);

/**
 * Controllers for Dependencies that their controller's borders do not
 * contain, where the build would find none or a neighbour instead.
 */
export const LISTED_CONTROLLERS: ReadonlyMap<number, string> = new Map([
  // OHM draws Spain without Morocco, so the border with French Morocco wins.
  [2860422, "Spain"], // Spanish protectorate in Morocco
  // After 1944 OHM draws Denmark without Greenland.
  [2870661, "Denmark"], // Greenland, 1945 to 1953
]);
