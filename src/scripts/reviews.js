// Homepage reviews: rotate every 5 seconds and draw the progress ring. The
// visitor can pause with the button (or a click anywhere on the review, or by
// resting the mouse on it) and change review with the previous and next buttons.
// Used by src/components/home/HomeReviews.astro.

const stage = document.querySelector(".reviews__stage");
const reviewItems = document.querySelectorAll(".reviews__item");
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

  // Reduced motion: the reviews start paused. Pressing the button plays them.
  let isPaused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let isHovered = false;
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

  /**
   * @param {number} index the review to show
   * @param {boolean} announce true when the visitor asked for it: screen readers are told which review it is
   */
  function showReview(index, announce = false) {
    reviewItems[currentReview].classList.remove("reviews__item--active");
    currentReview = (index + reviewItems.length) % reviewItems.length;
    reviewItems[currentReview].classList.add("reviews__item--active");
    elapsed = 0;
    drawRing();

    if (counter) counter.textContent = `${currentReview + 1} / ${reviewItems.length}`;
    if (announce && statusRegion) {
      statusRegion.textContent = (statusRegion.dataset.template || "")
        .replace("{n}", String(currentReview + 1))
        .replace("{total}", String(reviewItems.length));
    }
  }

  function frame(time) {
    // A long gap between two frames (the tab was in the background) does not count
    if (lastFrameTime !== null) elapsed += Math.min(time - lastFrameTime, 100);
    lastFrameTime = time;

    if (elapsed >= DURATION) showReview(currentReview + 1);
    drawRing();
    frameId = requestAnimationFrame(frame);
  }

  /** Start or stop the rotation, and show the icon and label that match */
  function update() {
    const isPlaying = !isPaused && !isHovered;

    playIcon.classList.toggle("reviews__play--hidden", !isPlaying);
    pauseIcon.classList.toggle("reviews__pause--active", !isPlaying);
    toggle.setAttribute(
      "aria-label",
      (isPaused ? toggle.dataset.labelPlay : toggle.dataset.labelPause) || "",
    );

    // Nothing runs while the reviews are off screen
    if (isPlaying && isOnScreen) {
      if (frameId === null) {
        lastFrameTime = null;
        frameId = requestAnimationFrame(frame);
      }
    } else if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }
  }

  // Resting the mouse on a review pauses it. A finger is not a mouse: on a
  // touch screen only a press pauses.
  stage.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    isHovered = true;
    update();
  });
  stage.addEventListener("pointerleave", () => {
    isHovered = false;
    update();
  });

  // A click anywhere on the review pauses or plays. The button is inside the
  // stage, so pressing it, with the mouse or the keyboard, arrives here too.
  stage.addEventListener("click", () => {
    isPaused = !isPaused;
    // Pressing play starts the reviews even with the mouse still on them
    if (!isPaused) isHovered = false;
    update();
  });

  controls?.querySelectorAll("[data-reviews-step]").forEach((button) => {
    button.addEventListener("click", () => {
      showReview(currentReview + Number(button.dataset.reviewsStep), true);
    });
  });

  new IntersectionObserver(([entry]) => {
    isOnScreen = entry.isIntersecting;
    update();
  }).observe(stage);

  drawRing();
  update();
}
