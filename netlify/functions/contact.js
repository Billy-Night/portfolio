// The contact form's backend. It checks what the form sent, passes it to Make,
// and emails the site owner if Make fails. The form normally sends JSON from
// src/scripts/contactForm.js. If that script did not load, the browser posts
// the form itself: the same checks apply, and the visitor is sent back to the
// contact page, where the result is shown.

/** The values of the "How can I help you?" list in ContactForm.astro */
const REASONS = new Set([
  "new-website",
  "improve-website",
  "project-discussion",
  "seo",
  "general-question",
]);

/** Every text field the form can send, with the longest value accepted */
const TEXT_FIELDS = {
  formName: 40,
  name: 100,
  email: 254,
  reason: 40,
  message: 5000,
  business: 150,
  url: 2048,
  seoBudget: 40,
  seoTimeline: 40,
  webBudget: 40,
  webTimeline: 40,
};

/** The form's field names, for a form posted by the browser itself */
const FORM_FIELD_NAMES = {
  formName: "form-name",
  honeypot: "web-check",
  name: "name",
  email: "email",
  reason: "reason",
  message: "message",
  business: "business",
  url: "url",
  seoBudget: "seo-budget",
  seoTimeline: "seo-timeline",
  webBudget: "web-budget",
  webTimeline: "web-timeline",
};

/**
 * Check what was sent and copy the known fields, and only those, into a new
 * object: nothing else is passed on to Make.
 * @param {unknown} body
 * @returns {{ error: string } | { data: Record<string, any> }}
 */
function clean(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { error: "Invalid request" };

  // The honeypot field is hidden from people: only a bot fills it in
  if (String(body.honeypot ?? "").trim()) return { error: "Invalid request" };

  /** @type {Record<string, any>} */
  const data = { honeypot: "" };
  for (const [key, maxLength] of Object.entries(TEXT_FIELDS)) {
    const value = body[key];
    if (value === undefined || value === null || value === "") {
      data[key] = null;
      continue;
    }
    if (typeof value !== "string") return { error: `Invalid ${key}` };
    if (value.length > maxLength) return { error: `${key} is too long` };
    data[key] = value;
  }

  if (!data.email) return { error: "Email is required" };
  if (!data.message) return { error: "Message is required" };
  if (!data.email.includes("@")) return { error: "Invalid email" };
  if (data.reason && !REASONS.has(data.reason)) return { error: "Invalid reason" };

  const features = body.seoFeatures ?? [];
  if (
    !Array.isArray(features) ||
    features.length > 10 ||
    features.some((feature) => typeof feature !== "string" || feature.length > 40)
  ) {
    return { error: "Invalid seoFeatures" };
  }
  data.seoFeatures = features;

  return { data };
}

/** Sent with every answer: it is never cached, never guessed to be another file type, and never readable by another site */
const RESPONSE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
};

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...RESPONSE_HEADERS, "Content-Type": "application/json" },
  });

// --- Alert when a message could not be delivered ---------------------------
//
// If Make cannot be reached or refuses the message, the visitor's enquiry would
// be lost without anyone knowing. This emails it to the site owner through
// Brevo (brevo.com), an email service that does not depend on Make.
//
// Set in Netlify's environment variables:
//   BREVO_API_KEY     an API key from Brevo
//   ALERT_EMAIL_TO    the address that receives the alert
//   ALERT_EMAIL_FROM  optional: the address the alert is sent from. It must be
//                     a sender verified in Brevo. The default is ALERT_EMAIL_TO.
// Without the first two no alert is sent, and the form behaves as before.
//
// The alert never changes what the visitor sees: if it fails too, the failure
// is written to the function log and the original error is returned.

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

/** A reply-to address is only passed on if it looks like one: Brevo refuses the whole email otherwise */
const looksLikeEmail = (value) =>
  /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(String(value || ""));

/** One line of the email for each field the visitor filled in */
function describeSubmission(data) {
  const fields = [
    ["Name", data.name],
    ["Email", data.email],
    ["Reason", data.reason],
    ["Business", data.business],
    ["Current website", data.url],
    [
      "SEO objectives",
      Array.isArray(data.seoFeatures) ? data.seoFeatures.join(", ") : data.seoFeatures,
    ],
    ["SEO budget", data.seoBudget],
    ["SEO timeline", data.seoTimeline],
    ["Website budget", data.webBudget],
    ["Website timeline", data.webTimeline],
    ["Form", data.formName],
  ];
  const lines = fields.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
  return `${lines.join("\n")}\n\nMessage:\n${data.message || ""}`;
}

/**
 * Email the failed submission to the site owner. Never throws.
 * @param {string} problem what went wrong, in a few words
 * @param {Record<string, any>} data the submission, already validated
 */
