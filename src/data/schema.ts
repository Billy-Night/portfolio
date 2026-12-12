// Shared schema.org structured data: what search engines read to understand
// who and what the site is about. Four linked entries:
//
// - the business (a ProfessionalService, a kind of local business): name,
//   address, phone, opening hours, area served. This is the main entry.
// - the person: Billy, who founded and runs the business.
// - the website: its name, used by Google for the site name in results.
// - the services: each offered by the business.
//
// Each project page adds its own entries: see projectSchema at the end.
//
// Every entry has one @id, and pages refer to it by that @id, so search
// engines read one business and one person across the whole site.
//
// The name, address, phone, email, profile links, opening hours and area
// served come from company-info.ts.
import { SITE, projectPaths, routes, type Lang } from "../i18n/routes";
import { company } from "./company-info";
import type { ProjectWithPage } from "./projects";

export const PERSON_ID = `${SITE}/#person`;
export const BUSINESS_ID = `${SITE}/#business`;
export const WEBSITE_ID = `${SITE}/#website`;

/** The address, the same on the business and on the person */
const ADDRESS = {
  "@type": "PostalAddress",
  addressLocality: company.address.locality,
  postalCode: company.address.postalCode,
  addressRegion: company.address.region,
  addressCountry: company.address.countryCode,
};

const text = {
  en: {
    jobTitle: "Web designer & web developer",
    description:
      "Web designer and developer in Capbreton, creating modern, fast, SEO-optimised websites for local businesses.",
    knowsAbout: [
      "web design",
      "custom website development",
      "website creation",
      "frontend development",
      "WordPress",
      "SEO",
      "local SEO",
      "performance optimisation",
    ],
  },
  fr: {
    jobTitle: "Web designer et développeur web",
    description:
      "Web designer et développeur web à Capbreton, créant des sites modernes, rapides et optimisés pour le SEO pour les entreprises locales.",
    knowsAbout: [
      "web design",
      "création de site internet sur mesure",
      "création de site internet",
      "développement frontend",
      "WordPress",
      "SEO",
      "référencement local",
      "optimisation des performances",
    ],
  },
};

interface PersonOptions {
  /** Portrait to use instead of the default one */
  image?: string;
  /** true when nested inside another object (e.g. ProfilePage.mainEntity): no @context, no mainEntityOfPage */
  embedded?: boolean;
}

export function person(lang: Lang, { image, embedded = false }: PersonOptions = {}) {
  const home = SITE + routes.home[lang];
  return {
    ...(embedded ? {} : { "@context": "https://schema.org" }),
    "@type": "Person",
    "@id": PERSON_ID,
    name: company.name,
    jobTitle: text[lang].jobTitle,
    url: home,
    image: image ?? `${SITE}/assets/billy_portrait.webp`,
    description: text[lang].description,
    address: ADDRESS,
    sameAs: [company.social.linkedin, company.social.github],
    knowsAbout: text[lang].knowsAbout,
    worksFor: businessRef(lang),
    ...(embedded ? {} : { mainEntityOfPage: { "@type": "WebPage", "@id": home } }),
  };
}

const serviceText = {
  en: {
    name: "Web design, website creation and SEO services",
    description:
      "Web design, website creation and SEO services for local businesses in Capbreton, Hossegor, Landes and the Pays Basque.",
  },
  fr: {
    name: "Création de Site Web, Web Design, Développement Web, SEO",
    description:
      "Je propose des services de web design, de création de sites web et d'optimisation SEO pour les entreprises locales à Capbreton, Hossegor, Landes et Pays Basque.",
  },
};

/** The service on offer, provided by the business. Used on the home and contact pages. */
export function service(lang: Lang) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name: serviceText[lang].name,
    description: serviceText[lang].description,
    provider: businessRef(lang),
    areaServed: company.areaServed,
  };
}

const businessText = {
  en: {
    description:
      "Web design, custom website development and SEO studio in Capbreton, Landes, for local businesses in Hossegor, the Landes and the Pays Basque.",
  },
  fr: {
    description:
      "Studio de web design, de création de sites internet sur mesure et de SEO à Capbreton, dans les Landes, pour les entreprises locales de Hossegor, des Landes et du Pays Basque.",
  },
};

