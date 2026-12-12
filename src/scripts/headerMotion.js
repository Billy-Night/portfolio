// The header's animations: the menu button's lines morphing into a cross, the
// logo's bird morphing into an N, the button's hover effect, and the scramble
// of the menu letters. They need GSAP, which is large, so header.js loads this
// file separately, after the page (see the end of header.js). Until it has
// loaded, and for visitors with reduced motion, the header works without it.

import { gsap } from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
// Optional scramble effect on the menu links. To remove it, delete this line and menuLetters.js.
import "./menuLetters.js";

gsap.registerPlugin(MorphSVGPlugin);

/**
 * @param {object} options what header.js already holds
 * @param {HTMLElement} options.header
 * @param {HTMLElement} options.menuBtn
 * @param {SVGPathElement[]} options.iconLines the two lines of the menu button's icon
 * @param {string[]} options.lineShapes their shape as lines
 * @param {string[]} options.crossShapes their shape as a cross
 * @param {MediaQueryList} options.reducedMotion
 * @param {() => boolean} options.isMenuOpen
 * @returns {{ setIcon: (open: boolean) => void }}
 */
export function initHeaderMotion({
  header,
  menuBtn,
  iconLines,
  lineShapes,
  crossShapes,
  reducedMotion,
  isMenuOpen,
}) {
  // The button's icon. Playing the timeline makes the cross; reversing it
  // brings the lines back. The morph must be built from the lines: if the menu
  // was opened before this file loaded, header.js has already drawn the cross,
  // so the lines are put back first and the timeline is moved to its end.
  iconLines.forEach((line, i) => line.setAttribute("d", lineShapes[i]));
  const iconMorph = gsap.timeline({
    paused: true,
    defaults: { duration: 0.35, ease: "power2.inOut" },
  });
  iconLines.forEach((line, i) => iconMorph.to(line, { morphSVG: crossShapes[i] }, 0));
  if (isMenuOpen()) iconMorph.progress(1);

  const setIcon = (open) => {
    // A press usually comes while the hover effect (iconHover, further down) is
    // still redrawing the lines. It is finished at once, so the morph always
    // starts from two whole lines.
    if (iconHover.isActive()) iconHover.progress(1);
    // With reduced motion the icon changes at once, without the morph
    if (reducedMotion.matches) iconMorph.pause(open ? iconMorph.duration() : 0);
    else if (open) iconMorph.play();
    else iconMorph.reverse();
  };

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

  // The mouse and the keyboard are followed separately: the N shows while either
  // is on the logo, and the bird comes back only once both have left.
  let logoHovered = false;
  let logoFocused = false;
  const updateLogo = () => {
    if ((logoHovered || logoFocused) && !reducedMotion.matches) logoMorph.play();
    else logoMorph.reverse();
  };
  const setLogoHovered = (hovered) => {
    logoHovered = hovered;
    updateLogo();
  };
  const setLogoFocused = (focused) => {
    logoFocused = focused;
    updateLogo();
  };
  // Only a mouse hovers. On a touch screen a tap also counts as "entering" the
  // logo, and nothing ever "leaves" it, so the N would start on the way to the
  // home page and stay.
  const isMouse = (e) => e.pointerType === "mouse";
  logoLink.addEventListener("pointerenter", (e) => isMouse(e) && setLogoHovered(true));
  logoLink.addEventListener("pointerleave", (e) => isMouse(e) && setLogoHovered(false));
  // Only focus from the keyboard counts: a click also focuses the logo
  logoLink.addEventListener("focus", () => setLogoFocused(logoLink.matches(":focus-visible")));
  logoLink.addEventListener("blur", () => setLogoFocused(false));
  // The pointer may already be on the logo: reaching for the header is what loads
  // this file. Not on a touch screen, where the logo counts as hovered after a tap.
  if (window.matchMedia("(hover: hover)").matches && logoLink.matches(":hover")) {
    setLogoHovered(true);
  }
  // The back button brings a page back exactly as it was left. The logo is put
  // back to the bird on leaving, or a page left with the pointer on the logo
  // would come back showing the N with no pointer on it.
  window.addEventListener("pagehide", () => {
    logoHovered = false;
    logoFocused = false;
    logoMorph.pause(0);
  });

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

  // One full run per hover: moving off and on again mid-run does not restart it.
  // Only for a mouse: on a touch screen the tap that opens the menu would play
  // it on top of the morph.
  menuBtn.addEventListener("pointerenter", (e) => {
    if (isMouse(e) && !reducedMotion.matches && !iconHover.isActive()) iconHover.restart();
  });

  return { setIcon };
}
