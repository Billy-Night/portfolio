// Run: node scripts/dev/reviews_test.mjs
// Exercise the real carousel script with a fake DOM and clock. GSAP drawing is
// stubbed: these checks cover playback behaviour, not rendered animation/layout.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(
  new URL("../../src/scripts/reviews.js", import.meta.url),
  "utf8",
).replace(/^import \{ gsap \} from "gsap";\n/m, "");

function carousel({ reducedMotion = false } = {}) {
  let now = 0;
  let nextFrame = 0;
  let observer;
  const frames = new Map();
  const pendingToggles = new Set();

  class Element {
    constructor(tag = "div", classes = []) {
      this.tag = tag;
      this.classes = new Set(classes);
      this.children = [];
      this.listeners = new Map();
      this.attributes = new Map();
      this.dataset = {};
      this.style = {};
      this.focusVisible = false;
      this.expanded = false;
      this.classList = {
        toggle: (name, enabled) => (enabled ? this.classes.add(name) : this.classes.delete(name)),
        contains: (name) => this.classes.has(name),
      };
    }
    append(child) {
      child.parent = this;
      this.children.push(child);
      return child;
    }
    matches(selector) {
      if (selector === ":focus-visible") return this.focusVisible;
      if (selector === "[data-reviews-step]") return "reviewsStep" in this.dataset;
      return selector.startsWith(".") ? this.classes.has(selector.slice(1)) : this.tag === selector;
    }
    closest(selector) {
      return this.matches(selector) ? this : (this.parent?.closest(selector) ?? null);
    }
    querySelectorAll(selector) {
      return this.children.flatMap((child) => [
        ...(child.matches(selector) ? [child] : []),
        ...child.querySelectorAll(selector),
      ]);
    }
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] ?? null;
    }
    setAttribute(name, value) {
      this.attributes.set(name, value);
    }
    getAttribute(name) {
      return this.attributes.get(name) ?? null;
    }
    addEventListener(type, callback) {
      const callbacks = this.listeners.get(type) ?? [];
      callbacks.push(callback);
      this.listeners.set(type, callbacks);
    }
    dispatch(type, data = {}) {
      const event = {
        target: this,
        prevented: false,
        preventDefault() {
          this.prevented = true;
        },
        ...data,
      };
      for (let node = this; node; node = node.parent) {
        node.listeners.get(type)?.forEach((callback) => callback(event));
      }
      return event;
    }
    click() {
      const event = this.dispatch("click");
      if (this.tag === "summary" && !event.prevented) this.parent.open = !this.parent.open;
    }
    contains(target) {
      for (let node = target; node; node = node.parent) if (node === this) return true;
      return false;
    }
    focus() {
      document.activeElement = this;
      this.dispatch("focusin");
    }
    get open() {
      return this.expanded;
    }
    set open(value) {
      if (this.expanded === value) return;
      this.expanded = value;
      pendingToggles.add(this);
    }
    getTotalLength() {
      return 100;
    }
  }

  const document = new Element("document");
  document.hidden = false;
  document.activeElement = null;
  const root = document.append(new Element("section", ["reviews"]));
  const stage = root.append(new Element("div", ["reviews__stage"]));
  const toggle = stage.append(new Element("button", ["reviews__toggle"]));
  toggle.dataset = { labelPause: "Pause the reviews", labelPlay: "Play the reviews" };
  const playIcon = toggle.append(new Element("path", ["reviews__play"]));
  const pauseIcon = toggle.append(new Element("g", ["reviews__pause"]));
  const ring = toggle.append(new Element("circle", ["reviews__play-ring"]));
  const items = Array.from({ length: 3 }, () =>
    stage.append(new Element("div", ["reviews__item"])),
  );
  const details = items.map((item) => item.append(new Element("details")));
  const summaries = details.map((detail) => detail.append(new Element("summary")));
  const controls = root.append(new Element("div", ["reviews__controls"]));
  const previous = controls.append(new Element("button"));
  previous.dataset.reviewsStep = "-1";
  const next = controls.append(new Element("button"));
  next.dataset.reviewsStep = "1";
  const counter = root.append(new Element("span", ["reviews__count"]));
  const status = root.append(new Element("p", ["reviews__status"]));
  status.dataset.template = "Review {n} of {total}";
  const preference = new Element();
  preference.matches = reducedMotion;
  const timeline = {
    to() {
      return this;
    },
    set() {
      return this;
    },
    kill() {},
  };

  vm.runInNewContext(source, {
    document,
    Element,
    window: { matchMedia: () => preference },
    performance: { now: () => now },
    gsap: {
      set: (element, values) => Object.assign(element.style, values),
      timeline: () => timeline,
    },
    requestAnimationFrame: (callback) => {
      frames.set(++nextFrame, callback);
      return nextFrame;
    },
    cancelAnimationFrame: (id) => frames.delete(id),
    IntersectionObserver: class {
      constructor(callback) {
        observer = callback;
      }
      observe() {}
    },
  });

  function flush() {
    let remaining = 20;
    while (pendingToggles.size) {
      assert(remaining-- > 0, "disclosure toggles settle");
      const pending = [...pendingToggles];
      pendingToggles.clear();
      pending.forEach((detail) => detail.dispatch("toggle"));
    }
  }
  function advance(ms, interval = 20) {
    flush();
    const until = now + ms;
    while (now < until) {
      now += Math.min(interval, until - now);
      const callbacks = [...frames.values()];
      frames.clear();
      callbacks.forEach((callback) => callback(now));
      flush();
      assert(frames.size <= 1, "only one autoplay frame loop is running");
    }
  }
  function frameBeforeToggle(ms = 20) {
    now += ms;
    const callbacks = [...frames.values()];
    frames.clear();
    callbacks.forEach((callback) => callback(now));
  }
  return {
    stage,
    toggle,
    items,
    details,
    summaries,
    next,
    previous,
    counter,
    status,
    ring,
    playIcon,
    pauseIcon,
    advance,
    frameBeforeToggle,
    running: () => frames.size > 0,
    flush,
    active: () => items.findIndex((item) => item.classList.contains("reviews__item--active")),
    visible(value) {
      observer([{ isIntersecting: value }]);
    },
    hidden(value) {
      document.hidden = value;
      document.dispatch("visibilitychange");
    },
    keyboardFocus(element) {
      element.focusVisible = true;
      element.focus();
    },
    reduceMotion() {
      preference.matches = true;
      preference.dispatch("change");
    },
  };
}

