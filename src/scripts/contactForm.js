// Contact form: show the fields that fit the chosen reason, and send the form to
// /api/contact (the Netlify function in netlify/functions/contact.js, which forwards it to Make).
// Used by src/components/contact/ContactForm.astro.

const contactForm = document.querySelector("#contact-form");
const reasonField = document.querySelector("#reason");

// The groups of fields that depend on the chosen reason
const projectFields = document.querySelector("#form-project-fields");
const websiteGroups = document.querySelectorAll("#website-budget-form, #pref-time-website");
const seoGroups = document.querySelectorAll(
  "#seo-objective-form, #SEO-budget-form, #pref-time-seo",
);

const submitButton = contactForm?.querySelector('[type="submit"]');
// Where the result is written, and the two results it can show
const statusRegion = document.querySelector(".form-status");
const successMessage = document.querySelector(".form-status-pass");
const errorMessage = document.querySelector(".form-status-error");

/**
 * Show or hide a group of fields. The fields of a hidden group are switched
 * off: the browser then neither checks them nor sends them, so a value left in
 * a field the visitor can no longer see cannot block the form or be sent.
 */
function setShown(group, shown) {
  group.classList.toggle("hide-element", !shown);
  group.querySelectorAll("input, select, textarea").forEach((field) => {
    field.disabled = !shown;
  });
}

function showFieldsForReason() {
  const reason = reasonField.value;
  const isProject = reason !== "" && reason !== "general-question";

  // First the whole block, then the groups inside it: the order matters,
  // because both switch the same fields on and off.
  setShown(projectFields, isProject);
  websiteGroups.forEach((group) => setShown(group, isProject && reason !== "seo"));
  seoGroups.forEach((group) => setShown(group, isProject && reason === "seo"));
}

if (reasonField && projectFields) {
  reasonField.addEventListener("change", showFieldsForReason);
  // Also now: after a reload, the browser may have kept the reason chosen before
  showFieldsForReason();
}

/** Write a result where screen readers announce it: a plain text, or a copy of one of the two result messages */
function showStatus(message) {
  if (!statusRegion) return;
  if (typeof message === "string") {
    statusRegion.textContent = message;
  } else {
    statusRegion.replaceChildren(...message.cloneNode(true).childNodes);
  }
}

if (contactForm) {
  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // One send at a time: a second press while the first is on its way does nothing
    if (submitButton?.disabled) return;

    const form = e.target;
    const formData = new FormData(form);
    // From now on the result is shown by this script (see the styles in ContactForm.astro)
    form.dataset.handled = "";

    // Honeypot (client-side). A person never sees that field; if it is filled
    // in all the same, they are shown the error with the email address.
    if (formData.get("web-check") !== "") {
      console.error(new Error("Bot detected"));
      showStatus(errorMessage);
      return;
    }

    const payload = {
      formName: formData.get("form-name"),
      honeypot: formData.get("web-check"),

      name: formData.get("name"),
      email: formData.get("email"),
      reason: formData.get("reason"),
      message: formData.get("message"),

      business: formData.get("business") || null,
      url: formData.get("url") || null,

      seoFeatures: formData.getAll("seo-features[]"),
      seoBudget: formData.get("seo-budget") || null,
      seoTimeline: formData.get("seo-timeline") || null,

      webBudget: formData.get("web-budget") || null,
      webTimeline: formData.get("web-timeline") || null,
    };

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.setAttribute("aria-busy", "true");
    }
    showStatus(statusRegion?.dataset.sending || "");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const err = await response.json().catch(async () => await response.text());
        throw new Error(typeof err === "string" ? err : err.error || "Unknown error");
      }

      showStatus(successMessage);
      form.reset();
      // The reason is back on "Select an option": hide the project fields again
      if (reasonField && projectFields) showFieldsForReason();
    } catch (err) {
      console.error(err);
      showStatus(errorMessage);
    } finally {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.removeAttribute("aria-busy");
      }
    }
  });
}
