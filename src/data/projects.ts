// The projects in the standard listing: client websites first, then web applications.
// Each entry holds one project in both languages. The page shows the projects
// in this order, alternating the side the screenshot sits on.
//
// To add a client project, put its screenshot in src/assets/images/, import it
// below and copy an entry. Its listing card shows the three short `card`
// sentences. Give it a `page` part and it also gets its own page in each
// language, and the card links to that page; without one, the card links to
// `liveUrl`. Web apps can also have a `page`, plus demo and repository links.
// `projectPages` below is the shared list for routes, related projects and SEO.
//
// Used by src/components/home/ (HomeProjects, ClientProjectCard, WebAppCard)
// and by the project pages (src/pages/projects/ and src/components/project/).
import type { ImageMetadata } from "astro";
import type { Lang } from "../i18n/routes";
import monkeyMoodPhoto from "../assets/images/client_sites/billy_nightingale_client_monkey_mood_creation_de_site_web.png";
import pacificCoastPhoto from "../assets/images/client_sites/Billy_nightingale_client_pacific_coast_cafe_hossegor_trans.png";
import eveMariePhoto from "../assets/images/client_sites/client_eve-marie_website.png";
import turbulentePhoto from "../assets/images/client_sites/turbulente_creation_de_site_web.png";
import surfJournalPhoto from "../assets/images/personal_projects/world_surf_journal-fullstack-application.png";
import weatherWisePhoto from "../assets/images/personal_projects/weather_wise_frontend_application.png";
import trowitPhoto from "../assets/images/personal_projects/app_trowit_full_size.png";

type Text = Record<Lang, string>;

export interface ClientProject {
  /** Small heading above the name */
  category: Text;
  name: Text;
  /** The listing card: one short sentence each. Keep the town in `client`. */
  card: {
    client: Text;
    problem: Text;
    result: Text;
  };
  /** The client's live website */
  liveUrl?: string;
  /** Not translated. Shown on the project page. */
  technologies: string[];
  photo: ImageMetadata;
  photoAlt: Text;
  /** The project's own page. Leave out for a project that has none. */
  page?: ProjectPage;
}

/**
 * What a project's own page adds to the entry above. The page also shows the
 * project's name, technologies, screenshot and link to the live site, and the
 * client's review if one in reviews.ts names this `slug`. App pages use
 * `client` for their project background, displayed as "The project".
 * Each of `client`, `problem`, `solution` and `result` is a list of paragraphs.
 */
export interface ProjectPage {
  /** The last part of the page's address: /projects/<slug> and /fr/projets/<slug>. Do not change it once the page is live. */
  slug: string;
  /** Main heading and browser title */
  title: Text;
  /** The summary shown in search results, about 150 characters */
  description: Text;
  sector: Text;
  /** Training or other project context, when relevant. */
  context?: Text;
  /** Leave out facts that are not established for a project. */
  town?: string;
  year?: number;
  /** What the work covered, shown in the facts box */
  services: Record<Lang, string[]>;
  client: Record<Lang, string[]>;
  problem: Record<Lang, string[]>;
  solution: Record<Lang, string[]>;
  /** A bullet list shown after `solution` */
  tasks?: Record<Lang, string[]>;
  result: Record<Lang, string[]>;
  /** Planned improvements, kept separate from completed work. */
  nextSteps?: Record<Lang, string[]>;
  /** Headline numbers shown under the result. Only real, checkable figures. */
  figures?: { value: Text; label: Text }[];
}

/** A link inside a sentence */
export interface InlineLink {
  text: string;
  href: string;
}

export interface WebApp {
  /** Small heading above the name */
  category: Text;
  name: Text;
  /**
   * A plain string, or a list of pieces when the sentence has links inside it.
   * The pieces are joined exactly as written, so put the spaces around a link
   * in the text before and after it.
   */
  summary: Record<Lang, string | (string | InlineLink)[]>;
  /** Not translated */
  technologies: string[];
  photo: ImageMetadata;
  photoAlt: Text;
  liveUrl?: string;
  repositories?: { label: Text; href: string }[];
  page?: ProjectPage;
}

export type PortfolioProject = ClientProject | WebApp;
export type ProjectWithPage = PortfolioProject & { page: ProjectPage };

