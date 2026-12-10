// The reveal of the homepage hero's title (src/components/home/HomeHeroV2.astro):
// when the page opens, the title is uncovered from its bottom edge up to its
// top, in one movement. The letters themselves do not move.
//
// How it works. The component's styles keep the title covered from the start
// (see "hero-title-wait" there), so it is never seen and then hidden again.
// They do so only for visitors who get the reveal: scripts switched on, and no
// request to reduce motion. This file loads GSAP and waits for the title's
// font, then swaps the cover for the animation. If it never gets that far, the
// cover ends by itself after a few seconds and the title simply shows.
//
// The cover and the reveal are both a "clip-path": a box outside which nothing
// of the title is drawn. inset(100% 0% 0% 0%) moves the box's top edge all the
// way down to the bottom, so nothing shows. inset(0% 0% 0% 0%) is the whole title.

// The settings.

// How long the reveal takes, in seconds
const DURATION = 1.7;
// How it speeds up and slows down: this one starts fast and eases to a stop.
// The others are shown at https://gsap.com/docs/v3/Eases
const EASE = "power5.out";

const title = document.querySelector(".hero__title");

// The cover the styles have put on the title, or nothing: it is not there for
// visitors with reduced motion, and no longer there once it has ended
const findCover = () =>
  title
    ?.getAnimations()
    .find(
      (animation) =>
        animation instanceof CSSAnimation && animation.animationName === "hero-title-wait",
    );

if (title instanceof HTMLElement && findCover()) {
  // The title's own font, the first in its list. The title stays invisible
  // while that font loads (src/styles/02-fonts.css), so the reveal waits for
  // it. If the font fails, the reveal goes ahead with the stand-in font.
  const titleFont = getComputedStyle(title).fontFamily.split(",")[0];
  const fontLoaded = document.fonts.load(`1em ${titleFont}`).catch(() => {});

  Promise.all([import("gsap"), fontLoaded])
    .then(([{ gsap }]) => {
      const cover = findCover();
      // Too late: the cover has ended and the title is already showing
      if (!cover) return;

      // fromTo puts the title in its starting state, so removing the cover on
      // the line after shows nothing. "lazy: false" makes GSAP do that here
      // and now: left to itself, it would wait for the next frame, and the
      // title would be without a cover or a starting state until then.
      // At the end GSAP removes what it set (clearProps), and the title is
      // left exactly as the styles describe it.
      gsap.fromTo(
        title,
        { clipPath: "inset(100% 0% 0% 0%)" },
        {
          clipPath: "inset(0% 0% 0% 0%)",
          duration: DURATION,
          ease: EASE,
          lazy: false,
          clearProps: "clipPath",
        },
      );
      cover.cancel();
    })
    // Without GSAP the cover ends by itself and the title shows
    .catch((error) => console.error(error));
}
