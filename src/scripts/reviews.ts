// Homepage carousel: the active review is full size, flanked by smaller previews.
// Rotate every 5 seconds while visible. Opening a full review pauses rotation;
// closing it or navigating to another review starts a fresh countdown.
// Keyboard focus anywhere in the carousel pauses until explicitly resumed.
// Touch gestures pause rotation until they finish or are cancelled.
// Used by src/components/home/HomeReviews.astro.
import { gsap } from "gsap";

const stage = document.querySelector<HTMLDivElement>(".reviews__stage");
const carousel = stage?.closest<HTMLDivElement>(".reviews");
const toggle = carousel?.querySelector<HTMLButtonElement>(".reviews__toggle");
const reviewItems = Array.from(document.querySelectorAll<HTMLDivElement>(".reviews__item"));
const disclosures = reviewItems.map((item) => item.querySelector("details"));
const controls = document.querySelector<HTMLDivElement>(".reviews__controls");
const counter = document.querySelector<HTMLSpanElement>(".reviews__count");
const statusRegion = document.querySelector<HTMLParagraphElement>(".reviews__status");

if (stage && carousel && toggle && reviewItems.length > 1) {
  /** How long each review shows, in milliseconds */
  const DURATION = 5000;

  let currentReview = 0;
  /** How long the current review has been showing while the reviews were rotating */
  let elapsed = 0;
  let frameId: number | null = null;
  let lastFrameTime: number | null = null;
  let carouselMotion: gsap.core.Timeline | null = null;
  let swipeStart: { pointerId: number; x: number; y: number } | null = null;
  const touchPointers = new Set<number>();
  let ignoreClickUntil = 0;
  let isPaused = false;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isOnScreen = false;

  if (controls) controls.hidden = false;
  toggle.hidden = false;

  function isPlaying(): boolean {
    return !isPaused && !reducedMotion.matches && !disclosures[currentReview]?.open;
  }

  function canAdvance(): boolean {
    const focused = document.activeElement;
    const hasReviewFocus = reviewItems.some((item) => item.contains(focused));
    return (
      isPlaying() && !hasReviewFocus && touchPointers.size === 0 && isOnScreen && !document.hidden
    );
  }

  function resetProgress(): void {
    elapsed = 0;
    lastFrameTime = null;
  }

  /** Place reviews instantly or animate into the new positions. */
  function positionReviews(animate: boolean): void {
    carouselMotion?.kill();
    const duration = animate && !reducedMotion.matches ? 0.75 : 0;
    const motion = gsap.timeline({ defaults: { duration, ease: "power3.inOut" } });
    carouselMotion = motion;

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
        motion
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
        motion.to(item, target, 0);
      }
    });
  }

  /**
   * Show a review, announcing the position only when the visitor requested it.
   */
  function showReview(index: number, announce = false): void {
    const focusWasInReview = reviewItems[currentReview].contains(document.activeElement);
    disclosures.forEach((details) => {
      if (details) details.open = false;
    });
    currentReview = (index + reviewItems.length) % reviewItems.length;
    positionReviews(true);
    if (announce && focusWasInReview) {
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

  function frame(time: DOMHighResTimeStamp): void {
    frameId = null;
    if (!canAdvance()) return;
    // Visibility changes stop this loop and reset its timestamp on resume.
    // Count real foreground time, including on devices with a low frame rate.
    if (lastFrameTime !== null) elapsed += time - lastFrameTime;
    lastFrameTime = time;

    if (elapsed >= DURATION) showReview(currentReview + 1);
    if (canAdvance()) frameId = requestAnimationFrame(frame);
  }

  /** Start or stop autoplay as the review and page visibility change. */
  function update(): void {
    if (toggle) {
      toggle.disabled = reducedMotion.matches;
      toggle.textContent =
        (reducedMotion.matches
          ? toggle.dataset.labelReduced
          : isPlaying()
            ? toggle.dataset.labelPause
            : toggle.dataset.labelPlay) || "";
    }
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

  /** Show the review requested by the visitor. */
  function selectReview(index: number): void {
    showReview(index, true);
    update();
  }

  // Side cards come forward when selected; clicking the central card does not pause rotation.
  stage.addEventListener("click", (event) => {
    if (performance.now() < ignoreClickUntil) {
      event.preventDefault();
      ignoreClickUntil = 0;
      return;
    }
    const item =
      event.target instanceof Element
        ? event.target.closest<HTMLDivElement>(".reviews__item")
        : null;
    const index = item ? reviewItems.indexOf(item) : -1;
    if (index >= 0 && index !== currentReview) {
      event.preventDefault();
      selectReview(index);
    }
  });

  controls?.querySelectorAll<HTMLButtonElement>("[data-reviews-step]").forEach((button) => {
    button.addEventListener("click", () => {
      selectReview(currentReview + Number(button.dataset.reviewsStep));
    });
  });

  toggle.addEventListener("click", () => {
    if (reducedMotion.matches) return;
    const resume = !isPlaying();
    isPaused = !resume;
    if (resume) {
      disclosures.forEach((details) => {
        if (details) details.open = false;
      });
      resetProgress();
    }
    update();
  });

  carousel.addEventListener("focusin", (event) => {
    if (event.target instanceof Element && event.target.matches(":focus-visible")) {
      isPaused = true;
    }
    resetProgress();
    update();
  });
  carousel.addEventListener("focusout", () => {
    // Let the browser finish moving focus before deciding whether to resume.
    queueMicrotask(update);
  });

  stage.addEventListener("pointerdown", (event) => {
    ignoreClickUntil = 0;
    if (event.pointerType === "mouse") return;
    touchPointers.add(event.pointerId);
    // A second touch cancels the gesture so pinching cannot select a review.
    if (!event.isPrimary || touchPointers.size > 1) {
      swipeStart = null;
      resetProgress();
      update();
      return;
    }
    swipeStart = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
    update();
  });
  stage.addEventListener("pointerup", (event) => {
    const wasTouch = touchPointers.delete(event.pointerId);
    if (!swipeStart || event.pointerId !== swipeStart.pointerId) {
      if (wasTouch) {
        resetProgress();
        update();
      }
      return;
    }
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    resetProgress();
    update();
    if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy) * 1.2) return;
    ignoreClickUntil = performance.now() + 400;
    selectReview(currentReview + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener("pointercancel", (event) => {
    touchPointers.delete(event.pointerId);
    if (swipeStart?.pointerId === event.pointerId) swipeStart = null;
    resetProgress();
    update();
  });

  reducedMotion.addEventListener("change", () => {
    positionReviews(false);
    update();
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
  update();
}
