export type Plan = "free" | "paid";

export type TemplateId =
  | "blank"
  | "apology"
  | "birthday"
  | "confession"
  | "love-letter"
  | "profilito"
  | "resume";

export type SectionKind =
  | "hero"
  | "note"
  | "gallery"
  | "timeline"
  | "links"
  | "resume"
  | "cta";

export type SiteSection = {
  id: string;
  kind: SectionKind;
  eyebrow: string;
  title: string;
  body: string;
  imageUrl?: string;
  items?: string[];
};

export type SiteTheme = {
  name: string;
  background: string;
  text: string;
  accent: string;
  muted: string;
};

export type WebsiteContent = {
  id: string;
  ownerId?: string | null;
  templateId: TemplateId;
  title: string;
  slug: string;
  plan: Plan;
  theme: SiteTheme;
  heroImage: string;
  sections: SiteSection[];
  isPublished: boolean;
  updatedAt: string;
};

export type TemplateDefinition = {
  id: TemplateId;
  name: string;
  category: string;
  description: string;
  free: boolean;
  theme: SiteTheme;
  heroImage: string;
  sections: SiteSection[];
};
