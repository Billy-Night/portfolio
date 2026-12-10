// The pull on the homepage hero's map: as the mouse passes over the contour
// lines, it drags the ones near it along, and they spring back once it has
// moved on. Only the contours (.minor and .major) move. The land is never
// touched. heroMap.js loads this file, after the page.
//
// How it works. Each contour is a chain of points joined by straight segments.
// On every frame, the points near the mouse are moved by a share of the
// distance the mouse has just travelled: a full share right under it, none at
// the edge of its reach. Every point that is out of place is also pulled back
// to where it belongs, as if on a spring, so it overshoots a little and
// settles. The lines are then drawn again through the moved points.
//
// GSAP does three things here: it smooths the mouse's position (quickTo), so a
// fast flick still drags every line on its way; it runs the frames (ticker);
// and it switches the whole effect on and off with the kind of device and the
// reduced motion setting (matchMedia). The points themselves are moved by the
// few sums in drawFrame, not by one GSAP animation each: there are about
// 15,000 of them.

import { gsap } from "gsap";

// The settings. Distances are in the drawing's own units: the map is 1920 wide
// and 1080 high (see mapRight and mapBottom in HomeHeroV2.astro).

// How far from the mouse a line is caught
const REACH = 110;
// How much of the mouse's movement a point right under it follows: 1 is all of it
const PULL = 0.7;
// The furthest a point can be dragged from its place
const MAX_STRETCH = 45;
// How hard a point is pulled back to its place: higher is a faster, tighter return
const SPRING = 80;
// How quickly the wobble dies out: lower lets the lines swing for longer
const DAMPING = 4.5;
// How long the pull takes to catch up with the mouse, in seconds
const FOLLOW = 0.3;
// The drawing's long straight segments are cut into pieces no longer than
// this, so that a line bends in a curve and not at a few corners
const MAX_SEGMENT = 12;
// A point this close to its place, and this slow (in units per second), is put back and left alone
const AT_REST = 0.05;
const AT_REST_SPEED = 0.5;

/**
 * One contour: a single unbroken line.
 * @typedef {object} Line
 * @property {Float32Array} home where each point belongs: x, y, x, y...
 * @property {Float32Array} offset how far each point is from there now
 * @property {Float32Array} speed how fast each point is moving
 * @property {number} minX the box around the line, to tell quickly whether the mouse is near it
 * @property {number} minY
 * @property {number} maxX
 * @property {number} maxY
 * @property {boolean} moving whether any of its points is out of place
 * @property {string} d the line as path data, as last drawn
 */

/**
 * Reads the points of a path made of straight lines only (the commands M and
 * L, in capitals or not), cutting its long segments into short ones.
 * @param {string} d the path's "d" attribute
 * @returns {number[][] | null} one list of x, y, x, y... per line, or null if
 *   the path holds anything else, such as a curve
 */
function readLines(d) {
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
      const pieces = Math.max(1, Math.ceil(Math.hypot(nextX - x, nextY - y) / MAX_SEGMENT));
      for (let piece = 1; piece <= pieces; piece++) {
        line.push(x + ((nextX - x) * piece) / pieces, y + ((nextY - y) * piece) / pieces);
      }
    }
    x = nextX;
    y = nextY;
  }
  return lines;
}

/**
 * Writes a line as path data, through its points where they are now.
 * @param {Float32Array} home
 * @param {Float32Array} offset
 */
function writeLine(home, offset) {
  let d = "M";
  for (let i = 0; i < home.length; i++) {
    // One decimal place is finer than a screen can show
    d += (i ? " " : "") + Math.round((home[i] + offset[i]) * 10) / 10;
  }
  return d;
}

/**
 * @param {SVGSVGElement} map the hero's map
 * @param {string} mediaQuery when the effect is on: a mouse, and no reduced motion
 */
