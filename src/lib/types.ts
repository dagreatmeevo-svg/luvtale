export type Plan = "free" | "paid";

export type TemplateId =
  | "blank"
  | "apology"
  | "birthday"
  | "confession"
  | "love-letter"
  | "flower-gift"
  | "password-surprise"
  | "scratch-reveal"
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

export type CanvasElementType =
  | "text"
  | "button"
  | "image"
  | "shape"
  | "sticker"
  | "youtube"
  | "audio"
  | "password"
  | "prompt"
  | "scratch"
  | "countdown"
  | "gallery"
  | "envelope"
  | "reaction";

export type CanvasDevice = "mobile" | "tablet" | "desktop";

export type CanvasAspectRatio = "free" | "1:1" | "4:5" | "16:9" | "9:16";

export type CanvasShadow = "none" | "soft" | "lifted" | "strong";

export type CanvasTexture = "paper" | "silk" | "grain" | "none";

export type CanvasElement = {
  id: string;
  type: CanvasElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: number;
  z: number;
  opacity?: number;
  text?: string;
  subtext?: string;
  src?: string;
  fit?: "cover" | "contain";
  imageScale?: number;
  objectPositionX?: number;
  objectPositionY?: number;
  href?: string;
  icon?: string;
  color?: string;
  background?: string;
  borderColor?: string;
  radius?: number;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: number;
  lineHeight?: number;
  letterSpacing?: number;
  align?: "left" | "center" | "right";
  shape?: "rect" | "circle" | "heart" | "cloud" | "note" | "polaroid" | "ribbon" | "seal";
  sticker?: "flower" | "cloud" | "heart" | "sparkle" | "seal" | "ribbon" | "note";
  effect?: "none" | "float" | "pulse" | "drift";
  revealText?: string;
  password?: string;
  acceptedPageId?: string;
  declinedPageId?: string;
  date?: string;
  items?: string[];
  audioUrl?: string;
  autoplay?: boolean;
  muted?: boolean;
  startTime?: number;
  controls?: boolean;
  shadow?: CanvasShadow;
  aspectRatio?: CanvasAspectRatio;
  locked?: boolean;
};

export type CanvasDeviceLayout = {
  width: number;
  height: number;
  background: string;
  backgroundImage?: string;
  backgroundFit?: "cover" | "contain";
  backgroundScale?: number;
  backgroundPositionX?: number;
  backgroundPositionY?: number;
  texture?: CanvasTexture;
  elements: CanvasElement[];
};

export type CanvasPage = {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  backgroundImage?: string;
  backgroundFit?: "cover" | "contain";
  backgroundScale?: number;
  backgroundPositionX?: number;
  backgroundPositionY?: number;
  texture?: CanvasTexture;
  elements: CanvasElement[];
  deviceLayouts?: Partial<Record<CanvasDevice, CanvasDeviceLayout>>;
};

export type CanvasSite = {
  version: 1;
  activePageId: string;
  pages: CanvasPage[];
  settings: {
    passwordEnabled: boolean;
    password: string;
    lockTitle: string;
    lockSubtitle: string;
    musicEnabled: boolean;
    musicUrl?: string;
    confettiOnUnlock: boolean;
  };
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
  canvas?: CanvasSite;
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
  canvas?: CanvasSite;
};