const tests = [
  [
    "autoplay starts on screen and wraps through every review",
    () => {
      const page = carousel();
      page.advance(10000);
      assert.equal(page.active(), 0);
      page.visible(true);
      for (const expected of [1, 2, 0]) {
        page.advance(5040);
        assert.equal(page.active(), expected);
      }
      assert.equal(page.counter.textContent, "1 / 3");
      assert.equal(
        page.status.textContent,
        undefined,
        "autoplay does not announce unsolicited changes",
      );
    },
  ],
  [
    "hovering and clicking the center card do not pause autoplay",
    () => {
      const page = carousel();
      page.visible(true);
      page.stage.dispatch("pointerenter", { pointerType: "mouse" });
      page.items[0].click();
      page.advance(5040);
      assert.equal(page.active(), 1);
      assert.equal(page.toggle.getAttribute("aria-label"), "Pause the reviews");
    },
  ],
  [
    "pointer arrow navigation resets the timer and keeps autoplay running",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(3000);
      page.next.focus();
      page.next.click();
      assert.equal(page.active(), 1);
      assert.equal(page.status.textContent, "Review 2 of 3");
      page.advance(3000);
      assert.equal(page.active(), 1);
      page.advance(2040);
      assert.equal(page.active(), 2);
    },
  ],
  [
    "side-card selection and touch swipes keep autoplay running",
    () => {
      const page = carousel();
      page.visible(true);
      page.items[1].click();
      page.advance(5040);
      assert.equal(page.active(), 2);
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      assert.equal(page.active(), 0);
      page.items[0].click(); // Synthetic click after a swipe is ignored.
      page.advance(5040);
      assert.equal(page.active(), 1);
    },
  ],
  [
    "explicit pause survives navigation until play is requested",
    () => {
      const page = carousel();
      page.visible(true);
      assert(page.pauseIcon.classList.contains("reviews__pause--active"));
      assert(page.playIcon.classList.contains("reviews__play--hidden"));
      page.toggle.click();
      assert.equal(page.toggle.getAttribute("aria-label"), "Play the reviews");
      assert(!page.playIcon.classList.contains("reviews__play--hidden"));
      page.next.click();
      page.advance(10000);
      assert.equal(page.active(), 1);
      page.toggle.click();
      page.advance(5040);
      assert.equal(page.active(), 2);
    },
  ],
  [
    "expanded reviews pause and closing them resumes a fresh countdown",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(3000);
      page.summaries[0].click();
      page.flush();
      assert.equal(page.toggle.getAttribute("aria-label"), "Play the reviews");
      page.advance(10000);
      assert.equal(page.active(), 0);
      page.summaries[0].click();
      page.flush();
      page.advance(3000);
      assert.equal(page.active(), 0);
      page.advance(2040);
      assert.equal(page.active(), 1);
    },
  ],
  [
    "opening a full review synchronizes playback before the queued toggle event",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(4980);
      page.summaries[0].click();
      page.frameBeforeToggle();
      assert.equal(page.running(), false);
      assert.equal(page.toggle.getAttribute("aria-label"), "Play the reviews");
      assert.equal(page.active(), 0);
      page.flush();
      page.summaries[0].click();
      page.flush();
      assert.equal(page.running(), true);
      assert.equal(page.toggle.getAttribute("aria-label"), "Pause the reviews");
      page.advance(5040);
      assert.equal(page.active(), 1);
    },
  ],
  [
    "closing a full review keeps the control paused until the carousel is visible",
    () => {
      const page = carousel();
      page.visible(true);
      page.summaries[0].click();
      page.flush();
      page.visible(false);
      page.summaries[0].click();
      page.flush();
      assert.equal(page.running(), false);
      assert.equal(page.toggle.getAttribute("aria-label"), "Play the reviews");
      page.visible(true);
      assert.equal(page.running(), true);
      assert.equal(page.toggle.getAttribute("aria-label"), "Pause the reviews");
      page.advance(5040);
      assert.equal(page.active(), 1);
    },
  ],
  [
    "keyboard interaction pauses until the visitor presses play",
    () => {
      const page = carousel();
      page.visible(true);
      page.keyboardFocus(page.next);
      page.next.click();
      page.advance(10000);
      assert.equal(page.active(), 1);
      page.toggle.click();
      page.advance(5040);
      assert.equal(page.active(), 2);
    },
  ],
  [
    "background and offscreen time do not skip reviews on return",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(2000);
      page.hidden(true);
      page.advance(60000);
      assert.equal(page.active(), 0);
      page.hidden(false);
      page.advance(3040);
      assert.equal(page.active(), 1);
      page.visible(false);
      page.advance(60000);
      assert.equal(page.active(), 1);
      page.visible(true);
      page.advance(5040);
      assert.equal(page.active(), 2);
    },
  ],
  [
    "autoplay counts real time at low frame rates",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(6000, 1000);
      assert.equal(page.active(), 1);
    },
  ],
  [
    "reduced motion stays paused until explicit play, including preference changes",
    () => {
      const page = carousel({ reducedMotion: true });
      page.visible(true);
      page.advance(10000);
      assert.equal(page.active(), 0);
      page.toggle.click();
      page.advance(5040);
      assert.equal(page.active(), 1);
      page.reduceMotion();
      page.advance(10000);
      assert.equal(page.active(), 1);
    },
  ],
];

for (const [name, run] of tests) {
  run();
  console.log(`PASS ${name}`);
}
console.log(`${tests.length} passed, 0 failed`);
