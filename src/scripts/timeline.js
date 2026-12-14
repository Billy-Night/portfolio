// One scroll-driven progress value keeps the line and dot together. Each step
// has a reusable reveal timeline, played/reversed when the dot reaches its connection.
// Shared by the homepage process and the About journey, in both languages.
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const timelines = new Map();

// Work in CSS pixels: the route bends between the actual card edges instead
// of stretching one drawing to fit every screen and language.
function createRoute(width, height, boxes, mobile) {
  const clearance = gsap.utils.clamp(10, 20, width * 0.015);
  const left = mobile ? 8 : Math.max(8, Math.min(...boxes.map((box) => box.left)) - clearance);
  const right = Math.min(width - 8, Math.max(...boxes.map((box) => box.right)) + clearance);
  let x = width / 2;
  let y = 8;
  let route = `M ${x} ${y}`;

  // Vertical tangents make every bend meet the straight card-side runs
  // smoothly, even when translated text changes the height of a card.
  const bendTo = (nextX, nextY) => {
    const middle = (y + nextY) / 2;
    route += ` C ${x} ${middle} ${nextX} ${middle} ${nextX} ${nextY}`;
    x = nextX;
    y = nextY;
  };

  boxes.forEach((box, index) => {
    const side = mobile || index % 2 === 0 ? left : right;
    if (mobile && index > 0) {
      // A small wave stays in the reserved mobile gutter, clear of the text.
      bendTo(left + Math.min(12, width * 0.035), (y + box.top) / 2);
    }
    bendTo(side, box.top);
    route += ` L ${side} ${box.bottom}`;
    y = box.bottom;
  });
  bendTo(width / 2, height - 8);
  return route;
}

