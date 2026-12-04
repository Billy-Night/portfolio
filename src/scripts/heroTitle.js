// Hero title: the height measure beside the title, and the two orbit animations.
// Used by src/components/home/HomeHero.astro and src/components/about/AboutHero.astro.

const titleText = document.querySelector(".hero__title-text");
const measure = document.querySelector(".hero__measure");
const label = document.querySelector(".hero__measure-label");

if (titleText) {
  function updateMeasure() {
    const height = Math.round(titleText.getBoundingClientRect().height);
    if (measure === null) return;
    measure.style.setProperty("--measure-height", `${height}px`);
    label.textContent = `${height}px`;
  }

  // Measured again whenever the title changes size: the window is resized, or
  // the title font arrives. This also runs once at the start.
  // The title's <h1> is watched too: on narrow screens the text is an inline
  // element, whose size a ResizeObserver cannot follow.
  const titleSizes = new ResizeObserver(updateMeasure);
  titleSizes.observe(titleText);
  if (titleText.parentElement) titleSizes.observe(titleText.parentElement);
}

animateOrbit({
  path: document.querySelector("#orbitPath1"),
  drawPath: document.querySelector("#orbit-path-draw-1"),
  dot: document.querySelector("#orbitDot1"),
  duration: 18000,
});

animateOrbit({
  path: document.querySelector("#orbitPath2"),
  drawPath: document.querySelector("#orbit-path-draw-2"),
  dot: document.querySelector("#orbitDot2"),
  duration: 24000,
  reverse: true,
});

function animateOrbit({ path, drawPath, dot, duration = 18000, reverse = false }) {
  if (!path) return;
  const length = path.getTotalLength();

  drawPath.style.strokeDasharray = `${length}px`;
  drawPath.style.strokeDashoffset = `${length}px`;

  // Reduced motion: show the whole orbit, with the dot at rest on it
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const point = path.getPointAtLength(length * (reverse ? 0.75 : 0.25));
    dot.setAttribute("cx", point.x);
    dot.setAttribute("cy", point.y);
    drawPath.style.strokeDashoffset = "0px";
    return;
  }

  let frameId = null;

  function loop(timeStamp) {
    // const rawProgress = (timeStamp % duration) / duration
    // const progress = reverse ? 1 - rawProgress : rawProgress
    const progress = (timeStamp % duration) / duration;

    const distance = length * progress;
    const point = path.getPointAtLength(distance);

    dot.setAttribute("cx", point.x);
    dot.setAttribute("cy", point.y);

    drawPath.style.strokeDashoffset = `${length - distance}px`;

    frameId = requestAnimationFrame(loop);
  }

  // The orbit only turns while it is on screen
  new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frameId);
    frameId = entry.isIntersecting ? requestAnimationFrame(loop) : null;
  }).observe(path.ownerSVGElement ?? path);
}
