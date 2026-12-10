// The homepage hero's map (src/components/home/HomeHeroV2.astro): loads the
// animation that pulls its contour lines along with the mouse.
// The animation needs GSAP, which is large, so it is in its own file,
// heroMapMotion.js, loaded after the page. It is only for a mouse, and not for
// visitors with reduced motion: for everyone else nothing is loaded and the
// map stays still.

const map = document.querySelector(".hero__map");

// A mouse (a pointer that can hover and point precisely), and no request to reduce motion
const MOUSE_WITH_MOTION =
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

if (map instanceof SVGSVGElement && window.matchMedia(MOUSE_WITH_MOTION).matches) {
  const loadMotion = () => {
    import("./heroMapMotion.js")
      .then(({ initHeroMapMotion }) => initHeroMapMotion(map, MOUSE_WITH_MOTION))
      // Without it the map is simply still
      .catch((error) => console.error(error));
  };

  // Once the page has finished loading and the browser has a quiet moment, so
  // it never competes with the page's own content
  const loadMotionWhenIdle = () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(loadMotion, { timeout: 3000 });
    else setTimeout(loadMotion, 1500);
  };
  if (document.readyState === "complete") loadMotionWhenIdle();
  else window.addEventListener("load", loadMotionWhenIdle, { once: true });
}
