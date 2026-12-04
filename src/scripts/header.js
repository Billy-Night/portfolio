// Header: the full-screen menu and its button, the language switch, and the smaller header after scrolling.
// Used by src/components/Header.astro.

// The animations (the icon and logo morphs, the hover effects, the menu letters)
// need GSAP, which is large. They are in headerMotion.js, loaded after the page
// or when the visitor first reaches for the header (see the end of this file).
// Everything here works without it.

const header = document.querySelector(".header");
const navHeight = header.getBoundingClientRect().height;
const bar = header.querySelector(".nav__list-full");
const menuBtn = header.querySelector(".menu-btn--hamburger");
const menu = header.querySelector(".menu");
// Everything the open menu covers
const pageContent = document.querySelectorAll("main, footer");

// The button's icon: the two lines of src/assets/art/hamburger-menu.svg become
// the two strokes of a cross, drawn on the same 220px canvas. The cross is
// narrower than the lines and sits in the middle of the canvas, so both ends
// of each line move in by the same amount and the icon does not shift sideways.
const iconLines = [...menuBtn.querySelectorAll("path")];
const LINES = iconLines.map((line) => line.getAttribute("d"));
const CROSS = ["M40 40L180 180", "M40 180L180 40"];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/** What headerMotion.js gives back once it has loaded: until then the icon changes shape at once */
let motion = null;

const setIcon = (open) => {
  if (motion) motion.setIcon(open);
  else iconLines.forEach((line, i) => line.setAttribute("d", open ? CROSS[i] : LINES[i]));
};

let menuOpen = false;

const setMenuOpen = (open) => {
  menuOpen = open;
  // Header.astro's styles show the menu with this class
  menu.classList.toggle("menu--open", open);

  // The button tells screen readers whether the menu is open, and its label says
  // what pressing it will do. Both labels come from Header.astro.
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? menuBtn.dataset.labelClose : menuBtn.dataset.labelOpen);

  // The lines morph into a cross, or change at once: with reduced motion, or
  // while the animations have not loaded yet
  setIcon(open);

  // While the menu is open the page behind it does not scroll, and the
  // keyboard and screen readers cannot reach it.
  document.documentElement.style.overflow = open ? "hidden" : "";
  pageContent.forEach((el) => (el.inert = open));
};

menuBtn.addEventListener("click", () => setMenuOpen(!menuOpen));

// A link to a section of the current page does not load a new page, so the
// menu has to close itself.
menu.addEventListener("click", (e) => {
  if (e.target.closest("a")) setMenuOpen(false);
});

// The language switch opens and closes by itself (it is a <details> element).
// A click anywhere else closes it.
const langSwitch = header.querySelector(".lang");
document.addEventListener("click", (e) => {
  if (langSwitch.open && !langSwitch.contains(e.target)) langSwitch.open = false;
});

// Escape closes the language list if it is open, otherwise the menu, and puts
// the keyboard focus back on the button that opened it
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (langSwitch.open) {
    langSwitch.open = false;
    langSwitch.querySelector("summary").focus();
  } else if (menuOpen) {
    setMenuOpen(false);
    menuBtn.focus();
  }
});

// What the header does as the page scrolls (the styles are in Header.astro):
// - past its own height it becomes a smaller floating bar;
// - it slides up off the screen while the visitor scrolls down, and back on scrolling up.
const SCROLL_TOLERANCE = 8; // px: smaller movements than this do not hide or show it
const SLIDE_TIME = 300; // ms: how long the bar takes to slide away, as set in Header.astro
let lastScrollY = window.scrollY; // where the page was when the direction was last decided
let knownScrollY = window.scrollY; // where the page was at the latest scroll event
let floatingTimer;
let slideInStarted = -Infinity; // when the bar last began to slide back in

const setFloating = (floating) => {
  clearTimeout(floatingTimer);
  floatingTimer = undefined;
  header.classList.toggle("small-nav", floating);
  bar.classList.toggle("nav--rounded", floating);
};

// Bring the bar back, noting when, so a slide in progress can be recognised
const showHeader = () => {
  if (!header.classList.contains("header--hidden")) return;
  slideInStarted = performance.now();
  header.classList.remove("header--hidden");
};

