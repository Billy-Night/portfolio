// Scroll-drawn timeline: draw the line as the section scrolls and reveal each step as the dot passes it.
// Used by src/components/home/HomeProcess.astro and src/components/about/AboutJourney.astro.
//
// The step headings are visible in the HTML and hidden here, so they still show
// if this script does not run.

const circle = document.querySelector(".timeline__dot");
const timelineSection = document.querySelector(".timeline__body");
const path = document.querySelector(".timeline__line");

/** The height of the line's drawing, in its own units (the svg's viewBox in Timeline.astro) */
const LINE_HEIGHT = path?.ownerSVGElement?.viewBox.baseVal.height || 2137;

if (timelineSection && path && circle) {
  const pathLength = path.getTotalLength();
  path.style.strokeDasharray = pathLength;

  const stepData = [...document.querySelectorAll(".timeline__step")]
    .map((step) => ({
      step,
      heading: step.querySelector(".timeline__step-heading"),
      triggerY: 0,
      isActive: false,
    }))
    .filter((item) => item.heading);

  /** Put the dot at the end of the drawn part of the line. Returns its height on the line, in the line's own units. */
  const moveDot = (drawLength) => {
    const point = path.getPointAtLength(drawLength);
    circle.setAttribute("cx", point.x);
    circle.setAttribute("cy", point.y);
    return point.y;
  };

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // Reduced motion: nothing follows the scrolling. The whole line is drawn,
    // the dot rests at its end and every heading shows from the start.
    path.style.strokeDashoffset = 0;
    moveDot(pathLength);
  } else {
    path.style.strokeDashoffset = pathLength;
    stepData.forEach((item) => item.heading.classList.add("timeline__step-heading--hidden"));

    // Where on the timeline, from its top, the dot must be for each step to show
    const calculateStepPositions = () => {
      const timelineRect = timelineSection.getBoundingClientRect();
      stepData.forEach((item) => {
        const stepRect = item.step.getBoundingClientRect();
        item.triggerY = stepRect.top - timelineRect.top + stepRect.height / 2;
      });
    };

    const updateTimelinePath = () => {
      const rect = timelineSection.getBoundingClientRect();

      // The line starts when the timeline's top is at 90% of the window's
      // height, and ends a little before its bottom leaves the top.
      const offsetStart = window.innerHeight * 0.9;
      const sectionEnd = -rect.height * 0.8;

      const progress = (offsetStart - rect.top) / (offsetStart - sectionEnd);
      const clampedProgress = Math.max(0, Math.min(1, progress));
      // Control the speed in which the line is drawn
      const easedProgress = Math.pow(clampedProgress, 1.1);

      path.style.strokeDashoffset = pathLength * (1 - easedProgress);
      const dotY = moveDot(pathLength * easedProgress);

      // The dot's distance from the top of the timeline, in pixels. The line
      // is stretched to the timeline's full height, so its own units convert
      // by a simple ratio: the page does not have to be measured again after
      // the dot has moved.
      const dotCenterY = dotY * (rect.height / LINE_HEIGHT);

      // Show each step once the dot has passed its trigger point, and hide it again if the dot goes back up
      stepData.forEach((item) => {
        const shouldBeActive = dotCenterY >= item.triggerY;
        if (shouldBeActive === item.isActive) return;
        item.isActive = shouldBeActive;

        item.heading.classList.toggle("timeline__step-heading--hidden", !shouldBeActive);
        item.heading.classList.toggle("timeline__step-heading--reveal", shouldBeActive);
      });
    };

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        updateTimelinePath();
        ticking = false;
      });
    };

    // Scrolling is only followed while the timeline is on screen
    new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        window.addEventListener("scroll", onScroll, { passive: true });
      } else {
        window.removeEventListener("scroll", onScroll);
      }
      updateTimelinePath();
    }).observe(timelineSection);

    // Whenever the timeline changes size (the window is resized, or a font
    // arrives and the text wraps differently), the trigger points move.
    // This also runs once at the start.
    new ResizeObserver(() => {
      calculateStepPositions();
      updateTimelinePath();
    }).observe(timelineSection);
  }
}
