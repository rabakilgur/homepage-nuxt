/** Returns a number from 0 to 1 for up to three whole numbers, always the same one for the same numbers. */
export function seededRandom(a: number, b = 0, c = 0): number {
  let hash =
    (Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 1442695041) + 974634777) | 0;
  hash = Math.imul(hash ^ (hash >>> 15), 2246822519);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489917);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}