export const clientProjects: ClientProject[] = [
  {
    category: { en: "Hospitality", fr: "Restauration" },
    name: { en: "Monkey Mood - Restaurant", fr: "Monkey Mood - restaurant" },
    card: {
      client: {
        en: "A growing vegan restaurant brand with two restaurants, in Capbreton and Bordeaux.",
        fr: "Une marque de restaurants vegan en pleine croissance, avec deux établissements à Capbreton et Bordeaux.",
      },
      problem: {
        en: "Customers kept booking a table at the wrong restaurant.",
        fr: "Les clients réservaient régulièrement une table dans le mauvais établissement.",
      },
      result: {
        en: "A new booking flow, and not a single wrong-location booking since launch.",
        fr: "Un nouveau parcours de réservation, et plus aucune erreur d’établissement depuis la mise en ligne.",
      },
    },
    liveUrl: "https://monkey-mood.fr",
    technologies: ["Figma", "WordPress CMS", "Elementor Pro", "Notion", "Drive", "ZenChef"],
    photo: monkeyMoodPhoto,
    photoAlt: {
      en: "Billy Nightingale client Monkey Mood, website screenshot",
      fr: "Billy Nightingale client Monkey Mood, capture ecran de site web",
    },
    page: {
      slug: "monkey-mood",
      title: {
        en: "Restaurant website redesign in Capbreton: Monkey Mood",
        fr: "Refonte du site d’un restaurant à Capbreton : Monkey Mood",
      },
      description: {
        en: "How a new booking flow ended wrong-location bookings for Monkey Mood, a vegan restaurant in Capbreton and Bordeaux. Web design, WordPress build and SEO.",
        fr: "Comment un nouveau parcours de réservation a mis fin aux erreurs d’établissement pour Monkey Mood, restaurant vegan à Capbreton et Bordeaux. Web design, WordPress et SEO.",
      },
      sector: { en: "Restaurant", fr: "Restauration" },
      town: "Capbreton",
      year: 2026,
      services: {
        en: ["Web design", "WordPress build", "Booking integration", "SEO", "Performance"],
        fr: [
          "Web design",
          "Développement WordPress",
          "Intégration de la réservation",
          "SEO",
          "Performance",
        ],
      },
      client: {
        en: [
          "Monkey Mood is a growing vegan restaurant brand with two restaurants, one in Capbreton and one in Bordeaux.",
        ],
        fr: [
          "Monkey Mood est une marque de restaurants vegan en pleine croissance, avec deux établissements : l’un à Capbreton, l’autre à Bordeaux.",
        ],
      },
      problem: {
        en: [
          "With two restaurants on one website, customers regularly booked a table at the wrong one. It was a major problem for the restaurants.",
        ],
        fr: [
          "Avec deux restaurants sur un seul site, les clients réservaient régulièrement une table dans le mauvais établissement. C’était un problème majeur pour les restaurants.",
        ],
      },
      solution: {
        en: [
          "I redesigned the whole site, from the mockups and brand direction to the finished WordPress build.",
          "I mapped how visitors move through the site and rebuilt the booking flow, so that every booking is clearly tied to one restaurant. The ZenChef booking system is integrated into the site.",
        ],
        fr: [
          "J’ai entièrement repensé le site, des maquettes et de la direction artistique jusqu’au développement sous WordPress.",
          "J’ai cartographié le parcours des visiteurs et reconstruit le parcours de réservation, afin que chaque réservation soit clairement rattachée à un seul restaurant. Le système de réservation ZenChef est intégré au site.",
        ],
      },
      tasks: {
        en: [
          "Full redesign with mockups and brand direction",
          "User flow mapping to optimise navigation and booking behaviour",
          "Booking system integration (ZenChef)",
          "Custom animations and storytelling elements to reinforce brand identity",
          "Performance and SEO optimisation across all pages",
        ],
        fr: [
          "Refonte complète avec maquettes et direction artistique",
          "Cartographie des parcours utilisateurs afin d’optimiser la navigation et le processus de réservation",
          "Intégration du système de réservation (ZenChef)",
          "Animations personnalisées et éléments narratifs pour renforcer l’identité de marque",
          "Optimisation des performances et du SEO sur l’ensemble du site",
        ],
      },
      result: {
        en: [
          "Since launch there has not been a single wrong-location booking.",
          "The site ranks in the top 3 on Google for “restaurant Capbreton” and “restaurant vegan Bordeaux” (average positions 2.4 and 2.2 in Search Console, November 2026). It scores 90+ for performance in Lighthouse, on mobile and desktop.",
        ],
        fr: [
          "Depuis la mise en ligne, plus aucune réservation dans le mauvais établissement.",
          "Le site se classe dans le top 3 sur Google pour « restaurant Capbreton » et « restaurant vegan Bordeaux » (positions moyennes de 2,4 et 2,2 dans la Search Console, novembre 2026). Il obtient un score de performance de 90+ dans Lighthouse, sur mobile comme sur ordinateur.",
        ],
      },
      figures: [
        {
          value: { en: "0", fr: "0" },
          label: {
            en: "wrong-location bookings since launch",
            fr: "erreur d’établissement depuis la mise en ligne",
          },
        },
        {
          value: { en: "Top 3", fr: "Top 3" },
          label: {
            en: "on Google for “restaurant Capbreton”",
            fr: "sur Google pour « restaurant Capbreton »",
          },
        },
        {
          value: { en: "90+", fr: "90+" },
          label: {
            en: "Lighthouse performance, mobile and desktop",
            fr: "Performance Lighthouse, mobile et ordinateur",
          },
        },
      ],
    },
  },
  {
    category: { en: "E-Commerce", fr: "E-commerce" },
    name: { en: "Pacific Coast Cafe - Café", fr: "Pacific Coast Cafe - restauration" },
    card: {
      client: {
        en: "A high-traffic café in Hossegor.",
        fr: "Un café à forte affluence à Hossegor.",
      },
      problem: {
        en: "A slow site with layout faults, not GDPR compliant, and no way to sell merchandise or gift cards online.",
        fr: "Un site lent, avec des défauts de mise en page, non conforme au RGPD, et aucun moyen de vendre en ligne des produits dérivés ou des cartes cadeaux.",
      },
      result: {
        en: "A site 20% faster and GDPR compliant, with an online shop and digital gift cards.",
        fr: "Un site 20 % plus rapide et conforme au RGPD, avec une boutique en ligne et des cartes cadeaux digitales.",
      },
    },
    liveUrl: "https://pacificcoasthossegor.com/",
    technologies: ["Figma", "CMS", "Elementor Pro", "Stripe", "PW Gift Cards", "Notion", "Drive"],
    photo: pacificCoastPhoto,
    photoAlt: {
      en: "Billy Nightingale client Pacific Coast Cafe Hossegor, website screenshot",
      fr: "Billy Nightingale client Pacific Coast Cafe Hossegor, capture ecran de site web",
    },
    page: {
      slug: "pacific-coast-cafe",
      title: {
        en: "Café website and online shop in Hossegor: Pacific Coast Cafe",
        fr: "Site web et boutique en ligne d’un café à Hossegor : Pacific Coast Cafe",
      },
      description: {
        en: "A faster, GDPR-compliant website and a new online shop with gift cards for Pacific Coast Cafe in Hossegor. Performance, e-commerce and SEO.",
        fr: "Un site plus rapide et conforme au RGPD, et une nouvelle boutique en ligne avec cartes cadeaux pour le Pacific Coast Cafe à Hossegor. Performance, e-commerce et SEO.",
      },
      sector: { en: "Café", fr: "Café" },
      town: "Hossegor",
      year: 2026,
      services: {
        en: ["Performance optimisation", "Online shop", "GDPR compliance", "SEO", "Maintenance"],
        fr: [
          "Optimisation des performances",
          "Boutique en ligne",
          "Conformité RGPD",
          "SEO",
          "Maintenance",
        ],
      },
      client: {
        en: ["Pacific Coast Cafe is a high-traffic café in Hossegor."],
        fr: ["Pacific Coast Cafe est un café à forte affluence à Hossegor."],
      },
      problem: {
        en: [
          "The site was slow: the theme and plugins were out of date and the images were not optimised. It also had layout faults left over from a previous design, and it was not GDPR compliant.",
          "On top of that, the café wanted an online shop to sell merchandise and gift cards.",
        ],
        fr: [
          "Le site était lent : le thème et les extensions n’étaient plus à jour et les images n’étaient pas optimisées. Il présentait aussi des défauts de mise en page hérités d’un ancien design et n’était pas conforme au RGPD.",
          "Le café souhaitait en plus une boutique en ligne pour vendre ses produits dérivés et des cartes cadeaux.",
        ],
      },
      solution: {
        en: [
          "I updated the theme and plugins, optimised the images and fixed the layout. I also brought the site into line with GDPR.",
          "Then I added an online shop with Stripe payments and digital gift cards, without disrupting the café’s daily operations.",
        ],
        fr: [
          "J’ai mis à jour le thème et les extensions, optimisé les images et corrigé la mise en page. J’ai également mis le site en conformité avec le RGPD.",
          "J’ai ensuite ajouté une boutique en ligne avec paiement par Stripe et cartes cadeaux digitales, sans perturber l’activité quotidienne du café.",
        ],
      },
      result: {
        en: [
          "The site is 20% faster, more visible in search and now GDPR compliant. The online shop and its digital gift cards give the café a new source of revenue.",
        ],
        fr: [
          "Le site est 20 % plus rapide, mieux référencé et désormais conforme au RGPD. La boutique en ligne et ses cartes cadeaux digitales offrent au café une nouvelle source de revenus.",
        ],
      },
      figures: [
        {
          value: { en: "20%", fr: "20 %" },
          label: { en: "faster site", fr: "de vitesse en plus" },
        },
      ],
    },
  },
  {
    category: { en: "Wellness Client", fr: "Client bien-être" },
    name: { en: "Sophro by Eve - sophrologue", fr: "Sophro by Eve - sophrologue" },
    card: {
      client: {
        en: "A sophrologist opening a new practice in Montauban, for individuals and businesses.",
        fr: "Une sophrologue qui ouvre un nouveau cabinet à Montauban, pour les particuliers et les entreprises.",
      },
      problem: {
        en: "She needed a site that takes bookings, presents her services to both audiences and has a blog.",
        fr: "Elle avait besoin d’un site qui prend les réservations, présente ses services à ces deux publics et comprend un blog.",
      },
      result: {
        en: "Online booking with payment, a blog, and a 90+ performance score.",
        fr: "La réservation et le paiement en ligne, un blog et un score de performance de 90+.",
      },
    },
    technologies: ["Wordpress", "Elementor Pro", "Rank Math SEO", "Hostinger", "Calendly"],
    photo: eveMariePhoto,
    photoAlt: {
      en: "Eve-Marie, a sophrologue website created by Billy Nightingale",
      fr: "Billy Nightingale client Eve-Marie, capture ecran de site web",
    },
    page: {
      slug: "sophro-by-eve",
      title: {
        en: "Sophrologist website with online booking in Montauban: Sophro by Eve",
        fr: "Site web de sophrologue avec réservation en ligne à Montauban : Sophro by Eve",
      },
      description: {
        en: "A WordPress website with online booking, payments and a blog for Eve-Marie, a sophrologist opening her practice in Montauban.",
        fr: "Un site WordPress avec réservation et paiement en ligne et un blog pour Eve-Marie, sophrologue qui ouvre son cabinet à Montauban.",
      },
      sector: { en: "Wellness", fr: "Bien-être" },
      town: "Montauban",
      year: 2025,
      services: {
        en: [
          "Web design",
          "WordPress build",
          "Online booking and payments",
          "Blog",
          "SEO",
          "Hosting setup",
        ],
        fr: [
          "Web design",
          "Développement WordPress",
          "Réservation et paiement en ligne",
          "Blog",
          "SEO",
          "Mise en place de l’hébergement",
        ],
      },
      client: {
        en: [
          "Eve-Marie is a sophrologist who opened a new practice in Montauban. She works with individuals and with businesses.",
        ],
        fr: [
          "Eve-Marie est sophrologue et a ouvert un nouveau cabinet à Montauban. Elle accompagne les particuliers comme les entreprises.",
        ],
      },
      problem: {
        en: [
          "She needed a website to launch the practice: one that takes bookings, presents her services clearly to both audiences and has a blog.",
        ],
        fr: [
          "Elle avait besoin d’un site web pour lancer son activité : un site qui prend les réservations, présente clairement ses services à ces deux publics et comprend un blog.",
        ],
      },
      solution: {
        en: [
          "I created a custom WordPress website with Elementor Pro, with soft colours, simple layouts and a smooth user experience.",
          "Bookings and online payments go through Calendly. The blog and the rest of the content are managed in the CMS, with custom field types.",
        ],
        fr: [
          "J’ai créé un site personnalisé sous WordPress avec Elementor Pro, avec des couleurs douces, des mises en page simples et une expérience utilisateur fluide.",
          "Les réservations et les paiements en ligne passent par Calendly. Le blog et le reste du contenu sont gérés dans le CMS, avec des types de champs personnalisés.",
        ],
      },
      tasks: {
        en: [
          "A structured sitemap and clean UI design",
          "Blog section for long-term SEO",
          "Calendly booking system with online payments",
          "Speed optimisation and best practices for technical SEO",
          "Full setup of hosting, security, backups, and analytics",
        ],
        fr: [
          "Un sitemap structuré et un design d’interface clair et épuré",
          "Une section blog pour le SEO à long terme",
          "Un système de réservation Calendly avec paiements en ligne",
          "Optimisation de la vitesse et bonnes pratiques pour le SEO technique",
          "Configuration complète de l’hébergement, de la sécurité, des sauvegardes et des outils d’analyse",
        ],
      },
      result: {
        en: [
          "Eve-Marie launched her practice with a site where clients can book and pay for a session online. The site scores 90+ for performance in Lighthouse, on mobile and desktop.",
        ],
        fr: [
          "Eve-Marie a lancé son activité avec un site où ses clients peuvent réserver et payer une séance en ligne. Le site obtient un score de performance de 90+ dans Lighthouse, sur mobile comme sur ordinateur.",
        ],
      },
      figures: [
        {
          value: { en: "90+", fr: "90+" },
          label: {
            en: "Lighthouse performance, mobile and desktop",
            fr: "Performance Lighthouse, mobile et ordinateur",
          },
        },
      ],
    },
  },
  {
    category: { en: "E-Commerce", fr: "E-Commerce" },
    name: { en: "Turbulente - kombucha", fr: "Turbulente - kombucha" },
    card: {
      client: {
        en: "A kombucha maker in Bayonne, tied to the surf culture of the Basque Country.",
        fr: "Un producteur de kombucha à Bayonne, étroitement lié à la culture surf du Pays Basque.",
      },
      problem: {
        en: "They had no website and no way to sell online.",
        fr: "Ils n’avaient ni site web ni moyen de vendre en ligne.",
      },
      result: {
        en: "Their first website, with a full online shop and integrated payment.",
        fr: "Leur premier site web, avec une boutique en ligne complète et un paiement intégré.",
      },
    },
    liveUrl: "https://www.turbulente.fr/",
    technologies: ["Wix", "Wix studio", "Google console", "Google analytics", "Figma"],
    photo: turbulentePhoto,
    photoAlt: {
      en: "Billy Nightingale client Turbulente, website screenshot",
      fr: "Billy Nightingale client Turbulente, capture ecran de site web",
    },
  },
];

