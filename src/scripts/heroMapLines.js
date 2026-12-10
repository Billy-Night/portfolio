// The contour lines of the homepage hero's map (src/components/home/HomeHeroV2.astro),
// for the two scripts that animate them: heroIntro.js draws them when the page
// opens, and heroMapMotion.js lets the mouse pull them.

// Where the contours are in the map: each is a path of its own, in one of two
// groups, .minor (the fine ones) and .major (the heavier ones)
export const CONTOURS = ".minor path, .major path";

/**
 * Reads the points of a path made of straight lines only (the commands M and
 * L, in capitals or not), cutting its long segments into short ones.
 * @param {string} d the path's "d" attribute
 * @param {number} maxSegment the longest a segment is left, in the drawing's units
 * @returns {number[][] | null} one list of x, y, x, y... per line (a path can
 *   hold several: each M starts one), or null if the path holds anything else,
 *   such as a curve
 */
export function readLines(d, maxSegment) {
  const tokens = d.match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? [];
  /** @type {number[][]} */
  const lines = [];
  /** @type {number[]} */
  let line = [];
  let command = "";
  let x = 0;
  let y = 0;

  for (let i = 0; i < tokens.length;) {
    if (/[a-z]/i.test(tokens[i])) {
      command = tokens[i++];
      if (!"MmLl".includes(command)) return null;
      continue;
    }
    // A small letter means the numbers are counted from the point before
    const relative = command === "m" || command === "l";
    const nextX = Number(tokens[i++]) + (relative ? x : 0);
    const nextY = Number(tokens[i++]) + (relative ? y : 0);
    if (Number.isNaN(nextX) || Number.isNaN(nextY)) return null;

    if (command === "M" || command === "m") {
      // A new line starts here. Any further numbers after an M are points of that line.
      line = [nextX, nextY];
      lines.push(line);
      command = relative ? "l" : "L";
    } else {
      const pieces = Math.max(1, Math.ceil(Math.hypot(nextX - x, nextY - y) / maxSegment));
      for (let piece = 1; piece <= pieces; piece++) {
        line.push(x + ((nextX - x) * piece) / pieces, y + ((nextY - y) * piece) / pieces);
      }
    }
    x = nextX;
    y = nextY;
  }
  return lines;
}
