import type {
  Plan,
  SectionKind,
  SiteSection,
  SiteTheme,
  TemplateDefinition,
  TemplateId,
  WebsiteContent,
} from "./types";
import { createCanvasSite } from "./canvas";

export const FREE_TEMPLATE_IDS: TemplateId[] = ["blank", "apology", "birthday"];

export const FREE_LIMITS = {
  maxTemplates: 3,
  maxPublishedSites: 1,
  maxSections: 4,
  colorThemes: 3,
};

export const THEMES: SiteTheme[] = [
  {
    name: "Ivory Rose",
    background: "#fbf7ef",
    text: "#171412",
    accent: "#a83f52",
    muted: "#766e63",
  },
  {
    name: "Ink Gold",
    background: "#111111",
    text: "#fff8ec",
    accent: "#bd8b45",
    muted: "#b9ada0",
  },
  {
    name: "Olive Paper",
    background: "#f2f0e7",
    text: "#1a1b16",
    accent: "#69724d",
    muted: "#6c6b5c",
  },
  {
    name: "Cobalt Studio",
    background: "#f7f7fb",
    text: "#111827",
    accent: "#244f8f",
    muted: "#657086",
  },
  {
    name: "Crimson Night",
    background: "#160f12",
    text: "#fff5ed",
    accent: "#cf5a68",
    muted: "#c2a7a4",
  },
];

const sampleImage = "/images/luvtale-template-collage.png";

const section = (
  id: string,
  kind: SectionKind,
  eyebrow: string,
  title: string,
  body: string,
  items: string[] = [],
  imageUrl = sampleImage,
): SiteSection => ({ id, kind, eyebrow, title, body, items, imageUrl });

