// The homepage hero's opening animation (src/components/home/HomeHeroV2.astro),
// played once when the page opens:
// 1. the title is uncovered from its bottom edge up to its top, in one
//    movement. The letters themselves do not move;
// 2. the map's contour lines are drawn, out from Capbreton: each line starts
//    at its nearest point to Capbreton and grows from there in both
//    directions, and the further a line is from Capbreton, the later it starts;
// 3. the label of Capbreton, on the map, fades in.
//
// How it works. The component's styles keep the title, the contours and the
// label hidden from the start (see "hero-title-wait" and "hero-map-wait"
// there), so they are never seen and then hidden again. They do so only for
// visitors who get the animation: scripts switched on, and no request to
// reduce motion. This file loads GSAP and waits for the title's font, then
// swaps those covers for the animation. If it never gets that far, the covers
// end by themselves after a few seconds and everything simply shows.
//
// The title's cover and its reveal are both a "clip-path": a box outside which
// nothing of the title is drawn. inset(100% 0% 0% 0%) moves the box's top edge
// all the way down to the bottom, so nothing shows. inset(0% 0% 0% 0%) is the
// whole title.
//
// The contours are drawn by GSAP's DrawSVG plugin. Its "drawSVG" value is the
// part of a line that shows, given as two places along it: "0% 100%" is the
// whole line, and "40% 40%" is nothing, two fifths of the way along. Going
// from the second to the first draws the line from that place out to both of
// its ends.

import { CONTOURS, readLines } from "./heroMapLines.js";

// The settings. Times are in seconds. The eases are shown at https://gsap.com/docs/v3/Eases

// How long the title's reveal takes
const TITLE_DURATION = 1.2;
// How it speeds up and slows down: this one starts fast and eases to a stop
const TITLE_EASE = "power3.out";
// How fast the drawing spreads out from Capbreton, in the map's units per
// second (the map is 1920 units wide): a line whose nearest point is this far
// from Capbreton starts one second after the first
const LINES_SPREAD = 700;
// How fast each line is drawn along its own length, in units per second...
const LINE_SPEED = 3000;
// ...but no line takes less time than this, or more than the next one
const LINE_MIN_DURATION = 0.6;
const LINE_MAX_DURATION = 3;
const LINE_EASE = "power2.out";
// When the label starts to fade in, counted from the start of the title's reveal
const LABEL_START = 0.6;
// How long it takes
const LABEL_DURATION = 0.6;
const LABEL_EASE = "power1.out";

const title = document.querySelector(".hero__title");
const map = document.querySelector(".hero__map");
// The two groups of contours, which the styles keep hidden, and the contours themselves
const contourGroups = [...(map?.querySelectorAll(".minor, .major") ?? [])];
const contours = [...(map?.querySelectorAll(CONTOURS) ?? [])];
// Capbreton on the map: the group that holds its label is placed on it
const capbreton = map?.querySelector(".capbreton");
const label = map?.querySelector(".capbreton__label");

/**
 * Where a contour's drawing starts: its nearest point to a place on the map.
 * @param {Element} contour a path of the map
 * @param {number} x the place, in the map's units
 * @param {number} y
 * @returns {{ distance: number, along: number, longerSide: number } | null}
 *   how far that point is from the place, how far along the line it is (0 at
 *   the line's start, 1 at its end) and the length of the longer of the two
 *   parts it cuts the line into. Nothing for a path that is not one line of
 *   straight segments.
 */
function nearestPoint(contour, x, y) {
  // Cut into short segments, so that the nearest point can be in the middle of a long one
  const points = readLines(contour.getAttribute("d") ?? "", 12)?.[0];
  if (!points || points.length < 4) return null;

  let length = 0;
  let distance = Infinity;
  let lengthThere = 0;
  for (let i = 0; i < points.length; i += 2) {
    if (i) length += Math.hypot(points[i] - points[i - 2], points[i + 1] - points[i - 1]);
    const fromPlace = Math.hypot(points[i] - x, points[i + 1] - y);
    if (fromPlace < distance) {
      distance = fromPlace;
      lengthThere = length;
    }
  }
  return {
    distance,
    along: lengthThere / length,
    longerSide: Math.max(lengthThere, length - lengthThere),
  };
}

