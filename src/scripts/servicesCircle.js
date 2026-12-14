// The circle of the homepage's services section
// (src/components/home/HomeServices.astro): it turns so that the arrow on its
// upright line points at the mouse, or at a tapped/keyboard-focused service.
// Reduced motion keeps service selection, but turns the circle immediately.
//
// How it works. Each time the mouse moves, the direction from the circle's
// centre to the mouse is worked out, as an angle: 0 is straight up, 90 to the
// right. The circle is then turned towards that angle a little on every
// frame, so it follows the mouse smoothly, a moment behind it, and always the
// shorter way round.

// How long the circle takes to catch up with the mouse, in seconds: lower is
// tighter, higher is lazier
const FOLLOW = 0.12;
// Closer to the centre than this, in pixels, the mouse gives no clear
// direction, and the circle stays as it is
const MIN_DISTANCE = 8;
// The circle is this close to where it is going, in degrees: it is put there and left alone
const AT_REST = 0.05;

// A mouse (a pointer that can hover and point precisely), and no request to reduce motion
const mouseWithMotion = window.matchMedia(
  "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
);
const canHover = window.matchMedia("(hover: hover) and (pointer: fine)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const circle = document.querySelector(".home-services__circle");

if (circle instanceof SVGSVGElement) {
  const buttons = circle.closest(".home-services-grid")?.querySelectorAll("button") ?? [];
  let selectedService = /** @type {HTMLButtonElement | null} */ (null);
  // A selected service stays the target while scrolling or resizing on mobile.
  let targetService = /** @type {HTMLButtonElement | null} */ (null);
  // The angle the circle is at, and the one it is turning to. They are not
  // kept between 0 and 360: after a full turn to the right the angle is 360,
  // not 0 again, so the circle never has to unwind.
  let angle = 0;
  let goal = 0;
  // Where the mouse last was on the screen
  let mouseX = 0;
  let mouseY = 0;
  // The frame that is waiting to be drawn, if any, and when the last one was
  let frame = 0;
  let lastTime = 0;
  // Whether any of the circle is on the screen
  let visible = false;

  const updateGoal = () => {
    // The circle's centre is read on every frame, not once: it moves when the
    // page is scrolled. Its parent is measured because the circle's own box
    // grows and shrinks as it turns.
    const box = (circle.parentElement ?? circle).getBoundingClientRect();
    const targetBox = targetService?.getBoundingClientRect();
    const targetX = targetBox ? targetBox.left + targetBox.width / 2 : mouseX;
    const targetY = targetBox ? targetBox.top + targetBox.height / 2 : mouseY;
    const fromCentreX = targetX - (box.left + box.width / 2);
    const fromCentreY = targetY - (box.top + box.height / 2);

    if (Math.hypot(fromCentreX, fromCentreY) >= MIN_DISTANCE) {
      // The direction of the mouse: 0 straight up, 90 to the right
      const direction = (Math.atan2(fromCentreX, -fromCentreY) * 180) / Math.PI;
      // How far that is from where the circle is now, the shorter way round:
      // between a half turn to the left (-180) and one to the right (180)
      const turn = ((((direction - angle) % 360) + 540) % 360) - 180;
      goal = angle + turn;
    }
  };

  const drawFrame = (/** @type {number} */ time) => {
    frame = 0;
    updateGoal();

    // The time since the last frame, in seconds. A long gap (the first frame,
    // or a tab that was in the background) counts as one ordinary frame.
    const elapsed = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    // A share of what is left of the way, the same whatever the screen's frame rate
    angle += (goal - angle) * (1 - Math.exp(-elapsed / FOLLOW));

    if (Math.abs(goal - angle) < AT_REST) {
      // There: nothing more to do until the mouse moves again
      angle = goal;
    } else {
      frame = requestAnimationFrame(drawFrame);
    }
    circle.style.rotate = `${angle.toFixed(2)}deg`;
  };

  const pointAtService = (/** @type {HTMLButtonElement} */ button) => {
    targetService = button;
    if (reducedMotion.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      updateGoal();
      angle = goal;
      circle.style.rotate = `${angle.toFixed(2)}deg`;
    } else if (!frame) {
      lastTime = performance.now();
      frame = requestAnimationFrame(drawFrame);
    }
  };

  const selectService = (/** @type {HTMLButtonElement | null} */ button) => {
    selectedService = button;
    buttons.forEach((service) => {
      service.setAttribute("aria-expanded", String(service === button));
    });
  };

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      selectService(button);
      pointAtService(button);
    });
    button.addEventListener("pointerenter", (event) => {
      if (event.pointerType === "mouse" && canHover.matches) selectService(button);
    });
    button.addEventListener("pointerleave", (event) => {
      if (event.pointerType !== "mouse" || !canHover.matches) return;
      if (selectedService === button && !button.matches(":focus-visible")) selectService(null);
    });
    button.addEventListener("focus", () => {
      if (!button.matches(":focus-visible")) return;
      selectService(button);
      pointAtService(button);
    });
    button.addEventListener("blur", () => {
      if (selectedService === button && canHover.matches && !button.matches(":hover")) {
        selectService(null);
      }
    });
  });

  // Only while the circle is on the screen
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  }).observe(circle);

  window.addEventListener(
    "pointermove",
    (event) => {
      // A touch or a pen on a computer that also has a mouse does not turn it
      if (event.pointerType !== "mouse" || !visible || !mouseWithMotion.matches) return;
      targetService = null;
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!frame) frame = requestAnimationFrame(drawFrame);
    },
    { passive: true },
  );

  // Keep the selected service as the target when preferences or input change.
  const syncPreferences = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (selectedService) {
      pointAtService(selectedService);
      return;
    }
    angle = goal = 0;
    circle.style.rotate = "";
  };
  canHover.addEventListener("change", syncPreferences);
  reducedMotion.addEventListener("change", syncPreferences);

  window.addEventListener("resize", () => {
    if (targetService) pointAtService(targetService);
  });
}
