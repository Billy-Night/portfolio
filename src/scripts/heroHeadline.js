// The typed line of the homepage hero (src/components/home/HomeHeroV2.astro):
// a line that is typed out one character at a time, behind a cursor, and
// changes. When the page opens the first line is typed out in full. After a
// moment its ending is deleted, back to its start (the words every line
// begins with), and the next line's ending is typed in its place, and so on,
// round and round.
// Not for visitors with reduced motion: they see the first line, whole and
// still, as it is written in the page. So does a visitor without scripts.
//
// How it works. The page holds the first line in full. The component's
// styles keep it hidden from the start (see "hero-headline-wait" there), for
// visitors who get the animation, so it is never seen whole and then typed.
// This file waits for the line's font, empties the line, removes that cover
// and starts typing. If it never gets that far, the cover ends by itself
// after a few seconds and the first line simply shows.
// A line is typed, and deleted, by writing a longer or a shorter piece of it
// into the page each time. The line is in two parts in the page, its start
// and its ending, because on a phone the two are one above the other: each
// piece is shared out between them.

// The settings. Times are in milliseconds.

// How long after the font is ready the typing starts
const START = 300;
// The time each character takes to type, and to delete
const TYPE = 70;
const DELETE = 40;
// How long a finished line stays before its end is deleted
const HOLD = 2200;
// How long the start stands alone before the next line's ending is typed
const PAUSE = 350;

// No request to reduce motion
const motionAllowed = window.matchMedia("(prefers-reduced-motion: no-preference)");

const typed = document.querySelector(".hero__headline-typed");
// The two parts of the line: the start, with the space that follows it, and the ending
const start = typed?.querySelector(".hero__headline-start");
const ending = typed?.querySelector(".hero__headline-ending");

/** @param {number} time in milliseconds */
const sleep = (time) => new Promise((resolve) => setTimeout(resolve, time));

if (
  typed instanceof HTMLElement &&
  start instanceof HTMLElement &&
  ending instanceof HTMLElement &&
  motionAllowed.matches
) {
  // The lines, in the order they are shown, and how many characters at the
  // start of each are never deleted: the start and the space after it. Both
  // are written in the page.
  /** @type {string[]} */
  const lines = JSON.parse(typed.dataset.phrases ?? "[]");
  const keep = Number(typed.dataset.keep ?? 0);

  // Set when reduced motion is turned on while the page is open: the typing stops for good
  let stopped = false;

  // Whether the line is on the screen: the typing waits while it is not, so
  // nothing changes in the page for a visitor who has scrolled on. The line's
  // paragraph is watched, not the typed text itself, which has no size while
  // it is empty.
  let onScreen = true;
  /** @type {(() => void) | null} */
  let whenBack = null;
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen && whenBack) {
      whenBack();
      whenBack = null;
    }
  }).observe(typed.closest(".hero__headline") ?? typed);
  const backOnScreen = () =>
    onScreen ? Promise.resolve() : new Promise((resolve) => (whenBack = () => resolve(undefined)));

  // The cursor: steady while a line is typed or deleted, blinking while it
  // waits. It is on the part that is being written: the start until it is
  // complete, the ending from then on.
  /** @type {"steady" | "blink"} */
  let cursor = "steady";

  /**
   * Writes a piece of a line into the page, with the cursor after it.
   * @param {string} line
   * @param {number} length how many of its characters show
   */
  function show(line, length) {
    start.textContent = line.slice(0, Math.min(length, keep));
    ending.textContent = line.slice(keep, length);
    const [withCursor, without] = length < keep ? [start, ending] : [ending, start];
    withCursor.dataset.cursor = cursor;
    delete without.dataset.cursor;
  }

  /**
   * Types or deletes: writes a line into the page piece by piece, from one length to another.
   * @param {string} line
   * @param {number} from how many of its characters show at the start
   * @param {number} to how many at the end
   * @param {number} time for each character
   */
  async function write(line, from, to, time) {
    cursor = "steady";
    const step = to > from ? 1 : -1;
    for (let length = from; length !== to && !stopped;) {
      length += step;
      show(line, length);
      await sleep(time);
    }
  }

  /**
   * Leaves a piece of a line as it is for a while, with the cursor blinking.
   * @param {string} line
   * @param {number} length how many of its characters show
   * @param {number} time
   */
  async function wait(line, length, time) {
    cursor = "blink";
    show(line, length);
    await sleep(time);
  }

  /** @param {boolean} firstIsTyped whether the first line is already showing in full */
  async function run(firstIsTyped) {
    if (!firstIsTyped) {
      await sleep(START);
      if (stopped) return;
      await write(lines[0], 0, lines[0].length, TYPE);
    }
    for (let i = 0; !stopped; i = (i + 1) % lines.length) {
      await wait(lines[i], lines[i].length, HOLD);
      await backOnScreen();
      if (stopped) return;
      await write(lines[i], lines[i].length, keep, DELETE);
      if (stopped) return;
      await wait(lines[i], keep, PAUSE);
      if (stopped) return;
      const next = lines[(i + 1) % lines.length];
      await write(next, keep, next.length, TYPE);
    }
  }

  // The line's own font, the first in its list. The line stays invisible
  // while that font loads (src/styles/02-fonts.css), so the typing waits for
  // it. If the font fails, the typing goes ahead with the stand-in font.
  const font = getComputedStyle(typed).fontFamily.split(",")[0];
  document.fonts
    .load(`1em ${font}`)
    .catch(() => {})
    .then(() => {
      if (lines.length < 2 || stopped) return;
      // The cover the styles have put on the line. If it has already ended,
      // the first line is showing in full: the typing starts from there.
      const cover = typed
        .getAnimations()
        .find(
          (animation) =>
            animation instanceof CSSAnimation && animation.animationName === "hero-headline-wait",
        );
      if (cover) {
        show(lines[0], 0);
        cover.cancel();
      }
      run(!cover);
    });

  // Reduced motion turned on while the page is open: the typing stops, and
  // the first line shows, whole, without a cursor
  motionAllowed.addEventListener("change", () => {
    if (motionAllowed.matches || !lines.length) return;
    stopped = true;
    show(lines[0], lines[0].length);
    delete start.dataset.cursor;
    delete ending.dataset.cursor;
  });
}
