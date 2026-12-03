// Header: the full-screen menu and its button, the logo's morph, the language switch, and the smaller header after scrolling.
// Used by src/components/Header.astro.

import { gsap } from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
// Optional scramble effect on the menu links. To remove it, delete this line and menuLetters.js.
import "./menuLetters.js";

gsap.registerPlugin(MorphSVGPlugin);

const header = document.querySelector(".header");
const navHeight = header.getBoundingClientRect().height;
const bar = header.querySelector(".nav__list-full");
const menuBtn = header.querySelector(".menu-btn--hamburger");
const menu = header.querySelector(".menu");
// Everything the open menu covers
const pageContent = document.querySelectorAll("main, footer");

// The button's icon: the two lines of src/assets/art/hamburger-menu.svg morph
// into the two strokes of a cross, drawn on the same 220px canvas. Playing the
// timeline makes the cross; reversing it brings the lines back.
const iconLines = menuBtn.querySelectorAll("path");
// The cross is drawn against the right edge of the canvas, where the lines end,
// so the button's icon keeps the same right-hand edge in both shapes.
const CROSS = ["M80 40L220 180", "M80 180L220 40"];
const iconMorph = gsap.timeline({
  paused: true,
  defaults: { duration: 0.35, ease: "power2.inOut" },
});
iconLines.forEach((line, i) => iconMorph.to(line, { morphSVG: CROSS[i] }, 0));

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// The logo: while the pointer or the keyboard is on it, the bird morphs into
// the N, and back when it leaves. The N is the shape in src/assets/art/N.512.svg,
// scaled from its 512px canvas to 520px and centred on the logo's 650px canvas
// (so if that file changes, this path must be worked out again). One stray
// point from the file's top edge is left out. The bird's eye is a separate
// small shape, which just fades out.
const LOGO_N =
  "M585 585H402.12L158.07 165.35H138.54C138.54 165.35 200.37 278.33 200.37 381.49V585H65V65.7H246.58L491.93 484.65H511.46C511.46 484.65 449.63 378.68 449.63 269.21V65.7H585Z";
const logoLink = header.querySelector(".nav__link");
const [birdBody, birdEye] = logoLink.querySelectorAll(".nav__logo path");
const logoMorph = gsap
  .timeline({ paused: true, defaults: { ease: "power2.inOut" } })
  .to(birdBody, { morphSVG: LOGO_N, duration: 0.5 }, 0)
  .to(birdEye, { opacity: 0, duration: 0.15 }, 0);

const showN = () => !reducedMotion.matches && logoMorph.play();
const showBird = () => logoMorph.reverse();
logoLink.addEventListener("mouseenter", showN);
logoLink.addEventListener("mouseleave", showBird);
logoLink.addEventListener("focus", () => logoLink.matches(":focus-visible") && showN());
logoLink.addEventListener("blur", showBird);

// Hovering the button empties each line and fills it again. The top line
// travels forwards (left to right) and the bottom one backwards, and the bottom
// one starts later and takes longer, so the two never move together.
// pathLength makes each line 1 unit long whatever its shape, so a dash of 1
// with a gap of 1 is the whole line, and the dash offset slides it out of view:
// towards -1 it leaves by the end of the line, towards 1 by the start.
// These are set as SVG attributes, not styles: GSAP rounds a style in px to a
// whole number, which would make the lines jump instead of slide.
const [topLine, bottomLine] = iconLines;
const dashOffset = (value) => ({ attr: { "stroke-dashoffset": value } });
iconLines.forEach((line) => {
  line.setAttribute("pathLength", "1");
  line.setAttribute("stroke-dasharray", "1 1");
  line.setAttribute("stroke-dashoffset", "0");
});

const iconHover = gsap
  .timeline({ paused: true })
  .to(topLine, { ...dashOffset(-1), duration: 0.3, ease: "power2.in" }, 0)
  .fromTo(
    topLine,
    dashOffset(1),
    { ...dashOffset(0), duration: 0.45, ease: "power2.out", immediateRender: false },
    0.3,
  )
  .to(bottomLine, { ...dashOffset(1), duration: 0.45, ease: "power2.in" }, 0.1)
  .fromTo(
    bottomLine,
    dashOffset(-1),
    { ...dashOffset(0), duration: 0.6, ease: "power2.out", immediateRender: false },
    0.55,
  );

// One full run per hover: moving off and on again mid-run does not restart it
menuBtn.addEventListener("mouseenter", () => {
  if (!reducedMotion.matches && !iconHover.isActive()) iconHover.restart();
});

let menuOpen = false;

const setMenuOpen = (open) => {
  menuOpen = open;
  // Header.astro's styles show the menu with this class
  menu.classList.toggle("menu--open", open);

  // The button tells screen readers whether the menu is open, and its label says
  // what pressing it will do. Both labels come from Header.astro.
  menuBtn.setAttribute("aria-expanded", String(open));
  menuBtn.setAttribute("aria-label", open ? menuBtn.dataset.labelClose : menuBtn.dataset.labelOpen);

  // With reduced motion the icon changes at once, without the morph
  if (reducedMotion.matches) iconMorph.pause(open ? iconMorph.duration() : 0);
  else if (open) iconMorph.play();
  else iconMorph.reverse();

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
