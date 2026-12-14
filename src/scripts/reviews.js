// Homepage carousel: the active review is full size, flanked by smaller previews.
// Rotate every 5 seconds while visible. Pause for the pause button, keyboard
// navigation, or an expanded review. Pointer navigation restarts the countdown.
// Used by src/components/home/HomeReviews.astro.
import { gsap } from "gsap";

const stage = document.querySelector(".reviews__stage");
const reviewItems = Array.from(document.querySelectorAll(".reviews__item"));
const disclosures = reviewItems.map((item) => item.querySelector("details"));
const toggle = document.querySelector(".reviews__toggle");
const playIcon = document.querySelector(".reviews__play");
const pauseIcon = document.querySelector(".reviews__pause");
const ring = document.querySelector(".reviews__play-ring");
const controls = document.querySelector(".reviews__controls");
const counter = document.querySelector(".reviews__count");
const statusRegion = document.querySelector(".reviews__status");

if (stage && toggle && playIcon && pauseIcon && reviewItems.length > 1) {
  /** How long each review shows, in milliseconds */
  const DURATION = 5000;

  let currentReview = 0;
  /** How long the current review has been showing while the reviews were rotating */
  let elapsed = 0;
  let frameId = null;
  let lastFrameTime = null;
  /** @type {gsap.core.Timeline | null} */
  let carouselMotion = null;
  /** @type {{ x: number, y: number } | null} */
  let swipeStart = null;
  let ignoreClickUntil = 0;

  // Reduced motion: the reviews start paused. Pressing the button plays them.
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isPaused = reducedMotion.matches;
  let isKeyboardPaused = false;
  let isOnScreen = false;

  // The buttons are in the page from the start, and shown once they work.
  // The ring can only be measured once its button is shown.
  toggle.hidden = false;
  if (controls) controls.hidden = false;

  const ringLength = ring ? ring.getTotalLength() : 0;
  if (ring) ring.style.strokeDasharray = `${ringLength} ${ringLength}`;

  function drawRing() {
    if (ring) ring.style.strokeDashoffset = ringLength * (1 - elapsed / DURATION);
  }

  function isPlaying() {
    return !isPaused && !isKeyboardPaused && !disclosures[currentReview]?.open;
  }

  function canAdvance() {
    return isPlaying() && isOnScreen && !document.hidden;
  }

  function resetProgress() {
    elapsed = 0;
    lastFrameTime = null;
    drawRing();
  }

  /** @param {boolean} animate whether to animate into the new positions */
  function positionReviews(animate) {
    carouselMotion?.kill();
    const duration = animate && !reducedMotion.matches ? 0.75 : 0;
    carouselMotion = gsap.timeline({ defaults: { duration, ease: "power3.inOut" } });

    reviewItems.forEach((item, index) => {
      const offset = (index - currentReview + reviewItems.length) % reviewItems.length;
      const position =
        offset === 0
          ? "center"
          : offset === 1
            ? "right"
            : offset === reviewItems.length - 1
              ? "left"
              : "hidden";
      const previousPosition = item.getAttribute("data-review-position");
      const isCenter = position === "center";
      const isVisible = position !== "hidden";
      const isWrapping =
        (previousPosition === "left" && position === "right") ||
        (previousPosition === "right" && position === "left");
      const direction = position === "left" ? -1 : 1;
      const target = {
        xPercent: isCenter || !isVisible ? 0 : direction * 53,
        y: isCenter ? 0 : 24,
        scale: isCenter ? 1 : 0.8,
        rotationY: isCenter || !isVisible ? 0 : -direction * 6,
        autoAlpha: isCenter ? 1 : isVisible ? 0.36 : 0,
      };

      item.classList.toggle("reviews__item--active", isCenter);
      item.setAttribute("data-review-position", position);
      item.setAttribute("aria-hidden", String(!isCenter));
      item.querySelector("summary")?.setAttribute("tabindex", isCenter ? "0" : "-1");
      gsap.set(item, {
        zIndex: isCenter ? 3 : isWrapping && duration ? 0 : 1,
        pointerEvents: isVisible ? "auto" : "none",
      });

      if (!duration) {
        gsap.set(item, target);
      } else if (isWrapping) {
        // The returning card travels behind the other two, rather than
        // sliding across the foreground as it changes sides.
        carouselMotion
          .to(
            item,
            {
              xPercent: 0,
              y: 48,
              scale: 0.66,
              rotationY: 0,
              autoAlpha: 0.15,
              duration: duration / 2,
            },
            0,
          )
          .to(item, { ...target, duration: duration / 2 }, duration / 2)
          .set(item, { zIndex: 1 }, duration);
      } else {
        carouselMotion.to(item, target, 0);
      }
    });
  }

  /**
   * @param {number} index the review to show
   * @param {boolean} announce true when the visitor asked for it: screen readers are told which review it is
   */
  function showReview(index, announce = false) {
    const focusWasInReview = reviewItems[currentReview].contains(document.activeElement);
    disclosures.forEach((details) => {
      if (details) details.open = false;
    });
    currentReview = (index + reviewItems.length) % reviewItems.length;
    positionReviews(true);
    if (focusWasInReview) {
      const focusTarget = reviewItems[currentReview].querySelector("summary");
      focusTarget?.focus({ preventScroll: true });
    }
    resetProgress();

    if (counter) counter.textContent = `${currentReview + 1} / ${reviewItems.length}`;
    if (announce && statusRegion) {
      statusRegion.textContent = (statusRegion.dataset.template || "")
        .replace("{n}", String(currentReview + 1))
        .replace("{total}", String(reviewItems.length));
    }
  }

  function frame(time) {
    frameId = null;
    if (!canAdvance()) return;
    // Visibility changes stop this loop and reset its timestamp on resume.
    // Count real foreground time, including on devices with a low frame rate.
    if (lastFrameTime !== null) elapsed += time - lastFrameTime;
    lastFrameTime = time;

    if (elapsed >= DURATION) showReview(currentReview + 1);
    drawRing();
    if (canAdvance()) frameId = requestAnimationFrame(frame);
  }

  /** Start or stop the rotation, and show the icon and label that match */
  function update() {
    const playing = isPlaying();

    playIcon.classList.toggle("reviews__play--hidden", playing);
    pauseIcon.classList.toggle("reviews__pause--active", playing);
    toggle.setAttribute(
      "aria-label",
      (playing ? toggle.dataset.labelPause : toggle.dataset.labelPlay) || "",
    );

    // Nothing runs while the reviews are off screen
    if (canAdvance()) {
      if (frameId === null) {
        lastFrameTime = null;
        frameId = requestAnimationFrame(frame);
      }
    } else if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  }

  /** @param {number} index the review requested by the visitor */
  function selectReview(index) {
    showReview(index, true);
    update();
  }

  // Side cards come forward when selected. Only the dedicated rotation
  // button changes the explicit pause state; clicking the central card does not.
  stage.addEventListener("click", (event) => {
    if (performance.now() < ignoreClickUntil) {
      ignoreClickUntil = 0;
      return;
    }
    if (event.target instanceof Element && event.target.closest(".reviews__toggle")) {
      const startPlaying = !isPlaying();
      isPaused = !startPlaying;
      isKeyboardPaused = false;
      if (startPlaying) {
        disclosures.forEach((details) => {
          if (details) details.open = false;
        });
      }
      update();
      return;
    }
    const item = event.target instanceof Element ? event.target.closest(".reviews__item") : null;
    const index = item ? reviewItems.indexOf(item) : -1;
    if (index >= 0 && index !== currentReview) {
      event.preventDefault();
      selectReview(index);
    }
  });

  controls?.querySelectorAll("[data-reviews-step]").forEach((button) => {
    button.addEventListener("click", () => {
      selectReview(currentReview + Number(button.dataset.reviewsStep));
    });
  });

  stage.closest(".reviews")?.addEventListener("focusin", (event) => {
    if (!(event.target instanceof Element) || !event.target.matches(":focus-visible")) return;
    isKeyboardPaused = true;
    update();
  });

  stage.addEventListener("pointerdown", (event) => {
    ignoreClickUntil = 0;
    if (event.pointerType === "mouse") return;
    swipeStart = { x: event.clientX, y: event.clientY };
  });
  stage.addEventListener("pointerup", (event) => {
    if (!swipeStart) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
    ignoreClickUntil = performance.now() + 400;
    selectReview(currentReview + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener("pointercancel", () => {
    swipeStart = null;
  });

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      isPaused = true;
      positionReviews(false);
      update();
    }
  });
  document.addEventListener("visibilitychange", update);

  disclosures.forEach((details, index) => {
    details?.addEventListener("toggle", () => {
      if (details.open && index !== currentReview) {
        selectReview(index);
        details.open = true;
      }
      resetProgress();
      update();
    });
  });

  new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    update();
  }).observe(stage);

  positionReviews(false);
  drawRing();
  update();
}
