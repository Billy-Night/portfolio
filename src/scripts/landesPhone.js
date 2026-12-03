// Landes page phone: swap the screen image and the text beside it as the section scrolls.
// Used by src/components/landes/LandesPhone.astro.

const phoneImage = document.querySelector(".landes-phone__image");
const phoneSection = document.querySelector(".landes-phone");
const phoneTexts = document.querySelectorAll(".landes-phone__text");

if (phoneImage && phoneSection && phoneTexts.length > 0) {
  // The image URLs for the three screens, provided by LandesPhone.astro in the page's language
  const screens = JSON.parse(phoneImage.dataset.screens || "[]");

  // The first text and screen are the ones in the HTML
  let currentIndex = 0;

  function updatePhoneScreen() {
    const rect = phoneSection.getBoundingClientRect();
    // 0 when the section's top reaches the bottom of the screen, 1 when its bottom leaves the top
    const progress = (window.innerHeight - rect.top) / (window.innerHeight + rect.height);

    const newIndex = Math.min(progress > 0.6 ? 2 : progress > 0.4 ? 1 : 0, phoneTexts.length - 1);
    // Nothing is touched unless the section has moved on to another text
    if (newIndex === currentIndex) return;

    phoneTexts[currentIndex].classList.remove("is-active");
    phoneTexts[newIndex].classList.add("is-active");
    if (screens[newIndex]) phoneImage.src = screens[newIndex];
    currentIndex = newIndex;
  }

  // Scrolling is only followed while the section is on screen
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      window.addEventListener("scroll", updatePhoneScreen, { passive: true });
    } else {
      window.removeEventListener("scroll", updatePhoneScreen);
    }
    updatePhoneScreen();
  }).observe(phoneSection);
}
