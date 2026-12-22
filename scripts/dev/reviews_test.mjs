// Run: node scripts/dev/reviews_test.mjs
// Exercise the real carousel script with a fake DOM and clock. GSAP drawing is
// stubbed: these checks cover playback behaviour, not rendered animation/layout.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";

const typescriptSource = readFileSync(
  new URL("../../src/scripts/reviews.ts", import.meta.url),
  "utf8",
).replace(/^import \{ gsap \} from "gsap";\n/m, "");
const { outputText: source } = ts.transpileModule(typescriptSource, {
  compilerOptions: { target: ts.ScriptTarget.ESNext, module: ts.ModuleKind.ESNext },
});

function carousel({ reducedMotion = false } = {}) {
  let now = 0;
  let nextFrame = 0;
  let observer;
  const frames = new Map();
  const pendingToggles = new Set();
  const microtasks = [];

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
        ...(type.startsWith("pointer") ? { pointerId: 1, isPrimary: true } : {}),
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
      if (document.activeElement === this) return;
      document.activeElement?.dispatch("focusout", { relatedTarget: this });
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
  }

  const document = new Element("document");
  document.hidden = false;
  document.activeElement = null;
  const root = document.append(new Element("section", ["reviews"]));
  const toggle = root.append(new Element("button", ["reviews__toggle"]));
  toggle.dataset.labelPause = "Pause reviews";
  toggle.dataset.labelPlay = "Resume reviews";
  toggle.dataset.labelReduced = "Automatic rotation off";
  const stage = root.append(new Element("div", ["reviews__stage"]));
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
  const outside = document.append(new Element("button"));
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
    queueMicrotask: (callback) => microtasks.push(callback),
    IntersectionObserver: class {
      constructor(callback) {
        observer = callback;
      }
      observe() {}
    },
  });

  function flush() {
    while (microtasks.length) microtasks.shift()();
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
    toggle,
    outside,
    stage,
    items,
    details,
    summaries,
    next,
    previous,
    counter,
    status,
    advance,
    frameBeforeToggle,
    running: () => frames.size > 0,
    focused: () => document.activeElement,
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
    reduceMotion(value = true) {
      preference.matches = value;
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
    "two stationary touches cannot navigate in either release order",
    () => {
      for (const releaseOrder of [
        [1, 2],
        [2, 1],
      ]) {
        const page = carousel();
        page.visible(true);
        page.stage.dispatch("pointerdown", {
          pointerType: "touch",
          pointerId: 1,
          isPrimary: true,
          clientX: 200,
          clientY: 100,
        });
        page.stage.dispatch("pointerdown", {
          pointerType: "touch",
          pointerId: 2,
          isPrimary: false,
          clientX: 100,
          clientY: 100,
        });
        for (const pointerId of releaseOrder) {
          page.stage.dispatch("pointerup", {
            pointerType: "touch",
            pointerId,
            isPrimary: pointerId === 1,
            clientX: pointerId === 1 ? 200 : 100,
            clientY: 100,
          });
          assert.equal(page.active(), 0);
        }
        page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
        page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
        assert.equal(page.active(), 1, "single-finger swipes work after multitouch ends");
      }
    },
  ],
  [
    "a secondary touch entering the stage cannot start a swipe",
    () => {
      const page = carousel();
      page.visible(true);
      page.stage.dispatch("pointerdown", {
        pointerType: "touch",
        pointerId: 2,
        isPrimary: false,
        clientX: 200,
        clientY: 100,
      });
      page.stage.dispatch("pointerup", {
        pointerType: "touch",
        pointerId: 2,
        isPrimary: false,
        clientX: 100,
        clientY: 100,
      });
      assert.equal(page.active(), 0);
    },
  ],
  [
    "only the pointer that started a swipe can finish it",
    () => {
      const page = carousel();
      page.visible(true);
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.stage.dispatch("pointerup", {
        pointerType: "touch",
        pointerId: 2,
        isPrimary: false,
        clientX: 100,
        clientY: 100,
      });
      assert.equal(page.active(), 0);
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      assert.equal(page.active(), 1);
    },
  ],
  [
    "a cancelled swipe cannot navigate or block the next swipe",
    () => {
      const page = carousel();
      page.visible(true);
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.stage.dispatch("pointercancel", { pointerType: "touch" });
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      assert.equal(page.active(), 0);
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      assert.equal(page.active(), 1);
    },
  ],
  [
    "a swipe follow-up click cannot open the old review or undo navigation",
    () => {
      const page = carousel();
      page.visible(true);
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      assert.equal(page.active(), 1);
      page.summaries[0].click();
      page.flush();
      assert.equal(page.details[0].open, false);
      assert.equal(page.active(), 1);
      page.advance(5040);
      assert.equal(page.active(), 2);
    },
  ],
  [
    "a new touch after a swipe can open the selected review immediately",
    () => {
      const page = carousel();
      page.visible(true);
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 150, clientY: 100 });
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 150, clientY: 100 });
      page.summaries[1].click();
      page.advance(10000);
      assert.equal(page.details[1].open, true);
      assert.equal(page.active(), 1);
      assert.equal(page.running(), false);
    },
  ],
  [
    "swipe click suppression expires if the browser does not send a follow-up click",
    () => {
      const page = carousel();
      page.visible(true);
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      page.advance(500);
      page.summaries[1].click();
      page.flush();
      assert.equal(page.details[1].open, true);
      assert.equal(page.running(), false);
    },
  ],
  [
    "keyboard focus pauses rotation until explicitly resumed without moving focus",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(3000);
      page.keyboardFocus(page.summaries[0]);
      page.advance(10000);
      assert.equal(page.active(), 0);
      assert.equal(page.focused(), page.summaries[0]);
      assert.equal(page.running(), false);
      page.keyboardFocus(page.next);
      page.advance(10000);
      assert.equal(page.active(), 0);
      assert.equal(page.focused(), page.next);
      page.keyboardFocus(page.outside);
      page.advance(10000);
      assert.equal(page.active(), 0, "leaving the carousel does not resume rotation");
      page.keyboardFocus(page.toggle);
      page.toggle.click();
      page.advance(5040);
      assert.equal(page.active(), 1);
      assert.equal(page.focused(), page.toggle);
    },
  ],
  [
    "pointer focus keeps the review active until focus leaves and restarts the countdown",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(4980);
      page.summaries[0].focus();
      page.advance(10000);
      assert.equal(page.active(), 0);
      assert.equal(page.focused(), page.summaries[0]);
      assert.equal(page.items[0].getAttribute("aria-hidden"), "false");
      assert.equal(page.running(), false);
      page.next.focus();
      page.advance(3000);
      assert.equal(page.active(), 0);
      page.advance(2040);
      assert.equal(page.active(), 1);
      assert.equal(page.focused(), page.next);
      assert.equal(page.running(), true);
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
    "opening a full review stops autoplay before the queued toggle event",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(4980);
      page.summaries[0].click();
      page.frameBeforeToggle();
      assert.equal(page.running(), false);
      assert.equal(page.active(), 0);
      page.flush();
      page.summaries[0].click();
      page.flush();
      assert.equal(page.running(), true);
      page.advance(5040);
      assert.equal(page.active(), 1);
    },
  ],
  [
    "closing a full review resumes autoplay once the carousel is visible",
    () => {
      const page = carousel();
      page.visible(true);
      page.summaries[0].click();
      page.flush();
      page.visible(false);
      page.summaries[0].click();
      page.flush();
      assert.equal(page.running(), false);
      page.visible(true);
      assert.equal(page.running(), true);
      page.advance(5040);
      assert.equal(page.active(), 1);
    },
  ],
  [
    "closing a full review does not clear a keyboard pause",
    () => {
      const page = carousel();
      page.visible(true);
      page.keyboardFocus(page.summaries[0]);
      page.summaries[0].click();
      page.advance(10000);
      assert.equal(page.active(), 0);
      assert.equal(page.running(), false);
      page.summaries[0].click();
      page.advance(10000);
      assert.equal(page.details[0].open, false);
      assert.equal(page.active(), 0);
      assert.equal(page.focused(), page.summaries[0]);
      page.keyboardFocus(page.next);
      page.advance(5040);
      assert.equal(page.active(), 0);
      assert.equal(page.running(), false);
      assert.equal(page.focused(), page.next);
    },
  ],
  [
    "navigating away from an expanded review closes it and resumes autoplay",
    () => {
      const page = carousel();
      page.visible(true);
      page.summaries[0].click();
      page.advance(10000);
      page.next.click();
      page.flush();
      assert.equal(page.details[0].open, false);
      assert.equal(page.active(), 1);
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
    "a swipe spanning the autoplay deadline advances exactly one review",
    () => {
      const page = carousel();
      page.visible(true);
      page.advance(4980);
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.advance(10000);
      assert.equal(page.active(), 0, "the held gesture pauses autoplay");
      assert.equal(page.running(), false);
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      assert.equal(page.active(), 1);
      page.advance(3000);
      assert.equal(page.active(), 1, "the new review gets a fresh countdown");
      page.advance(2040);
      assert.equal(page.active(), 2);
    },
  ],
  [
    "taps, vertical gestures and cancellation resume a fresh countdown",
    () => {
      for (const [type, clientX, clientY] of [
        ["pointerup", 200, 100],
        ["pointerup", 190, 200],
        ["pointercancel", 100, 100],
      ]) {
        const page = carousel();
        page.visible(true);
        page.advance(4980);
        page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
        page.advance(10000);
        assert.equal(page.active(), 0);
        page.stage.dispatch(type, { pointerType: "touch", clientX, clientY });
        assert.equal(page.running(), true);
        page.advance(3000);
        assert.equal(page.active(), 0);
        page.advance(2040);
        assert.equal(page.active(), 1);
      }
    },
  ],
  [
    "multitouch holds autoplay until every touch has ended",
    () => {
      for (const releaseOrder of [
        [1, 2],
        [2, 1],
      ]) {
        const page = carousel();
        page.visible(true);
        page.advance(4980);
        page.stage.dispatch("pointerdown", {
          pointerType: "touch",
          pointerId: 1,
          clientX: 200,
          clientY: 100,
        });
        page.stage.dispatch("pointerdown", {
          pointerType: "touch",
          pointerId: 2,
          isPrimary: false,
          clientX: 100,
          clientY: 100,
        });
        page.advance(10000);
        assert.equal(page.active(), 0);
        page.stage.dispatch("pointerup", { pointerType: "touch", pointerId: releaseOrder[0] });
        page.advance(10000);
        assert.equal(page.active(), 0);
        assert.equal(page.running(), false);
        page.stage.dispatch("pointercancel", { pointerType: "touch", pointerId: releaseOrder[1] });
        page.advance(5040);
        assert.equal(page.active(), 1);
      }
    },
  ],
  [
    "keyboard focus on either arrow or the rotation control stops autoplay",
    () => {
      for (const control of ["previous", "next", "toggle"]) {
        const page = carousel();
        page.visible(true);
        page.advance(4980);
        page.keyboardFocus(page[control]);
        page.advance(10000);
        assert.equal(page.active(), 0);
        assert.equal(page.running(), false);
        assert.equal(page.toggle.textContent, "Resume reviews");
        if (control !== "toggle") {
          page[control].click();
          assert.equal(page.active(), control === "next" ? 1 : 2);
          page.advance(10000);
          assert.equal(page.active(), control === "next" ? 1 : 2);
        }
        page.keyboardFocus(page.outside);
        page.advance(10000);
        assert.equal(page.running(), false);
      }
    },
  ],
  [
    "the pause control persists through navigation and visibility changes until resumed",
    () => {
      const page = carousel();
      page.visible(true);
      assert.equal(page.toggle.hidden, false);
      assert.equal(page.toggle.textContent, "Pause reviews");
      page.advance(4980);
      page.toggle.focus();
      page.toggle.click();
      assert.equal(page.toggle.textContent, "Resume reviews");
      page.advance(10000);
      assert.equal(page.active(), 0);
      page.next.click();
      page.stage.dispatch("pointerdown", { pointerType: "touch", clientX: 200, clientY: 100 });
      page.stage.dispatch("pointerup", { pointerType: "touch", clientX: 100, clientY: 100 });
      page.hidden(true);
      page.visible(false);
      page.advance(10000);
      page.hidden(false);
      page.visible(true);
      page.advance(10000);
      assert.equal(page.active(), 2);
      assert.equal(page.running(), false);
      page.toggle.click();
      assert.equal(page.toggle.textContent, "Pause reviews");
      page.advance(3000);
      assert.equal(page.active(), 2);
      page.advance(2040);
      assert.equal(page.active(), 0);
    },
  ],
  [
    "resuming an expanded review closes it and starts a fresh countdown",
    () => {
      const page = carousel();
      page.visible(true);
      page.summaries[0].click();
      page.flush();
      assert.equal(page.toggle.textContent, "Resume reviews");
      page.toggle.focus();
      page.toggle.click();
      page.flush();
      assert.equal(page.details[0].open, false);
      assert.equal(page.toggle.textContent, "Pause reviews");
      page.advance(5040);
      assert.equal(page.active(), 1);
    },
  ],
  [
    "reduced motion disables autoplay and responds to preference changes",
    () => {
      const page = carousel({ reducedMotion: true });
      page.visible(true);
      assert.equal(page.toggle.disabled, true);
      assert.equal(page.toggle.textContent, "Automatic rotation off");
      page.toggle.click();
      page.advance(10000);
      assert.equal(page.active(), 0);
      page.next.click();
      assert.equal(page.active(), 1);
      page.reduceMotion(false);
      assert.equal(page.toggle.disabled, false);
      page.advance(5040);
      assert.equal(page.active(), 2);
      page.reduceMotion();
      page.advance(10000);
      assert.equal(page.active(), 2);
    },
  ],
];

for (const [name, run] of tests) {
  run();
  console.log(`PASS ${name}`);
}
console.log(`${tests.length} passed, 0 failed`);
