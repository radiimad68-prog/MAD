export type SupportedLanguage = "auto" | "en" | "fr" | "ar" | "es";

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  greetingHint: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "auto",
    label: "Auto-detect",
    nativeLabel: "Auto",
    greetingHint: "Speak in English, French, Arabic, or Spanish",
  },
  {
    code: "en",
    label: "English",
    nativeLabel: "English",
    greetingHint: "Ask about Imad's sales, telecom & marketing background",
  },
  {
    code: "fr",
    label: "French",
    nativeLabel: "Français",
    greetingHint: "Échangez sur son parcours commercial et son stage",
  },
  {
    code: "ar",
    label: "Arabic",
    nativeLabel: "العربية",
    greetingHint: "تحدّث مع ماد حول مسيرة عماد ومهاراته المهنية",
  },
  {
    code: "es",
    label: "Spanish",
    nativeLabel: "Español",
    greetingHint: "Pregunta sobre su experiencia y formación internacional",
  },
];

export const SUGGESTED_PROMPTS: Array<{
  lang: SupportedLanguage;
  text: string;
}> = [
  {
    lang: "en",
    text: "Give me a 30-second briefing on Imad's profile and internship goal.",
  },
  {
    lang: "fr",
    text: "Présente-moi son expérience chez Bouygues Telecom et Free Mobile.",
  },
  {
    lang: "ar",
    text: "ما هي أبرز مهارات عماد التقنية والتجارية؟",
  },
  {
    lang: "es",
    text: "¿Qué formación internacional tiene Imad en comercio y marketing?",
  },
];

export const IMAD_PROFILE = {
  name: "Imad Eddine RADI",
  assistantName: "MAD",
  location: "Paris, Île-de-France",
  email: "Radiimad68@gmail.com",
  phone: "06 26 30 38 43",
  cvUrl: "/assets/aistudio/CV.pdf__1__e5449c86.pdf",
  summary:
    "Experienced in the commercial sector with hands-on expertise in consultative sales, client relationship management, after-sales support, and managerial planning. Currently pursuing a Bachelor 3 in Management of Organizations at ESCE and seeking a 4-month internship to contribute immediate commercial value.",
  metrics: [
    { label: "Target Role", value: "4-Month Internship" },
    { label: "Location", value: "Paris, Île-de-France" },
    { label: "Field Experience", value: "22 Months Commercial & Marketing" },
    { label: "Assistant Languages", value: "EN · FR · AR · ES" },
  ],
  experiences: [
    {
      role: "Conseiller Client",
      company: "Bouygues Telecom",
      period: "Dec 2023 – Jan 2025",
      duration: "12 months",
      location: "Algiers",
      missions: [
        "Promoted telecommunications products and service plans to diverse clientele",
        "Managed ongoing client relationships and after-sales service (SAV)",
        "Identified and prospected new customer opportunities",
        "Delivered technical and commercial assistance across service touchpoints",
      ],
    },
    {
      role: "Commercial",
      company: "Free Mobile",
      period: "Aug 2023 – Dec 2023",
      duration: "5 months",
      location: "Algiers",
      missions: [
        "Prospected new clients and expanded regional customer acquisition",
        "Built and nurtured a dedicated client portfolio",
        "Handled commercial objections and led contract negotiations",
        "Ensured high post-sale client satisfaction and retention",
      ],
    },
    {
      role: "Chargé Marketing",
      company: "Abdi Ibrahim Remède Pharma",
      period: "Mar 2022 – Jul 2022",
      duration: "5 months",
      location: "Algiers",
      missions: [
        "Organized promotional events and field brand activations",
        "Analyzed market data to monitor commercial performance",
        "Identified emerging growth opportunities in target segments",
        "Proposed tailored marketing strategies aligned with product goals",
      ],
    },
  ],
  education: [
    {
      degree: "Bachelor 3 en Management des Organisations",
      institution: "ESCE International Business School",
      period: "Feb 2025 – In progress",
      detail: "Paris, France",
    },
    {
      degree: "Master 1 en Marketing Digital",
      institution: "EFTG Business School",
      period: "Sep 2022 – Jun 2023",
      detail: "Algiers",
    },
    {
      degree: "Double Diplôme Licence / Bachelor en Commerce International",
      institution:
        "EFTG Business School & Escuela Internacional de Negocios CESTE",
      period: "Sep 2019 – Jul 2022",
      detail: "Algiers · Spain",
    },
  ],
  tools: [
    {
      name: "CRM HIMOB",
      note: "Client history & after-sales service (SAV)",
    },
    {
      name: "HICAS / BE360",
      note: "Sales pipeline & customer history tracking",
    },
    {
      name: "Word & PowerPoint",
      note: "Executive reporting & commercial presentations",
    },
    {
      name: "Canva",
      note: "Marketing collateral & promotional visuals",
    },
  ],
  strengths: [
    "Strong interpersonal communication",
    "Active listening & client empathy",
    "Collaborative team mindset",
    "Versatility & operational rigor",
  ],
  cvLanguages: [
    { name: "French", level: "Bilingual" },
    { name: "English", level: "Intermediate-fluent" },
  ],
  interests: ["Video games", "Music", "Football"],
};