export const webApps: WebApp[] = [
  {
    category: { en: "Full-Stack", fr: "Full-Stack" },
    name: { en: "World Surf Journal", fr: "World Surf Journal" },
    summary: {
      en: "A surf trip journal with accounts, trip ratings and a dashboard to manage saved trips. A full-stack training project built in three days at Wild Code School.",
      fr: "Un carnet de voyages de surf avec des comptes utilisateurs, des notes et un tableau de bord pour gérer les voyages enregistrés. Un projet de formation fullstack développé en trois jours à la Wild Code School.",
    },
    liveUrl: "https://worldsurfjournal.netlify.app",
    repositories: [
      {
        label: { en: "Frontend source code", fr: "Code source du frontend" },
        href: "https://github.com/Billy-Night/world_surf_journal",
      },
      {
        label: { en: "Backend source code", fr: "Code source du backend" },
        href: "https://github.com/Billy-Night/world_surf_journal_backend",
      },
    ],
    technologies: ["HTML", "CSS", "JavaScript", "React", "Node.js", "Express", "MySQL"],
    photo: surfJournalPhoto,
    photoAlt: {
      en: "The World Surf Journal, a full-stack application created by Billy",
      fr: "Capture d’écran de World Surf Journal, une application fullstack créée par Billy Nightingale",
    },
    page: {
      slug: "world-surf-journal",
      title: {
        en: "World Surf Journal: a full-stack surf trip application",
        fr: "World Surf Journal : une application fullstack de voyages de surf",
      },
      description: {
        en: "A surf trip journal built in three days at Wild Code School, with React, Node.js, Express and MySQL. Accounts, trip ratings and a dashboard.",
        fr: "Un carnet de surf développé en trois jours à la Wild Code School avec React, Node.js, Express et MySQL : comptes, notes et tableau de bord.",
      },
      sector: { en: "Surfing", fr: "Surf" },
      context: {
        en: "Wild Code School training project",
        fr: "Projet de formation à la Wild Code School",
      },
      services: {
        en: [
          "React frontend",
          "Node.js and Express backend",
          "MySQL database",
          "Account and trip management",
        ],
        fr: [
          "Frontend React",
          "Backend Node.js et Express",
          "Base de données MySQL",
          "Gestion des comptes et des voyages",
        ],
      },
      client: {
        en: [
          "World Surf Journal is a personal surf trip journal. It gives surfers a place to save their trips with details and ratings, and return to them through their own account.",
          "I built the application in three days for the final checkpoint of my web development course at Wild Code School. The work covered the frontend, backend and database.",
        ],
        fr: [
          "World Surf Journal est un carnet personnel de voyages de surf. Il permet aux surfeurs d’enregistrer leurs voyages avec des détails et des notes, puis de les retrouver dans leur compte.",
          "J’ai développé l’application en trois jours pour l’évaluation finale de ma formation en développement web à la Wild Code School. Le travail couvrait le frontend, le backend et la base de données.",
        ],
      },
      problem: {
        en: [
          "The challenge was to deliver a complete application within three days: account registration and sign-in, persistent trip records and a dashboard for managing them. Creating, reading, updating and deleting trips all needed to work across the interface, server and database.",
        ],
        fr: [
          "Le défi était de livrer une application complète en trois jours : inscription et connexion, enregistrement durable des voyages et tableau de bord pour les gérer. La création, la consultation, la modification et la suppression des voyages devaient fonctionner entre l’interface, le serveur et la base de données.",
        ],
      },
      solution: {
        en: [
          "The React frontend provides the account screens and trip dashboard. A separate Node.js and Express backend connects the application to a MySQL database, where the records are stored.",
          "The dashboard keeps the trip list together, with expandable details for each entry. Users can add a trip, view its information, edit it or delete it from their account.",
        ],
        fr: [
          "Le frontend React présente les écrans du compte et le tableau de bord des voyages. Un backend séparé, développé avec Node.js et Express, relie l’application à une base de données MySQL qui conserve les enregistrements.",
          "Le tableau de bord rassemble les voyages dans une liste, avec une fiche dépliable pour chaque entrée. Les utilisateurs peuvent ajouter un voyage, consulter ses informations, le modifier ou le supprimer depuis leur compte.",
        ],
      },
      tasks: {
        en: [
          "Account registration, sign-in and logout",
          "Trip details and ratings",
          "Dashboard with expandable trip entries",
          "Creating, reading, updating and deleting trips",
        ],
        fr: [
          "Inscription, connexion et déconnexion",
          "Détails et notes des voyages",
          "Tableau de bord avec des fiches dépliables",
          "Création, consultation, modification et suppression des voyages",
        ],
      },
      result: {
        en: [
          "The project was completed and submitted within the three-day deadline, meeting the course requirements. It brought the React interface, Express backend and MySQL database together in a working surf trip journal.",
          "It demonstrates the complete path from a user action in the browser to a saved database record, alongside account management and an interface for maintaining those records.",
        ],
        fr: [
          "Le projet a été terminé et rendu dans le délai de trois jours, en répondant aux exigences de la formation. Il réunit l’interface React, le backend Express et la base MySQL dans un carnet de voyages de surf fonctionnel.",
          "Il illustre le parcours complet entre une action dans le navigateur et un enregistrement en base de données, avec la gestion des comptes et une interface pour gérer ces données.",
        ],
      },
      nextSteps: {
        en: [
          "Add photo uploads to trips",
          "Display saved trips on an interactive map",
          "Allow users to share trips on social media",
        ],
        fr: [
          "Ajouter des photos aux voyages",
          "Afficher les voyages enregistrés sur une carte interactive",
          "Permettre le partage des voyages sur les réseaux sociaux",
        ],
      },
      figures: [
        {
          value: { en: "3 days", fr: "3 jours" },
          label: {
            en: "Time allowed for the final checkpoint",
            fr: "Délai de l’évaluation finale",
          },
        },
      ],
    },
  },
  {
    category: { en: "Frontend Project", fr: "Projet frontend" },
    name: { en: "Weather Wise", fr: "Weather Wise" },
    summary: {
      en: "A React application that turns current weather data into a score out of 10 for a chosen sport and city. Its rating logic combines weighted weather factors with sports research.",
      fr: "Une application React qui traduit la météo actuelle en une note sur 10 pour le sport et la ville de son choix. Son système de notation combine des facteurs météo pondérés et des recherches sur les sports.",
    },
    liveUrl: "https://weatherwise.netlify.app/",
    repositories: [
      {
        label: { en: "Source code on GitHub", fr: "Code source sur GitHub" },
        href: "https://github.com/Billy-Night/weather_wise_app",
      },
    ],
    technologies: [
      "HTML",
      "CSS",
      "JavaScript",
      "React",
      "React Context",
      "React Router",
      "Emotion",
      "Material UI icons",
      "OpenWeather APIs",
    ],
    photo: weatherWisePhoto,
    photoAlt: {
      en: "Screenshot of Weather Wise a React web application created by Billy",
      fr: "Capture d’écran de Weather Wise, une application frontend créée par Billy Nightingale",
    },
    page: {
      slug: "weather-wise",
      title: {
        en: "Weather Wise: weather ratings for outdoor sports",
        fr: "Weather Wise : une note météo pour les sports de plein air",
      },
      description: {
        en: "A React training project that rates weather conditions for outdoor sports using researched scoring logic and OpenWeather APIs for a selected city.",
        fr: "Un projet de formation React qui évalue la météo pour les sports de plein air, avec un calcul documenté et les API OpenWeather pour la ville choisie.",
      },
      sector: { en: "Weather and sport", fr: "Météo et sport" },
      context: {
        en: "Wild Code School training project",
        fr: "Projet de formation à la Wild Code School",
      },
      services: {
        en: [
          "React frontend",
          "OpenWeather API integration",
          "Sport rating logic",
          "Shared state and navigation",
        ],
        fr: [
          "Frontend React",
          "Intégration des API OpenWeather",
          "Calcul des notes par sport",
          "État partagé et navigation",
        ],
      },
      client: {
        en: [
          "Weather Wise helps people understand how the current weather could affect their chosen sport. Users select a sport and a city, then see the weather and a rating of the conditions.",
          "The application was developed while learning React during my web development training at Wild Code School. It combines an interface for exploring weather data with a documented, sport-specific scoring system.",
        ],
        fr: [
          "Weather Wise aide à comprendre comment la météo actuelle peut influencer la pratique d’un sport. Les utilisateurs choisissent un sport et une ville, puis consultent la météo et une note des conditions.",
          "L’application a été développée pendant mon apprentissage de React, dans le cadre de ma formation en développement web à la Wild Code School. Elle associe une interface de consultation météo à un système de notation documenté, adapté à chaque sport.",
        ],
      },
      problem: {
        en: [
          "A weather forecast provides measurements, but those measurements do not affect every sport in the same way. The aim was to turn the relevant conditions into an easy-to-understand rating for a selected activity and location.",
          "That required both a consistent flow of location and weather data, and a scoring method that could be explained and extended to additional sports.",
        ],
        fr: [
          "Les données météo n’ont pas la même importance pour tous les sports. L’objectif était de traduire les conditions pertinentes en une note facile à comprendre pour une activité et un lieu choisis.",
          "Il fallait à la fois relier les données de localisation et de météo, et définir une méthode de calcul explicable et extensible à d’autres sports.",
        ],
      },
      solution: {
        en: [
          "The application first uses OpenWeather’s geocoding API to find the coordinates of the chosen city. Those coordinates are then used to request current weather and air pollution data.",
          "The rating logic uses weighted weather factors to produce a score out of 10. Sports research, calculation spreadsheets and written explanations document the approach for each sport.",
          "React Context shares state between screens, while React Router handles navigation. The interface uses Emotion for styling and Material UI icons, with a circular indicator for the current rating.",
        ],
        fr: [
          "L’application utilise d’abord l’API de géocodage d’OpenWeather pour trouver les coordonnées de la ville choisie. Ces coordonnées servent ensuite à demander les données de météo actuelle et de pollution de l’air.",
          "Le calcul pondère les facteurs météo pour produire une note sur 10. Des recherches sur les sports, des feuilles de calcul et des explications écrites documentent la méthode pour chaque sport.",
          "React Context partage l’état entre les écrans, tandis que React Router gère la navigation. L’interface utilise Emotion pour les styles et les icônes Material UI, avec un indicateur circulaire pour la note actuelle.",
        ],
      },
      tasks: {
        en: [
          "Sport and city selection",
          "Geocoding, current weather and air pollution API calls",
          "Weighted ratings out of 10",
          "Documented calculations and sports research",
        ],
        fr: [
          "Choix du sport et de la ville",
          "Appels aux API de géocodage, de météo et de pollution de l’air",
          "Notes pondérées sur 10",
          "Calculs documentés et recherches sur les sports",
        ],
      },
      result: {
        en: [
          "The result is a React application that brings location lookup, current conditions and sport-specific ratings into one flow, deployed on Netlify.",
          "The project demonstrates API integration, shared state and the translation of researched criteria into application logic. Its documented calculations provide a basis for refining the ratings and adding sports.",
        ],
        fr: [
          "Le résultat est une application React qui réunit la recherche d’un lieu, les conditions actuelles et les notes par sport dans un même parcours, déployée sur Netlify.",
          "Le projet illustre l’intégration d’API, le partage de l’état et la traduction de critères documentés en logique applicative. Les calculs documentés constituent une base pour affiner les notes et ajouter des sports.",
        ],
      },
      nextSteps: {
        en: ["Add more sports", "Refine the ratings and recommendations for each sport"],
        fr: [
          "Ajouter de nouveaux sports",
          "Affiner les notes et les recommandations pour chaque sport",
        ],
      },
    },
  },
  {
    category: { en: "Client Project", fr: "Projet de client" },
    name: { en: "TROWIT", fr: "TROWIT" },
    summary: {
      en: "The TROWIT project has been created to improve the transfer of business and personal details between people. It fills this need by passing user information digitally in the form of Business Cards. The user can set-up an account and create their digital business cards, they can then order these cards as physical cards, which is a service TROWIT will provide. The user can connect with other users via their cards with a URL link. Apologies but the repository is private, I would be happy to discuss the project on request.",
      fr: "Le projet TROWIT a été créé pour améliorer le transfert d'informations professionnelles et personnelles entre les personnes. Il répond à ce besoin en transmettant les informations des utilisateurs sous forme de cartes de visite numériques. L'utilisateur peut créer un compte et concevoir ses cartes de visite numériques, puis les commander sous forme de cartes physiques, un service que TROWIT proposera. L'utilisateur peut se connecter avec d'autres utilisateurs via leurs cartes grâce à un lien URL. Désolé, mais le dépôt est privé. Je serai heureux de discuter du projet sur demande.",
    },
    technologies: ["HTML", "CSS", "JavaScript", "React", "Node.js", "Express", "MySQL"],
    photo: trowitPhoto,
    photoAlt: {
      en: "Screenshot of the TROWIT full-stack application created by Billy",
      fr: "Capture d'écran de TROWIT, une application fullstack, créée par Billy Nightingale",
    },
  },
];

/** Projects with their own pages, in the same order everywhere they are used. */
export const projectPages: ProjectWithPage[] = [...clientProjects, ...webApps].filter(
  (project): project is ProjectWithPage => project.page !== undefined,
);
