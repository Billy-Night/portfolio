// Homepage FAQ: answers sit beside the questions on desktop and below them on mobile.
// Used by src/components/home/HomeFaq.astro in both languages.

document.querySelectorAll(".faq").forEach((faq) => {
  const questions = faq.querySelector(".faq__questions");
  const answerContainer = faq.querySelector(".faq__answers");
  const buttons = [...faq.querySelectorAll(".faq__button")];
  const answers = [...faq.querySelectorAll(".faq__answer")];
  const mobile = window.matchMedia("(max-width: 800px)");
  let selectedButton = buttons.find((button) => button.getAttribute("aria-selected") === "true");

  function select(button) {
    selectedButton = button;
    buttons.forEach((item, index) => {
      const selected = item === button;
      item.setAttribute(mobile.matches ? "aria-expanded" : "aria-selected", String(selected));
      item.tabIndex = mobile.matches || selected ? 0 : -1;
      if (selected) {
        answers[index].removeAttribute("hidden");
        answers[index].tabIndex = 0;
      } else {
        answers[index].setAttribute("hidden", mobile.matches ? "" : "until-found");
        answers[index].removeAttribute("tabindex");
      }
    });
  }

  function updateLayout() {
    questions.setAttribute("role", mobile.matches ? "group" : "tablist");
    if (mobile.matches) {
      questions.removeAttribute("aria-orientation");
    } else {
      questions.setAttribute("aria-orientation", "vertical");
    }

    buttons.forEach((button, index) => {
      button.removeAttribute(mobile.matches ? "aria-selected" : "aria-expanded");
      if (mobile.matches) {
        button.removeAttribute("role");
        button.after(answers[index]);
      } else {
        button.setAttribute("role", "tab");
        answerContainer.append(answers[index]);
      }
      answers[index].setAttribute("role", mobile.matches ? "region" : "tabpanel");
    });
    select(selectedButton);
  }

  updateLayout();
  mobile.addEventListener("change", updateLayout);

  questions.addEventListener("click", (event) => {
    const button = event.target.closest(".faq__button");
    if (button) select(button);
  });

  // Desktop tabs select on focus; mobile buttons open on activation.
  questions.addEventListener("focusin", (event) => {
    const button = event.target.closest(".faq__button");
    if (button && !mobile.matches) select(button);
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
