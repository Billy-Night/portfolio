// Optional effect on the menu's page links: when the pointer or the keyboard
// reaches a link, its letters scramble into random characters and then resolve
// back into the word from left to right.
//
// TO REMOVE IT: delete this file and its one import line in header.js. Nothing
// else refers to it: it adds no markup or styles to Header.astro.
//
// GSAP's SplitText wraps each letter in its own <span> so it can change alone.
// It also gives the link an aria-label with the whole word and hides the
// letter spans from screen readers, so the link still reads as one word.

import { gsap } from "gsap";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(SplitText);

// Scramble, on hover or keyboard focus
const SCRAMBLE_DURATION = 0.6; // seconds until the last letter is back
const SCRAMBLE_STEP = 0.045; // the random characters change this often
const SCRAMBLE_CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const menu = document.querySelector(".menu");
const links = menu ? [...menu.querySelectorAll(".menu__link")] : [];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// With reduced motion the links are left exactly as they are
if (links.length && !reducedMotion.matches) {
  links.forEach((link) => {
    const { chars } = SplitText.create(link, { type: "words, chars", tag: "span" });

    // The menu's font gives every character the same width, so swapping
    // characters does not make the word change size.
    const letters = chars.map((char) => char.textContent);
    const randomCharacter = () =>
      SCRAMBLE_CHARACTERS[Math.floor(Math.random() * SCRAMBLE_CHARACTERS.length)];

    let scramble;
    const playScramble = () => {
      if (scramble?.isActive()) return;
      const state = { progress: 0 };
      let lastStep = -1;
      scramble = gsap.to(state, {
        progress: 1,
        duration: SCRAMBLE_DURATION,
        ease: "none",
        onUpdate: () => {
          // Change the characters in steps, not on every frame, so each one can be seen
          const step = Math.floor(scramble.time() / SCRAMBLE_STEP);
          if (step === lastStep) return;
          lastStep = step;
          // Letters before this point are back; the rest are still random
          const resolved = Math.floor(state.progress * letters.length);
          chars.forEach((char, i) => {
            char.textContent = i < resolved ? letters[i] : randomCharacter();
          });
        },
        onComplete: () => chars.forEach((char, i) => (char.textContent = letters[i])),
      });
    };

    link.addEventListener("pointerenter", (e) => {
      // Not on touch screens, where "entering" a link is the tap that follows it
      if (e.pointerType === "mouse") playScramble();
    });
    link.addEventListener("focus", () => {
      if (link.matches(":focus-visible")) playScramble();
    });
  });
}