const updateOnScroll = () => {
  const scrollY = window.scrollY;
  knownScrollY = scrollY;

  // Near the top of the page the header always shows, at full width
  if (scrollY <= navHeight) {
    const wasFloating = header.classList.contains("small-nav");
    const offScreenOrSliding =
      header.classList.contains("header--hidden") ||
      performance.now() - slideInStarted < SLIDE_TIME;
    // A bar that is in view and at rest grows back to full width, animated.
    // One that is still off screen or sliding in takes the full width at once,
    // so that only the slide is seen (Header.astro, at .header--snap-shape).
    const snap = wasFloating && offScreenOrSliding;
    if (snap) header.classList.add("header--snap-shape");
    setFloating(false);
    showHeader();
    if (snap) {
      void header.offsetHeight; // makes the browser apply the change now, while the class is on
      header.classList.remove("header--snap-shape");
    }
    lastScrollY = scrollY;
    return;
  }

  // Wait until the page has moved far enough one way to be sure of the direction
  const moved = scrollY - lastScrollY;
  if (Math.abs(moved) < SCROLL_TOLERANCE) return;
  lastScrollY = scrollY;

  // It never hides while it is in use: the menu or the language list is open,
  // or the keyboard focus is inside it
  const inUse = menuOpen || langSwitch.open || header.contains(document.activeElement);
  const hide = moved > 0 && !inUse;
  const isFloating = header.classList.contains("small-nav");
  if (hide) header.classList.add("header--hidden");
  else showHeader();

  if (hide && !isFloating) {
    // Leaving the top of the page: the full-width bar only slides away. It takes
    // its floating shape once it is off screen, ready for when it comes back.
    // The timer is started once, not on every scroll event, or it would never
    // run out while the page keeps moving.
    floatingTimer ??= setTimeout(() => setFloating(true), SLIDE_TIME);
  } else if (!isFloating) {
    // Coming back before that, or staying visible because it is in use: it
    // takes the floating shape straight away
    setFloating(true);
  }
};
window.addEventListener("scroll", updateOnScroll, { passive: true });

// A page that opens already scrolled, such as a reload or a link to a section,
// starts with the floating bar
setFloating(window.scrollY > navHeight);

// Tabbing into the hidden header brings it back, at once and without the slide.
// The browser also jumps the page by about half a screen, to look for the
// focused logo or button where the hidden bar was, off screen. So the page is
// put back where it was: straight away in case the jump has already happened,
// and again before the next frame is drawn in case it comes after this event.
header.addEventListener("focusin", () => {
  if (!header.classList.contains("header--hidden")) return;
  const scrollBefore = knownScrollY;
  header.classList.add("header--instant");
  header.classList.remove("header--hidden");
  void header.offsetHeight; // makes the browser apply the change now, not at the next frame
  header.classList.remove("header--instant");

  const putBack = () => window.scrollTo({ top: scrollBefore, behavior: "instant" });
  putBack();
  requestAnimationFrame(putBack);
});

// The animations. With reduced motion none of them plays, so they are not loaded at all.
let motionRequested = false;
const loadMotion = () => {
  if (motionRequested || reducedMotion.matches) return;
  motionRequested = true;
  import("./headerMotion.js")
    .then(({ initHeaderMotion }) => {
      motion = initHeaderMotion({
        header,
        menuBtn,
        iconLines,
        lineShapes: LINES,
        crossShapes: CROSS,
        reducedMotion,
        isMenuOpen: () => menuOpen,
      });
    })
    // Without them the header still works: the icon changes shape at once
    .catch((error) => console.error(error));
};

// Loaded as soon as the visitor reaches for the header...
["pointerenter", "focusin", "touchstart"].forEach((type) => {
  header.addEventListener(type, loadMotion, { once: true, passive: true });
});
// ...and otherwise once the page has finished loading and the browser has a
// quiet moment, so they never compete with the page's own content.
const loadMotionWhenIdle = () => {
  if ("requestIdleCallback" in window) window.requestIdleCallback(loadMotion, { timeout: 3000 });
  else setTimeout(loadMotion, 1500);
};
if (document.readyState === "complete") loadMotionWhenIdle();
else window.addEventListener("load", loadMotionWhenIdle, { once: true });
