// The business's own details: name, address, phone, email, profile links,
// opening hours and the area served. Each is written once, here, and read by
// the structured data (schema.ts), the footer, the header menu, the contact
// sections, the contact form and the legal pages, so they cannot differ from
// one place to another.
//
// Keep the name, address, phone number and opening hours the same as on the
// Google Business Profile: search engines compare the two.
//
// Two things do not read this file and must be changed by hand with it:
// - the Markdown copies of the pages (public/*.md), which repeat the address,
//   phone number, email and profile links;
// - sentences that mention Capbreton or the Landes (page descriptions, FAQ
//   answers, headings). They are written text, not details.

const address = {
  locality: "Capbreton",
  region: "Landes",
  postalCode: "40130",
  /** Spelled the same in English and French */
  country: "France",
  /** The country as structured data wants it */
  countryCode: "FR",
};

/** As dialled, with no spaces: for links and structured data */
const phone = "+33766095864";
const email = "contact@billynightingale.com";

export const company = {
  name: "Billy Nightingale",

  address,
  /** "Capbreton, Landes, 40130, France" */
  addressLine: [address.locality, address.region, address.postalCode, address.country].join(", "),
  /** The same without the postcode: "Capbreton, Landes, France" */
  locationLine: [address.locality, address.region, address.country].join(", "),

  phone,
  /** As shown to visitors */
  phoneDisplay: "+33 7 66 09 58 64",
  /** For the href of a link that starts a call */
  phoneLink: `tel:${phone}`,

  email,
  /** For the href of a link that starts an email */
  emailLink: `mailto:${email}`,

  /**
   * Profile pages. The structured data lists all of them as the business's
   * official profiles; the footer, menu and contact sections link to some.
   */
  social: {
    linkedin: "https://www.linkedin.com/in/billynightingale/",
    instagram: "https://www.instagram.com/billy.nightingale.studio/",
    facebook: "https://www.facebook.com/billy.nightingale.studio",
    github: "https://github.com/Billy-Night",
    /** The freelance marketplace profile */
    malt: "https://www.malt.fr/profile/billynightingale",
    /** The Google Business Profile, by the link its "Share" button gives */
    googleBusiness: "https://share.google/9vlfm5ogqYNPgQAWQ",
  },

  /** Where clients are: listed in the structured data */
  areaServed: ["Capbreton", "Hossegor", "Landes", "Pays Basque"],

  /** Day names in English and 24-hour times, as structured data wants them */
  openingHours: {
    days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    opens: "08:00",
    closes: "18:00",
  },
};
