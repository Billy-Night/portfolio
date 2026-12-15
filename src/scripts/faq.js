// Homepage FAQ: one selected question on the left, its answer on the right.
// Used by src/components/home/HomeFaq.astro in both languages.

document.querySelectorAll(".faq").forEach((faq) => {
  const questions = faq.querySelector(".faq__questions");
  const buttons = [...faq.querySelectorAll(".faq__button")];
  const answers = [...faq.querySelectorAll(".faq__answer")];

  function select(button) {
    buttons.forEach((item, index) => {
      const selected = item === button;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      if (selected) {
        answers[index].removeAttribute("hidden");
        answers[index].tabIndex = 0;
      } else {
        answers[index].setAttribute("hidden", "until-found");
        answers[index].removeAttribute("tabindex");
      }
    });
  }

  questions.addEventListener("click", (event) => {
    const button = event.target.closest(".faq__button");
    if (button) select(button);
  });

  // Selection follows keyboard focus; Tab then reaches the visible answer.
  questions.addEventListener("focusin", (event) => {
    const button = event.target.closest(".faq__button");
    if (button) select(button);
  });

  questions.addEventListener("keydown", (event) => {
    const button = event.target.closest(".faq__button");
    if (!button || event.altKey || event.ctrlKey || event.metaKey) return;

    const index = buttons.indexOf(button);
    let next;
    switch (event.key) {
      case "ArrowDown":
        next = (index + 1) % buttons.length;
        break;
      case "ArrowUp":
        next = (index - 1 + buttons.length) % buttons.length;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = buttons.length - 1;
        break;
      default:
        return;
    }
    event.preventDefault();
    select(buttons[next]);
    buttons[next].focus();
  });

  // Keep the highlighted question in sync when find-in-page reveals an answer.
  faq.addEventListener("beforematch", (event) => {
    const answer = event.target.closest(".faq__answer");
    const index = answers.indexOf(answer);
    if (index !== -1) select(buttons[index]);
  });
});