async function sendFailureAlert(problem, data) {
  console.error(`Contact form: ${problem}`);

  const apiKey = process.env.BREVO_API_KEY;
  const to = process.env.ALERT_EMAIL_TO;
  if (!apiKey || !to) {
    console.error("Contact form: no alert sent (BREVO_API_KEY or ALERT_EMAIL_TO is not set)");
    return;
  }

  const email = {
    sender: { name: "Website alert", email: process.env.ALERT_EMAIL_FROM || to },
    to: [{ email: to }],
    subject: `Contact form failed: message from ${String(data.name || data.email)
      .replace(/[\r\n]+/g, " ")
      .slice(0, 80)}`,
    textContent:
      "A visitor sent the contact form, but it could not be delivered. " +
      "They were shown the error message and may not try again.\n\n" +
      `What went wrong: ${problem}\n` +
      `When: ${new Date().toISOString()}\n\n` +
      "--- What they sent ---\n" +
      describeSubmission(data),
  };
  // Replying to the alert then writes to the visitor
  if (looksLikeEmail(data.email)) email.replyTo = { email: data.email };

  try {
    const res = await fetch(BREVO_URL, {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(email),
      // Stays well inside the function's time limit
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error(
        `Contact form: the alert email was refused (${res.status}) ${text.slice(0, 300)}`,
      );
    }
  } catch (err) {
    console.error(`Contact form: the alert email could not be sent (${err})`);
  }
}

const allowedOrigins = new Set([
  "https://billynightingale.com",
  "https://www.billynightingale.com",
]);
// The address of `netlify dev`, accepted only while it is running on this computer
if (process.env.NETLIFY_DEV === "true") allowedOrigins.add("http://localhost:8888");

export default async function contact(request) {
  if (request.method !== "POST") {
    return new Response("Method Not Allowed", { status: 405, headers: RESPONSE_HEADERS });
  }

  // Browsers send Origin on every POST, so a request without one does not
  // come from the form and is refused too.
  if (!allowedOrigins.has(request.headers.get("origin"))) {
    return new Response("Forbidden", { status: 403, headers: RESPONSE_HEADERS });
  }

  // contactForm.js sends JSON. Anything else is the form posted by the browser.
  const isJson = (request.headers.get("content-type") || "").includes("application/json");

  let body;
  /** The contact page to send the visitor back to after a form posted by the browser */
  let contactPage = "/contact";
  try {
    if (isJson) {
      body = JSON.parse((await request.text()) || "{}");
    } else {
      const form = await request.formData();
      if (form.get("lang") === "fr") contactPage = "/fr/contact";
      body = { seoFeatures: form.getAll("seo-features[]") };
      for (const [key, fieldName] of Object.entries(FORM_FIELD_NAMES)) {
        body[key] = form.get(fieldName);
      }
    }
  } catch {
    return json(400, { ok: false, error: "Invalid request" });
  }

  /**
   * The answer to the visitor. contactForm.js reads the JSON. A browser that
   * posted the form itself is sent back to the contact page, to the message
   * with that id (ContactForm.astro shows it).
   */
  const answer = (status, error) => {
    if (isJson) return json(status, error ? { ok: false, error } : { ok: status < 400 });
    return new Response(null, {
      status: 303,
      headers: {
        ...RESPONSE_HEADERS,
        Location: `${contactPage}#${status < 400 ? "form-sent" : "form-error"}`,
      },
    });
  };

  const result = clean(body);
  if ("error" in result) return answer(400, result.error);
  const { data } = result;

  // From here on the message is a real one, so every failure sends an alert.
  // What went wrong is written to the function log and to the alert email,
  // and never sent to the visitor's browser.

  const makeWebhookUrl = process.env.MAKE_FORM_API;
  if (!makeWebhookUrl) {
    await sendFailureAlert("the MAKE_FORM_API setting is missing in Netlify", data);
    return answer(500);
  }

  try {
    const res = await fetch(makeWebhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      await sendFailureAlert(
        `Make answered with an error (${res.status}) ${text.slice(0, 200)}`,
        data,
      );
      return answer(502);
    }

    return answer(200);
  } catch (err) {
    await sendFailureAlert(`Make could not be reached (${err})`, data);
    return answer(500);
  }
}

// The form posts to /api/contact. Netlify refuses a visitor who sends more than
// 5 requests in a minute (status 429) before the function runs. A rate limit
// needs a path, and a function with a path is no longer served at
// /.netlify/functions/contact.
export const config = {
  path: "/api/contact",
  rateLimit: {
    windowLimit: 5,
    windowSize: 60,
    aggregateBy: ["ip", "domain"],
  },
};