function initTimelines() {
  for (const root of document.querySelectorAll(".timeline")) {
    if (timelines.has(root)) continue;

    const body = root.querySelector(".timeline__body");
    const svg = root.querySelector(".timeline__svg");
    const path = root.querySelector(".timeline__line");
    const dot = root.querySelector(".timeline__dot");
    if (!body || !svg || !path || !dot) continue;

    const originalViewBox = svg.getAttribute("viewBox");
    const originalPath = path.getAttribute("d");
    const isProcess = root.hasAttribute("data-timeline-connectors");
    const connections = [...svg.querySelectorAll(".timeline__connection")].map((group) => ({
      headingLine: group.querySelector(".timeline__connector--heading"),
      detailsLine: group.querySelector(".timeline__connector--details"),
      marker: group.querySelector(".timeline__connection-dot"),
    }));
    const media = gsap.matchMedia();
    timelines.set(root, media);

    media.add(
      {
        desktop: "(min-width: 561px)",
        mobile: "(max-width: 560px)",
        reduced: "(prefers-reduced-motion: reduce)",
      },
      (context) => {
        const { mobile, reduced } = context.conditions;

        // Track the initial styles and dot attributes for matchMedia cleanup.
        gsap.set(path, { strokeDasharray: 0, strokeDashoffset: 0 });
        gsap.set(dot, { attr: { cx: 0, cy: 0 } });

        const steps = [...root.querySelectorAll(".timeline__step")]
          .map((step, index) => {
            const content = step.querySelector(".timeline__step-heading");
            if (!content) return null;

            // Home: a heading followed by three points. About: individual
            // words. The HTML remains fully readable if JavaScript is absent.
            const children = [...content.querySelectorAll("h3, .timeline__points > li, span")];
            const titlePanel = content.querySelector(".timeline__step-title");
            const detailsPanel = content.querySelector(".timeline__step-details");
            const connection = connections[index];
            const hasPanels = connection && titlePanel && detailsPanel;
            const targets = hasPanels
              ? [titlePanel, detailsPanel]
              : children.length
                ? children
                : [content];
            if (connection) {
              gsap.set(connection.marker, {
                opacity: reduced ? 1 : 0,
                attr: { r: reduced ? 5 : 0 },
              });
              gsap.set([connection.headingLine, connection.detailsLine], {
                strokeDashoffset: reduced ? 0 : 1,
              });
            }
            let reveal = null;
            if (!reduced) {
              // Hide each complete process box so its background and text
              // appear together. Keep the panels still for connector measurement.
              gsap.set(targets, { opacity: 0, ...(hasPanels ? {} : { y: mobile ? 12 : 20 }) });
              reveal = gsap.timeline({ paused: true });
              if (hasPanels) {
                // Both paths use a normalized length of 1. Keep fractional
                // offsets so each connector draws smoothly between panels.
                const draw = { strokeDashoffset: 0, autoRound: false, ease: "power2.inOut" };
                reveal
                  .to(connection.marker, {
                    opacity: 1,
                    attr: { r: 5 },
                    duration: 0.18,
                    ease: "power2.out",
                  })
                  .to(connection.headingLine, { ...draw, duration: 0.2 }, "<")
                  .addLabel("heading")
                  .to(titlePanel, { opacity: 1, duration: 0.45, ease: "sine.inOut" })
                  .to(connection.detailsLine, { ...draw, duration: 0.2 }, "heading")
                  .addLabel("details", ">")
                  .to(
                    detailsPanel,
                    {
                      opacity: 1,
                      duration: 0.45,
                      ease: "sine.inOut",
                    },
                    "details",
                  );
              } else
                reveal.to(targets, {
                  opacity: 1,
                  y: 0,
                  duration: 0.45,
                  stagger: mobile ? 0.08 : 0.1,
                  ease: "power2.out",
                });
            }
            return {
              step,
              reveal,
              connection,
              titlePanel,
              detailsPanel,
              triggerY: 0,
              active: false,
            };
          })
          .filter(Boolean);

        const state = { progress: reduced ? 1 : 0 };
        const setOffset = gsap.quickSetter(path, "strokeDashoffset");
        let pathLength = 0;
        let height = 0;
        let width = 0;
        let initializing = true;

        function measure() {
          const rect = body.getBoundingClientRect();
          height = rect.height;
          width = rect.width;
          const boxes = steps.map((item) => {
            const stepRect = item.step.getBoundingClientRect();
            // Measure the static panels, not the text moving inside them.
            const titleRect = item.titlePanel?.getBoundingClientRect();
            const detailsRect = item.detailsPanel?.getBoundingClientRect();
            // Stacked mobile rows connect at the heading, before the bullets.
            const triggerRect = isProcess && mobile && titleRect ? titleRect : stepRect;
            item.triggerY = triggerRect.top - rect.top + triggerRect.height / 2;
            return {
              left: stepRect.left - rect.left,
              right: stepRect.right - rect.left,
              top: stepRect.top - rect.top,
              bottom: stepRect.bottom - rect.top,
              titleLeft: titleRect ? titleRect.left - rect.left : stepRect.left - rect.left,
              titleRight: titleRect ? titleRect.right - rect.left : stepRect.right - rect.left,
              titleCentre: titleRect ? titleRect.left - rect.left + titleRect.width / 2 : 0,
              titleBottom: titleRect ? titleRect.bottom - rect.top : 0,
              detailsLeft: detailsRect ? detailsRect.left - rect.left : stepRect.right - rect.left,
              detailsTop: detailsRect ? detailsRect.top - rect.top : 0,
            };
          });

          // One SVG unit is one CSS pixel, so curves, stroke and dot keep
          // their proportions on wide screens, phones and tall French cards.
          svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
          path.setAttribute(
            "d",
            isProcess ? `M 8 8 V ${height - 8}` : createRoute(width, height, boxes, mobile),
          );
          pathLength = path.getTotalLength();
          path.style.strokeDasharray = String(pathLength);
          boxes.forEach((box, index) => {
            const connection = steps[index].connection;
            if (!connection) return;
            const y = steps[index].triggerY;
            connection.marker.setAttribute("cx", "8");
            connection.marker.setAttribute("cy", y);
            connection.headingLine.setAttribute("d", `M 8 ${y} H ${box.titleLeft}`);
            connection.detailsLine.setAttribute(
              "d",
              mobile
                ? `M ${box.titleCentre} ${box.titleBottom} V ${box.detailsTop}`
                : `M ${box.titleRight} ${y} H ${box.detailsLeft}`,
            );
          });
        }

        function render(settle = false) {
          const length = pathLength * state.progress;
          const point = path.getPointAtLength(length);
          setOffset(pathLength - length);
          dot.setAttribute("cx", point.x);
          dot.setAttribute("cy", point.y);

          // Layout is cached at refresh, so scrolling needs no layout reads.
          if (reduced) return;
          steps.forEach((item) => {
            const active = point.y >= item.triggerY;
            if (initializing || settle) item.reveal.progress(active ? 1 : 0).pause();
            else if (active !== item.active) {
              if (active) item.reveal.play();
              else item.reveal.reverse();
            }
            item.active = active;
          });
        }

        measure();
        if (!reduced) {
          gsap.to(state, {
            progress: 1,
            duration: 1,
            // The process rail follows a steady viewport position, so every
            // row connects while it is in view, including the final one.
            ease: isProcess ? "none" : (progress) => Math.pow(progress, 1.1),
            onUpdate: render,
            scrollTrigger: {
              trigger: body,
              start: isProcess ? "top 70%" : "top 90%",
              end: isProcess ? "bottom 70%" : "80% top",
              scrub: true,
              onRefresh: () => {
                measure();
                // A new route can cross a different step at the same scroll
                // position. Settle its text immediately instead of replaying.
                render(true);
              },
            },
          });
        }
        render();
        initializing = false;

        // Font loading and text wrapping can move the steps without a window
        // resize. Debounce refreshes; transforms do not resize the body.
        const refresh = gsap
          .delayedCall(0.15, () => {
            if (reduced) {
              measure();
              render();
            } else ScrollTrigger.refresh();
          })
          .pause();
        const queueRefresh = () => refresh.restart(true);
        const resize = new ResizeObserver(([entry]) => {
          if (
            Math.abs(entry.contentRect.height - height) > 0.5 ||
            Math.abs(entry.contentRect.width - width) > 0.5
          )
            queueRefresh();
        });
        resize.observe(body);
        document.fonts.addEventListener("loadingdone", queueRefresh);

        return () => {
          resize.disconnect();
          document.fonts.removeEventListener("loadingdone", queueRefresh);
          svg.setAttribute("viewBox", originalViewBox);
          path.setAttribute("d", originalPath);
          connections.forEach(({ headingLine, detailsLine, marker }) => {
            headingLine.setAttribute("d", "M0 0");
            detailsLine.setAttribute("d", "M0 0");
            marker.setAttribute("cx", "0");
            marker.setAttribute("cy", "0");
          });
        };
      },
      root,
    );
  }
}

initTimelines();
document.addEventListener("astro:page-load", initTimelines);
document.addEventListener("astro:before-swap", () => {
  timelines.forEach((media) => media.revert());
  timelines.clear();
});