export const templates: TemplateDefinition[] = [
  {
    id: "blank",
    name: "Blank",
    category: "Clean start",
    description: "A refined empty canvas with structure, polish, and room to shape anything.",
    free: true,
    theme: THEMES[0],
    heroImage: "/images/luvtale-hero.png",
    sections: [
      section(
        "hero",
        "hero",
        "New page",
        "Your page title",
        "Start with a premium one-page frame, then replace every word, image, color, and section.",
        ["Polished hero", "Editorial image", "Share-ready route"],
      ),
      section("cta", "cta", "Publish", "Ready when you are", "Save the site, publish it, and send the link."),
    ],
  },
  {
    id: "apology",
    name: "Apology",
    category: "Personal",
    description: "Warm, direct, and mature, designed for an apology that feels considered.",
    free: true,
    theme: THEMES[2],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "For you", "I owe you more than a quick message", "A calm page for taking responsibility with care and clarity."),
      section("note", "note", "What I mean", "I listened, and I understand", "Use this section to say what happened, what you learned, and what changes next."),
      section("timeline", "timeline", "Next steps", "Small proof over big promises", "Show concrete commitments instead of vague lines.", ["Give space", "Follow through", "Check in thoughtfully"]),
    ],
  },
  {
    id: "birthday",
    name: "Birthday",
    category: "Celebration",
    description: "Elegant celebration page with a quiet luxury feel and a personal timeline.",
    free: true,
    theme: THEMES[3],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "Birthday note", "Another year of you", "A polished one-page birthday message that feels personal, not templated."),
      section("gallery", "gallery", "Moments", "A few scenes worth keeping", "Add images, memories, and the lines that make the day yours.", ["First toast", "Favorite photo", "A wish for this year"]),
      section("cta", "cta", "Final note", "Save this one", "Publish the page and share it as a private-feeling link."),
    ],
  },
  {
    id: "confession",
    name: "Confession",
    category: "Personal",
    description: "Sharp, cinematic, and careful, for saying something important without clutter.",
    free: false,
    theme: THEMES[4],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "No pressure", "There is something I want to tell you", "A direct page with enough space for honesty and restraint."),
      section("note", "note", "The truth", "I kept coming back to this", "Write the message in your own voice, then publish when it feels right."),
      section("cta", "cta", "After this", "Whatever you feel is okay", "Close with clarity and respect."),
    ],
  },
  {
    id: "love-letter",
    name: "Love Letter",
    category: "Personal",
    description: "Editorial letter layout with refined spacing, image moments, and a cinematic close.",
    free: false,
    theme: THEMES[0],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "A letter", "The part I keep thinking about", "A modern love letter that feels designed without becoming decorative."),
      section("timeline", "timeline", "Archive", "Pieces of us", "Turn memories into a composed scroll.", ["The first day", "The quiet favorite", "The next plan"]),
      section("note", "note", "Always", "This is what stayed", "Use the editor to make it sound exactly like you."),
    ],
  },
  {
    id: "flower-gift",
    name: "Flower Gift",
    category: "Interactive gift",
    description:
      "Long-distance bouquet flow with keypad unlock, animated stickers, gallery, and letter reveal.",
    free: false,
    theme: THEMES[4],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "A bouquet", "A bouquet for you", "Unlock a small gift page with floating flowers and a personal note."),
      section("note", "note", "Distance", "Far, but not absent", "A premium romantic gift page with interactive reveals."),
    ],
  },
  {
    id: "password-surprise",
    name: "Password Surprise",
    category: "Interactive gift",
    description:
      "A tasteful password-protected surprise with keypad entry and a hidden scratch reveal.",
    free: false,
    theme: THEMES[0],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "Locked", "Locked surprise", "Give the page a personal code before the gift opens."),
      section("note", "note", "Reveal", "The soft part", "A hidden note and image reveal after unlock."),
    ],
  },
  {
    id: "scratch-reveal",
    name: "Scratch Reveal",
    category: "Interactive gift",
    description:
      "Polaroid-style photo collage with scratch cards, sealed notes, and hidden messages.",
    free: false,
    theme: THEMES[4],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "Scratch", "Scratch the memories", "Reveal hidden photos and messages in a premium collage."),
      section("gallery", "gallery", "Photos", "Small archive", "A cinematic gift interaction for special moments."),
    ],
  },
  {
    id: "profilito",
    name: "Profilito",
    category: "Profile",
    description: "A premium bio link page for creators, founders, and public profiles.",
    free: false,
    theme: THEMES[1],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "Profile", "Name, title, and one confident line", "Introduce yourself with a strong visual and concise profile copy."),
      section("links", "links", "Links", "Where to go next", "Add the most important destinations.", ["Portfolio", "Book a call", "Instagram", "Email"]),
      section("gallery", "gallery", "Selected", "Recent work", "Feature a handful of proof points or images."),
    ],
  },
  {
    id: "resume",
    name: "Resume",
    category: "Career",
    description: "A compact personal resume site with crisp sections and a shareable route.",
    free: false,
    theme: THEMES[3],
    heroImage: sampleImage,
    sections: [
      section("hero", "hero", "Resume", "Product-minded designer and builder", "A concise one-page resume that works as a polished personal site."),
      section("resume", "resume", "Experience", "Recent roles", "List roles, outcomes, and the work you want to be known for.", ["Lead Designer at Studio", "Built launch systems", "Improved conversion by 22%"]),
      section("links", "links", "Contact", "Open to sharp teams", "Add contact, portfolio, and social links.", ["Email", "LinkedIn", "Portfolio"]),
    ],
  },
];

export function getTemplate(id?: string | null) {
  return templates.find((template) => template.id === id) ?? templates[0];
}

export function canUseTemplate(templateId: TemplateId, plan: Plan) {
  void templateId;
  void plan;
  return true;
}

export function makeSlug(input: string) {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return cleaned || `luvtale-${Math.random().toString(36).slice(2, 8)}`;
}

export function createWebsiteFromTemplate(
  templateId: TemplateId,
  plan: Plan,
): WebsiteContent {
  const template = getTemplate(templateId);
  const title = template.name === "Blank" ? "Untitled Luvtale" : `${template.name} Page`;
  const canvas = createCanvasSite(template.id, title);

  return {
    id: crypto.randomUUID(),
    ownerId: null,
    templateId: template.id,
    title,
    slug: makeSlug(title),
    plan,
    theme: template.theme,
    heroImage: template.heroImage,
    sections: template.sections.map((item) => ({ ...item, items: [...(item.items ?? [])] })),
    canvas,
    isPublished: false,
    updatedAt: new Date().toISOString(),
  };
}
