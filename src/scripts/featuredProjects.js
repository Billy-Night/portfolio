// One GSAP proxy owns dragging, momentum, buttons, and snapping. Projects wrap
// around its continuous position without reordering slides or resetting scroll.
import { gsap } from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";

gsap.registerPlugin(Draggable, InertiaPlugin);

for (const gallery of document.querySelectorAll("[data-featured-gallery]")) {
  const track = gallery.querySelector("[data-gallery-track]");
  const controls = gallery.querySelector("[data-gallery-controls]");
  if (!(track instanceof HTMLElement) || !(controls instanceof HTMLElement)) continue;

  const slides = Array.from(track.querySelectorAll("[data-gallery-slide]"));
  const cards = slides.map((slide) => slide.querySelector("[data-gallery-card]"));
  const details = Array.from(gallery.querySelectorAll("[data-gallery-detail]"));
  const markers = Array.from(gallery.querySelectorAll("[data-gallery-marker]"));
  const status = gallery.querySelector("[data-gallery-status]");
  let selected = Number(gallery.getAttribute("data-initial")) || 0;
  const media = gsap.matchMedia();

  media.add(
    {
      reduced: "(prefers-reduced-motion: reduce)",
      full: "(prefers-reduced-motion: no-preference)",
    },
    (context) => {
      const reduced = context.conditions.reduced;
      const events = new AbortController();
      const proxy = document.createElement("div");
      const wrapIndex = gsap.utils.wrap(0, slides.length);
      const wrapOffset = gsap.utils.wrap(-slides.length / 2, slides.length / 2);
      let stride = 1;
      let width = 0;
      let goal = null;
      let navigation = null;
      let wheelTimer = 0;
      let lastDrag = -Infinity;
      let marked = -1;
      let draggable;

      // The native row remains the no-JavaScript fallback. In the enhanced
      // gallery only transforms move; CSS scroll snap has no competing say.
      track.setAttribute("data-gallery-enhanced", "");
      track.scrollLeft = 0;
      gsap.set(slides, { xPercent: -50 });
      const setters = slides.map((slide, index) => ({
        x: gsap.quickSetter(slide, "x", "px"),
        y: gsap.quickSetter(cards[index], "y", "px"),
        rotation: gsap.quickSetter(cards[index], "rotation", "deg"),
        scaleX: gsap.quickSetter(cards[index], "scaleX"),
        scaleY: gsap.quickSetter(cards[index], "scaleY"),
      }));

      function measure() {
        width = cards[0].offsetWidth;
        return slides[0].offsetWidth + parseFloat(getComputedStyle(track).columnGap);
      }

      function position() {
        return -Number(gsap.getProperty(proxy, "x")) / stride;
      }

      function mark(index) {
        if (marked === index) return;
        markers.forEach((marker, i) => {
          if (i === index) marker.setAttribute("aria-current", "true");
          else marker.removeAttribute("aria-current");
        });
        marked = index;
      }

      function render() {
        const current = position();
        slides.forEach((slide, index) => {
          const offset = wrapOffset(index - current);
          const distance = reduced ? 0 : Math.min(Math.abs(offset), 3);
          setters[index].x(offset * stride);
          setters[index].y(Math.pow(distance, 1.5) * width * 0.27);
          setters[index].rotation(reduced ? 0 : gsap.utils.clamp(-66, 66, offset * 23));
          setters[index].scaleX(1 - distance * 0.13);
          setters[index].scaleY(1 - distance * 0.13);
          slide.style.zIndex = String(10 - Math.round(Math.abs(offset) * 2));
        });
        mark(wrapIndex(Math.round(current)));
      }

      function settle(announce = true) {
        goal = null;
        const index = wrapIndex(Math.round(position()));
        details.forEach((detail, i) => {
          detail.hidden = i !== index;
        });
        if (announce && index !== selected && status) status.textContent = slides[index].ariaLabel;
        selected = index;
        render();
        draggable?.update();
      }

      function stop() {
        clearTimeout(wheelTimer);
        navigation?.kill();
        draggable?.tween?.kill();
        goal = null;
      }

      function go(step) {
        stop();
        goal = step;
        navigation = gsap.to(proxy, {
          x: -step * stride,
          duration: reduced ? 0 : 0.42,
          ease: "power3.out",
          overwrite: true,
          onUpdate: render,
          onComplete: settle,
        });
      }

      function navigate(direction) {
        // Repeated clicks build on the requested destination, even mid-tween.
        go((goal ?? Math.round(position())) + direction);
      }

      function choose(index) {
        const current = goal ?? Math.round(position());
        go(current + wrapOffset(index - wrapIndex(current)));
      }

      stride = measure();
      gsap.set(proxy, { x: -selected * stride });
      [draggable] = Draggable.create(proxy, {
        type: "x",
        trigger: track,
        cursor: "grab",
        activeCursor: "grabbing",
        dragClickables: true,
        allowContextMenu: true,
        allowNativeTouchScrolling: true,
        minimumMovement: 6,
        zIndexBoost: false,
        inertia: !reduced,
        throwResistance: 2200,
        minDuration: 0.2,
        maxDuration: 0.65,
        overshootTolerance: 0,
        snap: (value) => Math.round(value / stride) * stride,
        onPressInit() {
          stop();
          this.update();
        },
        onDragStart() {
          track.setAttribute("data-dragging", "");
        },
        onDrag: render,
        onThrowUpdate: render,
        onThrowComplete: settle,
        onRelease() {
          track.removeAttribute("data-dragging");
          // A press can interrupt button navigation as well as momentum.
          // Releasing without a drag must still settle on a whole project.
          if (!this.isThrowing && Math.abs(position() - Math.round(position())) > 0.001) {
            go(Math.round(position()));
          }
        },
        onDragEnd() {
          lastDrag = performance.now();
        },
      });

      // The detached proxy has no scroll dimensions. Explicitly keep the
      // visible trigger's horizontal gestures with Draggable; vertical
      // gestures and pinch zoom remain the browser's responsibility.
      gsap.set(track, { touchAction: "pan-y pinch-zoom" });

      const listen = (element, type, callback, options = {}) =>
        element.addEventListener(type, callback, { ...options, signal: events.signal });

      listen(gallery.querySelector("[data-gallery-previous]"), "click", () => navigate(-1));
      listen(gallery.querySelector("[data-gallery-next]"), "click", () => navigate(1));
      markers.forEach((marker, index) => listen(marker, "click", () => choose(index)));

      listen(
        track,
        "click",
        (event) => {
          const card = event.target.closest("[data-gallery-card]");
          if (!card) return;
          if (draggable.isDragging || performance.now() - lastDrag < 250) {
            event.preventDefault();
            return;
          }
          const index = cards.indexOf(card);
          if (index !== wrapIndex(Math.round(position()))) {
            event.preventDefault();
            choose(index);
          }
        },
        { capture: true },
      );

      listen(track, "focusin", (event) => {
        const index = cards.indexOf(event.target);
        if (index !== -1 && event.target.matches(":focus-visible")) choose(index);
      });
      listen(track, "keydown", (event) => {
        if (!cards.includes(event.target)) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          navigate(event.key === "ArrowLeft" ? -1 : 1);
        }
      });

      // Horizontal trackpad input shares the same position; vertical wheel and
      // touch gestures continue scrolling the page normally.
      listen(
        track,
        "wheel",
        (event) => {
          if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
          event.preventDefault();
          stop();
          const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? track.clientWidth : 1;
          gsap.set(proxy, { x: Number(gsap.getProperty(proxy, "x")) - event.deltaX * unit });
          render();
          wheelTimer = setTimeout(() => go(Math.round(position())), 120);
        },
        { passive: false },
      );

      const resize = new ResizeObserver(() => {
        const nextStride = measure();
        if (Math.abs(nextStride - stride) < 0.1) return;
        draggable.endDrag();
        stop();
        stride = nextStride;
        gsap.set(proxy, { x: -selected * stride });
        settle(false);
      });
      resize.observe(track);
      render();
      settle(false);
      controls.hidden = false;

      return () => {
        events.abort();
        resize.disconnect();
        stop();
        draggable.kill();
        gsap.killTweensOf(proxy);
        track.removeAttribute("data-dragging");
        track.removeAttribute("data-gallery-enhanced");
      };
    },
  );
  document.addEventListener("astro:before-swap", () => media.revert(), { once: true });
}