/**
 * The cover the styles have put on an element, or nothing: it is not there for
 * visitors with reduced motion, and no longer there once it has ended.
 * @param {Element | null} element
 * @param {string} name the name of the cover's animation in the styles
 */
const findCover = (element, name) =>
  element
    ?.getAnimations()
    .find((animation) => animation instanceof CSSAnimation && animation.animationName === name);

if (title instanceof HTMLElement && findCover(title, "hero-title-wait")) {
  // The title's own font, the first in its list. The title stays invisible
  // while that font loads (src/styles/02-fonts.css), so the reveal waits for
  // it. If the font fails, the reveal goes ahead with the stand-in font.
  const titleFont = getComputedStyle(title).fontFamily.split(",")[0];
  const fontLoaded = document.fonts.load(`1em ${titleFont}`).catch(() => {});

  Promise.all([import("gsap"), import("gsap/DrawSVGPlugin"), fontLoaded])
    .then(([{ gsap }, { DrawSVGPlugin }]) => {
      const titleCover = findCover(title, "hero-title-wait");
      // Too late: the covers have ended and everything is already showing
      if (!titleCover) return;

      gsap.registerPlugin(DrawSVGPlugin);

      // Each step is a fromTo: it puts its element in its starting state, so
      // removing the cover on the line after shows nothing. "lazy: false"
      // makes GSAP do that here and now: left to itself, it would wait for the
      // next frame, and the element would be without a cover or a starting
      // state until then. At the end GSAP removes what it set, and the
      // element is left exactly as the styles describe it.
      const intro = gsap.timeline({ defaults: { lazy: false } });

      intro.fromTo(
        title,
        { clipPath: "inset(100% 0% 0% 0%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: TITLE_DURATION,
          ease: TITLE_EASE,
          clearProps: "clipPath",
        },
      );
      titleCover.cancel();

      // The contours. The covers are on their two groups.
      const contourCovers = contourGroups.flatMap(
        (group) => findCover(group, "hero-map-wait") ?? [],
      );
      if (contourCovers.length) {
        // Where Capbreton is, in the map's units: how far its group is moved across and down
        const place =
          capbreton instanceof SVGGraphicsElement && capbreton.transform.baseVal.consolidate();
        const x = place ? place.matrix.e : 0;
        const y = place ? place.matrix.f : 0;

        for (const contour of contours) {
          const start = nearestPoint(contour, x, y);
          if (!start) continue;
          const there = `${start.along * 100}%`;
          intro.fromTo(
            contour,
            // A line that has not started shows nothing, but the round end of
            // its line would still show as a dot: until it starts, it is hidden
            { drawSVG: `${there} ${there}`, visibility: "hidden" },
            {
              drawSVG: "0% 100%",
              visibility: "inherit",
              duration: gsap.utils.clamp(
                LINE_MIN_DURATION,
                LINE_MAX_DURATION,
                start.longerSide / LINE_SPEED,
              ),
              ease: LINE_EASE,
              // The clean-up is done here and not with clearProps, as for the
              // title: DrawSVG writes the line's dashes once more after
              // clearProps has run. Left on, they would open gaps in the line
              // when the mouse stretches it (heroMapMotion.js).
              onComplete: () =>
                gsap.set(contour, { clearProps: "strokeDasharray,strokeDashoffset,visibility" }),
            },
            // Where the step goes in the timeline: this many seconds after its start
            start.distance / LINES_SPREAD,
          );
        }
        contourCovers.forEach((cover) => cover.cancel());
      }

      const labelCover = findCover(label, "hero-map-wait");
      if (label && labelCover) {
        // autoAlpha is the label's opacity, and at 0 GSAP hides it altogether
        intro.fromTo(
          label,
          { autoAlpha: 0 },
          {
            autoAlpha: 1,
            duration: LABEL_DURATION,
            ease: LABEL_EASE,
            clearProps: "opacity,visibility",
          },
          // Where the step goes in the timeline: this many seconds after its start
          LABEL_START,
        );
        labelCover.cancel();
      }
    })
    // Without GSAP the covers end by themselves and everything shows
    .catch((error) => console.error(error));
}