export function initHeroMapMotion(map, mediaQuery) {
  // Switched on while the query matches, and undone (by the function returned
  // at the end) if it stops matching: for example when reduced motion is
  // turned on while the page is open.
  gsap.matchMedia().add(mediaQuery, () => {
    // The contours, each path split into its separate lines. A path that is
    // not made of straight lines only is left out, and stays still.
    const paths = [...map.querySelectorAll(".minor, .major")].flatMap((element) => {
      const original = element.getAttribute("d") ?? "";
      const lines = readLines(original);
      if (!lines) return [];
      return {
        element,
        original,
        lines: lines.map((points) => {
          const home = Float32Array.from(points);
          const offset = new Float32Array(home.length);
          /** @type {Line} */
          const line = {
            home,
            offset,
            speed: new Float32Array(home.length),
            minX: Infinity,
            minY: Infinity,
            maxX: -Infinity,
            maxY: -Infinity,
            moving: false,
            d: writeLine(home, offset),
          };
          for (let i = 0; i < home.length; i += 2) {
            line.minX = Math.min(line.minX, home[i]);
            line.maxX = Math.max(line.maxX, home[i]);
            line.minY = Math.min(line.minY, home[i + 1]);
            line.maxY = Math.max(line.maxY, home[i + 1]);
          }
          return line;
        }),
      };
    });

    // Where the mouse is on the screen, and where the pull is: the pull
    // follows the mouse, a little behind, and it is what drags the lines.
    const mouse = { x: 0, y: 0 };
    const pull = { x: 0, y: 0 };
    const pullXTo = gsap.quickTo(pull, "x", { duration: FOLLOW, ease: "power3" });
    const pullYTo = gsap.quickTo(pull, "y", { duration: FOLLOW, ease: "power3" });
    // Where the pull was on the frame before
    let lastX = 0;
    let lastY = 0;
    // False until the mouse's position is known, and again once it is lost:
    // the next movement then starts a new pull where the mouse is, instead of
    // dragging every line between the old place and the new one.
    let following = false;
    // Whether the map is on screen
    let visible = false;
    // Whether drawFrame is running: it stops when everything is back in place
    let running = false;

    /**
     * One frame: moves the points and draws the lines that have changed.
     * @param {number} _time
     * @param {number} sinceLastFrame in milliseconds
     */
    const drawFrame = (_time, sinceLastFrame) => {
      // After a long gap, such as a return to the tab, the frame counts as a
      // short one, so the springs do not leap
      const dt = Math.min(sinceLastFrame, 34) / 1000;
      const slowdown = Math.exp(-DAMPING * dt);

      // From a place on the screen to a place on the drawing, at its present
      // size and scroll position. Missing while the map is not displayed.
      const toDrawing = map.getScreenCTM()?.inverse();
      let mouseX = 0;
      let mouseY = 0;
      let moveX = 0;
      let moveY = 0;
      if (toDrawing && following) {
        mouseX = toDrawing.a * pull.x + toDrawing.c * pull.y + toDrawing.e;
        mouseY = toDrawing.b * pull.x + toDrawing.d * pull.y + toDrawing.f;
        // How far the pull has travelled since the last frame, in the drawing's units
        moveX = toDrawing.a * (pull.x - lastX) + toDrawing.c * (pull.y - lastY);
        moveY = toDrawing.b * (pull.x - lastX) + toDrawing.d * (pull.y - lastY);
      }
      lastX = pull.x;
      lastY = pull.y;
      const pulling = moveX !== 0 || moveY !== 0;
      let anyMoving = false;

      for (const path of paths) {
        let changed = false;
        for (const line of path.lines) {
          const near =
            pulling &&
            mouseX > line.minX - REACH &&
            mouseX < line.maxX + REACH &&
            mouseY > line.minY - REACH &&
            mouseY < line.maxY + REACH;
          // A line at rest and out of reach costs nothing
          if (!near && !line.moving) continue;

          const { home, offset, speed } = line;
          let moving = false;
          for (let i = 0; i < home.length; i += 2) {
            let offsetX = offset[i];
            let offsetY = offset[i + 1];
            let speedX = speed[i];
            let speedY = speed[i + 1];

            if (near) {
              const distanceX = home[i] - mouseX;
              const distanceY = home[i + 1] - mouseY;
              // 0 under the mouse, 1 at the edge of its reach
              const far = (distanceX * distanceX + distanceY * distanceY) / (REACH * REACH);
              if (far < 1) {
                // The share of the movement this point follows: it falls away smoothly towards the edge
                const share = PULL * (1 - far) * (1 - far);
                offsetX += moveX * share;
                offsetY += moveY * share;
                const stretch = Math.hypot(offsetX, offsetY);
                if (stretch > MAX_STRETCH) {
                  offsetX *= MAX_STRETCH / stretch;
                  offsetY *= MAX_STRETCH / stretch;
                }
              }
            }

            if (offsetX !== 0 || offsetY !== 0 || speedX !== 0 || speedY !== 0) {
              // The spring: the further out of place, the harder the pull back
              speedX = (speedX - offsetX * SPRING * dt) * slowdown;
              speedY = (speedY - offsetY * SPRING * dt) * slowdown;
              offsetX += speedX * dt;
              offsetY += speedY * dt;
              if (
                Math.abs(offsetX) < AT_REST &&
                Math.abs(offsetY) < AT_REST &&
                Math.abs(speedX) < AT_REST_SPEED &&
                Math.abs(speedY) < AT_REST_SPEED
              ) {
                offsetX = offsetY = speedX = speedY = 0;
              } else {
                moving = true;
              }
            }

            offset[i] = offsetX;
            offset[i + 1] = offsetY;
            speed[i] = speedX;
            speed[i + 1] = speedY;
          }

          line.moving = moving;
          line.d = writeLine(home, offset);
          changed = true;
          anyMoving ||= moving;
        }
        if (changed) path.element.setAttribute("d", path.lines.map((line) => line.d).join(""));
      }

      // Everything is back in place and the pull has caught up with the mouse:
      // nothing more to do until the mouse moves again
      if (!anyMoving && pull.x === mouse.x && pull.y === mouse.y) {
        gsap.ticker.remove(drawFrame);
        running = false;
      }
    };

    /** @param {PointerEvent} event */
    const onPointerMove = (event) => {
      // A touch or a pen on a computer that also has a mouse does not pull
      if (event.pointerType !== "mouse" || !visible) return;
      mouse.x = event.clientX;
      mouse.y = event.clientY;
      if (following) {
        pullXTo(mouse.x);
        pullYTo(mouse.y);
      } else {
        // The second value is where the pull starts from: here, where it is going
        pullXTo(mouse.x, mouse.x);
        pullYTo(mouse.y, mouse.y);
        pull.x = lastX = mouse.x;
        pull.y = lastY = mouse.y;
        following = true;
      }
      if (!running) {
        gsap.ticker.add(drawFrame);
        running = true;
      }
    };
    const onPointerLeave = () => {
      following = false;
    };

    // The mouse is followed over the whole window, not the map alone: the
    // title and the header lie on top of the map, and the lines move under
    // them too. Nothing is done while the map is scrolled off screen.
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) following = false;
    });
    visibility.observe(map);

    // Undoes all of the above, and puts the lines back as they were written
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      visibility.disconnect();
      gsap.ticker.remove(drawFrame);
      paths.forEach((path) => path.element.setAttribute("d", path.original));
    };
  });
}
