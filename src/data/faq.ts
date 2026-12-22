// The homepage FAQ. Each entry holds a question and its answer in both
// languages. To add one, copy an entry and change its text: the page shows
// them in this order, and the first is open when the page loads.
// Used by src/components/home/HomeFaq.astro.
import type { Lang } from "../i18n/routes";

interface FaqEntry {
  question: Record<Lang, string>;
  answer: Record<Lang, string>;
}

export const faq: FaqEntry[] = [
  {
    question: {
      en: "How much does a website cost?",
      fr: "Combien coûte un site internet ?",
    },
    answer: {
      en: "Most business website projects start from around €1,500, with one-page starter sites available from €700. The final price depends on the number of pages, content and features you need, such as online booking or an online shop. After discussing your project, I’ll provide a tailored quote.",
      fr: "La plupart des projets de sites internet professionnels commencent à partir d’environ 1 500 €, avec des sites d’une page disponibles dès 700 €. Le prix final dépend du nombre de pages, du contenu et des fonctionnalités souhaitées, comme la réservation en ligne ou une boutique en ligne. Après avoir échangé sur votre projet, je vous proposerai un devis personnalisé.",
    },
  },
  {
    question: {
      en: "Can you redesign my existing website?",
      fr: "Pouvez-vous refondre un site internet existant ?",
    },
    answer: {
      en: "Yes. Whether your current website needs a visual refresh, improved performance, better SEO, or new functionality, I can help modernise and optimise it.",
      fr: "Oui. Que votre site ait besoin d’un nouveau design, de meilleures performances, d’un SEO plus efficace ou de nouvelles fonctionnalités, je peux vous aider à le moderniser et à l’optimiser.",
    },
  },
  {
    question: {
      en: "How long does it take to build a website?",
      fr: "Combien de temps faut-il pour créer un site internet ?",
    },
    answer: {
      en: "Most projects take around 4–8 weeks from our first discussion to launch. Smaller websites can be completed sooner, while more complex projects may take longer. The timeline also depends on having your content and feedback ready.",
      fr: "La plupart des projets prennent environ 4 à 8 semaines entre notre premier échange et la mise en ligne. Les sites plus simples peuvent être réalisés plus rapidement, tandis que les projets plus complexes peuvent demander davantage de temps. Le délai dépend également de la disponibilité de vos contenus et de la rapidité de vos retours.",
    },
  },
  {
    question: {
      en: "Will my website appear on Google?",
      fr: "Mon site apparaîtra-t-il sur Google ?",
    },
    answer: {
      en: "Every website is built with SEO best practices in mind, including performance, accessibility, technical SEO, and clear site structure. SEO is a long-term process, but your website will be set up to give you the best possible foundation.",
      fr: "Chaque site est conçu selon les bonnes pratiques SEO, notamment en matière de performance, d’accessibilité, de référencement technique et de structure du contenu. Le SEO est un travail de long terme, mais votre site sera construit sur des bases solides pour maximiser ses chances de visibilité.",
    },
  },
  {
    question: {
      en: "Do you provide maintenance?",
      fr: "Proposez-vous un service de maintenance ?",
    },
    answer: {
      en: "Yes. Ongoing maintenance plans are available and can include updates, backups, security monitoring, performance checks, and technical support.",
      fr: "Oui. Des forfaits de maintenance sont disponibles et peuvent inclure les mises à jour, les sauvegardes, la surveillance de la sécurité, les contrôles de performance et l’assistance technique.",
    },
  },
  {
    question: {
      en: "Do I own my website?",
      fr: "Suis-je propriétaire de mon site internet ?",
    },
    answer: {
      en: "Yes. Once the project is complete and paid for, you own the website and its content. You'll also receive access to the tools needed to manage it.",
      fr: "Oui. Une fois le projet terminé et réglé, vous êtes propriétaire de votre site et de son contenu. Vous recevrez également les accès aux outils nécessaires pour le gérer.",
    },
  },
];
