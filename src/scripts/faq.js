// Homepage FAQ: a click on a question opens its answer, and a second click closes it.
// Each question opens and closes on its own, so nothing moves under the reader.
// Used by src/components/home/HomeFaq.astro.

const faq = document.querySelector(".faq");

if (faq) {
  function setOpen(button, answer, open) {
    button.classList.toggle("is-active", open);
    // Tells screen readers whether this question's answer is showing
    button.setAttribute("aria-expanded", String(open));
    if (open) {
      answer.removeAttribute("hidden");
    } else {
      // Hidden, and still searched by the browser's "find in page"
      answer.setAttribute("hidden", "until-found");
    }
  }

  const buttonOf = (answer) => faq.querySelector(`[aria-controls="${answer.id}"]`);

  faq.addEventListener("click", (event) => {
    const button = event.target.closest(".faq__button");
    if (!button) return;

    const answer = document.getElementById(button.getAttribute("aria-controls"));
    if (!answer) return;

    setOpen(button, answer, button.getAttribute("aria-expanded") !== "true");
  });

  // "Find in page" opens a closed answer that holds the words searched for:
  // its question must then say that it is open.
  faq.addEventListener("beforematch", (event) => {
    const answer = event.target.closest(".faq__answer");
    const button = answer && buttonOf(answer);
    if (button) setOpen(button, answer, true);
  });
}