/**
 * What kind of thing the business is. ProfessionalService is the specific
 * kind, which Google reads as a local business. It is already a kind of
 * Organization, but some audit tools (Ahrefs) only recognise an organisation
 * when that word itself is there, so both are listed.
 */
const BUSINESS_TYPE = ["Organization", "ProfessionalService"];

/**
 * A short pointer to the business, for use inside other entries (provider,
 * worksFor, publisher). It carries the address because Google checks each
 * pointer as a local business of its own, without following the @id to the
 * full entry, and reports an error on a local business with no address.
 */
export function businessRef(lang: Lang) {
  return {
    "@type": BUSINESS_TYPE,
    "@id": BUSINESS_ID,
    name: company.name,
    url: SITE + routes.home[lang],
    address: ADDRESS,
  };
}

/**
 * The business itself. Used in full on the home and contact pages.
 * Its name, web address and postal address come from businessRef above.
 */
export function business(lang: Lang) {
  return {
    "@context": "https://schema.org",
    ...businessRef(lang),
    description: businessText[lang].description,
    image: `${SITE}/assets/meta_preview1200x600.webp`,
    logo: `${SITE}/assets/nightingale_logo_gold.svg`,
    telephone: company.phone,
    email: company.email,
    // The lowest and highest prices in the pricing table on the services page
    priceRange: "€700 - €6000",
    areaServed: company.areaServed,
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: company.openingHours.days,
        opens: company.openingHours.opens,
        closes: company.openingHours.closes,
      },
    ],
    founder: { "@type": "Person", "@id": PERSON_ID, name: company.name },
    // The business's official profiles. Audit tools look for this list on the
    // business entry itself, not on the person's.
    sameAs: [
      company.social.googleBusiness,
      company.social.linkedin,
      company.social.instagram,
      company.social.facebook,
      company.social.malt,
      company.social.github,
    ],
  };
}

/** The website. Used on the two homepages. Google reads its name for the site name in results. */
export function website(lang: Lang) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    name: company.name,
    url: `${SITE}/`,
    inLanguage: ["en", "fr"],
    publisher: businessRef(lang),
  };
}

const LANGUAGE_TAG = { en: "en-GB", fr: "fr-FR" };

const projectText = {
  en: { home: "Home", projects: "Projects" },
  fr: { home: "Accueil", projects: "Projets" },
};

/**
 * A project page (src/components/project/ProjectPage.astro): the page, its
 * breadcrumb, and the work itself. Client work names the business as creator;
 * training apps name Billy as their creator.
 * The client's review is shown on the page but not marked up here: search
 * engines do not show stars for reviews a business publishes about itself.
 */
export function projectSchema(project: ProjectWithPage, lang: Lang) {
  const page = project.page;
  const home = SITE + routes.home[lang];
  const pageUrl = SITE + projectPaths(page.slug)[lang];
  const image = {
    "@type": "ImageObject",
    url: SITE + project.photo.src,
    width: project.photo.width,
    height: project.photo.height,
  };
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${pageUrl}#webpage`,
      url: pageUrl,
      name: page.title[lang],
      description: page.description[lang],
      inLanguage: LANGUAGE_TAG[lang],
      isPartOf: { "@id": WEBSITE_ID },
      about: { "@id": `${pageUrl}#project` },
      primaryImageOfPage: image,
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        { "@type": "ListItem", position: 1, name: projectText[lang].home, item: home },
        {
          "@type": "ListItem",
          position: 2,
          name: projectText[lang].projects,
          item: SITE + routes.projects[lang],
        },
        { "@type": "ListItem", position: 3, name: project.name[lang], item: pageUrl },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      "@id": `${pageUrl}#project`,
      name: project.name[lang],
      description: page.description[lang],
      genre: page.sector[lang],
      ...(page.year ? { dateCreated: String(page.year) } : {}),
      inLanguage: LANGUAGE_TAG[lang],
      image,
      creator: "summary" in project ? { "@id": PERSON_ID } : businessRef(lang),
      mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
      ...(project.liveUrl ? { sameAs: project.liveUrl } : {}),
    },
  ];
}
