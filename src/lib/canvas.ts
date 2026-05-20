import type {
  CanvasDevice,
  CanvasDeviceLayout,
  CanvasElement,
  CanvasAspectRatio,
  CanvasElementType,
  CanvasPage,
  CanvasSite,
  TemplateId,
} from "./types";

const heroImage = "/images/luvtale-hero.png";
const collageImage = "/images/luvtale-template-collage.png";

export const DEVICE_PRESETS: Record<
  CanvasDevice,
  { label: string; width: number; height: number }
> = {
  mobile: { label: "Mobile", width: 390, height: 760 },
  tablet: { label: "Tablet", width: 768, height: 960 },
  desktop: { label: "Desktop", width: 1100, height: 760 },
};

export const DEVICE_ORDER: CanvasDevice[] = ["mobile", "tablet", "desktop"];

export const CANVAS_PRESETS = DEVICE_PRESETS.mobile;

export const ASPECT_RATIO_OPTIONS: CanvasAspectRatio[] = [
  "free",
  "16:9",
  "9:16",
  "1:1",
  "4:5",
];

export const FONT_OPTIONS = [
  "Geist",
  "Georgia",
  "Times New Roman",
  "Trebuchet MS",
  "Courier New",
  "Arial",
];

export const STICKER_OPTIONS: NonNullable<CanvasElement["sticker"]>[] = [
  "flower",
  "cloud",
  "heart",
  "sparkle",
  "seal",
  "ribbon",
  "note",
];

export const SHAPE_OPTIONS: NonNullable<CanvasElement["shape"]>[] = [
  "rect",
  "circle",
  "heart",
  "cloud",
  "note",
  "polaroid",
  "ribbon",
  "seal",
];

function id(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function element(
  type: CanvasElementType,
  patch: Partial<CanvasElement>,
): CanvasElement {
  return {
    id: id(type),
    type,
    x: 40,
    y: 80,
    width: 160,
    height: 80,
    rotate: 0,
    z: 1,
    opacity: 1,
    color: "#201414",
    background: "transparent",
    borderColor: "rgba(32,20,20,0.12)",
    radius: 16,
    fontFamily: "Geist",
    fontSize: 22,
    fontWeight: 600,
    lineHeight: 1.1,
    letterSpacing: 0,
    align: "center",
    ...patch,
  };
}

function page(
  name: string,
  background: string,
  elements: CanvasElement[],
  patch: Partial<CanvasPage> = {},
): CanvasPage {
  return {
    id: id("page"),
    name,
    width: CANVAS_PRESETS.width,
    height: CANVAS_PRESETS.height,
    background,
    texture: "paper",
    elements,
    ...patch,
  };
}

const lockSettings = {
  passwordEnabled: false,
  password: "143",
  lockTitle: "For you",
  lockSubtitle: "Enter the date only we know",
  musicEnabled: false,
  musicUrl: "",
  confettiOnUnlock: true,
};

export function createCanvasSite(
  templateId: TemplateId,
  title: string,
): CanvasSite {
  const pages = createPages(templateId, title);

  return {
    version: 1,
    activePageId: pages[0].id,
    pages,
    settings:
      templateId === "password-surprise" || templateId === "flower-gift"
        ? {
            ...lockSettings,
            passwordEnabled: false,
            password: "143",
            lockTitle: "A bouquet for you",
            lockSubtitle: "Unlock with our tiny code",
            musicEnabled: true,
            musicUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
          }
        : lockSettings,
  };
}

export function getActiveCanvasPage(canvas: CanvasSite) {
  return canvas.pages.find((pageItem) => pageItem.id === canvas.activePageId) ?? canvas.pages[0];
}

export function withActiveCanvasPage(
  canvas: CanvasSite,
  updater: (page: CanvasPage) => CanvasPage,
) {
  const activeId = canvas.activePageId;
  return {
    ...canvas,
    pages: canvas.pages.map((pageItem) =>
      pageItem.id === activeId ? updater(pageItem) : pageItem,
    ),
  };
}

function cloneElement(elementItem: CanvasElement): CanvasElement {
  return {
    ...elementItem,
    items: elementItem.items ? [...elementItem.items] : undefined,
  };
}

function pageToLayout(pageItem: CanvasPage): CanvasDeviceLayout {
  return {
    width: pageItem.width,
    height: pageItem.height,
    background: pageItem.background,
    backgroundImage: pageItem.backgroundImage,
    backgroundFit: pageItem.backgroundFit,
    backgroundScale: pageItem.backgroundScale,
    backgroundPositionX: pageItem.backgroundPositionX,
    backgroundPositionY: pageItem.backgroundPositionY,
    texture: pageItem.texture,
    elements: pageItem.elements.map(cloneElement),
  };
}

function clampElement(elementItem: CanvasElement, layout: CanvasDeviceLayout) {
  const width = Math.max(24, Math.min(layout.width - 24, elementItem.width));
  const height = Math.max(24, Math.min(layout.height - 24, elementItem.height));

  return {
    ...elementItem,
    width,
    height,
    x: Math.round(Math.max(-80, Math.min(layout.width - 24, elementItem.x))),
    y: Math.round(Math.max(-80, Math.min(layout.height - 24, elementItem.y))),
  };
}

function scaleElement(
  elementItem: CanvasElement,
  scale: number,
  offsetX: number,
  offsetY: number,
  layout: CanvasDeviceLayout,
) {
  return clampElement(
    {
      ...cloneElement(elementItem),
      x: Math.round(offsetX + elementItem.x * scale),
      y: Math.round(offsetY + elementItem.y * scale),
      width: Math.round(elementItem.width * scale),
      height: Math.round(elementItem.height * scale),
      fontSize: elementItem.fontSize
        ? Math.round(elementItem.fontSize * Math.min(1.24, Math.max(0.82, scale)))
        : elementItem.fontSize,
    },
    layout,
  );
}

export function createDeviceLayout(
  pageItem: CanvasPage,
  device: CanvasDevice,
): CanvasDeviceLayout {
  if (device === "mobile") {
    return pageToLayout(pageItem);
  }

  const preset = DEVICE_PRESETS[device];
  const layout: CanvasDeviceLayout = {
    width: preset.width,
    height: preset.height,
    background: pageItem.background,
    backgroundImage: pageItem.backgroundImage,
    backgroundFit: pageItem.backgroundFit,
    backgroundScale: pageItem.backgroundScale,
    backgroundPositionX: pageItem.backgroundPositionX,
    backgroundPositionY: pageItem.backgroundPositionY,
    texture: pageItem.texture,
    elements: [],
  };
  const scale = Math.min(preset.width / pageItem.width, preset.height / pageItem.height);
  const fittedScale = device === "desktop" ? Math.min(1.12, scale) : Math.min(1.22, scale);
  const offsetX = Math.round((preset.width - pageItem.width * fittedScale) / 2);
  const offsetY = Math.round((preset.height - pageItem.height * fittedScale) / 2);

  layout.elements = pageItem.elements.map((elementItem) =>
    scaleElement(elementItem, fittedScale, offsetX, offsetY, layout),
  );

  return layout;
}

export function resolveCanvasPage(
  pageItem: CanvasPage,
  device: CanvasDevice = "mobile",
): CanvasPage {
  const layout = pageItem.deviceLayouts?.[device] ?? createDeviceLayout(pageItem, device);

  return {
    ...pageItem,
    width: layout.width,
    height: layout.height,
    background: layout.background,
    backgroundImage: layout.backgroundImage,
    backgroundFit: layout.backgroundFit,
    backgroundScale: layout.backgroundScale,
    backgroundPositionX: layout.backgroundPositionX,
    backgroundPositionY: layout.backgroundPositionY,
    texture: layout.texture,
    elements: layout.elements,
  };
}

function cloneLayout(layout: CanvasDeviceLayout): CanvasDeviceLayout {
  return {
    ...layout,
    elements: layout.elements.map(cloneElement),
  };
}

export function withActiveCanvasPageDeviceLayout(
  canvas: CanvasSite,
  device: CanvasDevice,
  updater: (layout: CanvasDeviceLayout, basePage: CanvasPage) => CanvasDeviceLayout,
) {
  const activeId = canvas.activePageId;

  return {
    ...canvas,
    pages: canvas.pages.map((pageItem) => {
      if (pageItem.id !== activeId) {
        return pageItem;
      }

      const currentLayout = pageItem.deviceLayouts?.[device] ?? createDeviceLayout(pageItem, device);
      const nextLayout = updater(cloneLayout(currentLayout), pageItem);
      const deviceLayouts = {
        ...pageItem.deviceLayouts,
        [device]: nextLayout,
      };

      if (device === "mobile") {
        return {
          ...pageItem,
          width: nextLayout.width,
          height: nextLayout.height,
          background: nextLayout.background,
          backgroundImage: nextLayout.backgroundImage,
          backgroundFit: nextLayout.backgroundFit,
          backgroundScale: nextLayout.backgroundScale,
          backgroundPositionX: nextLayout.backgroundPositionX,
          backgroundPositionY: nextLayout.backgroundPositionY,
          texture: nextLayout.texture,
          elements: nextLayout.elements,
          deviceLayouts,
        };
      }

      return {
        ...pageItem,
        deviceLayouts,
      };
    }),
  };
}

export function getCanvasDeviceForWidth(width: number): CanvasDevice {
  if (width >= 960) {
    return "desktop";
  }

  if (width >= 640) {
    return "tablet";
  }

  return "mobile";
}

export function getAspectRatioValue(aspectRatio?: CanvasAspectRatio) {
  switch (aspectRatio) {
    case "1:1":
      return 1;
    case "4:5":
      return 4 / 5;
    case "16:9":
      return 16 / 9;
    case "9:16":
      return 9 / 16;
    case "free":
    default:
      return null;
  }
}

export function createElement(type: CanvasElementType, z = 1): CanvasElement {
  const base = { x: 92, y: 220, z };

  switch (type) {
    case "text":
      return element("text", {
        ...base,
        width: 220,
        height: 84,
        text: "Write something beautiful",
        fontFamily: "Georgia",
        fontSize: 28,
        color: "#7c1f31",
      });
    case "button":
      return element("button", {
        ...base,
        y: 360,
        width: 170,
        height: 48,
        text: "Open surprise",
        href: "#next",
        icon: "arrow",
        background: "#b94a5b",
        color: "#fff8f1",
        radius: 999,
        shadow: "soft",
      });
    case "image":
      return element("image", {
        ...base,
        width: 180,
        height: 220,
        src: collageImage,
        fit: "cover",
        imageScale: 1,
        objectPositionX: 50,
        objectPositionY: 50,
        background: "#fff7ef",
        radius: 8,
        shadow: "lifted",
        aspectRatio: "4:5",
      });
    case "shape":
      return element("shape", {
        ...base,
        width: 170,
        height: 110,
        shape: "note",
        background: "#fff8eb",
        borderColor: "rgba(124,31,49,0.18)",
      });
    case "sticker":
      return element("sticker", {
        ...base,
        width: 86,
        height: 86,
        sticker: "flower",
        color: "#b94a5b",
        effect: "float",
      });
    case "youtube":
      return element("youtube", {
        ...base,
        width: 260,
        height: 146,
        src: "https://www.youtube.com/embed/dQw4w9WgXcQ",
        radius: 14,
        autoplay: false,
        muted: true,
        controls: true,
        startTime: 0,
        shadow: "lifted",
        aspectRatio: "16:9",
      });
    case "audio":
      return element("audio", {
        ...base,
        width: 230,
        height: 58,
        text: "Play our song",
        audioUrl: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
        background: "rgba(255,255,255,0.76)",
      });
    case "password":
      return element("password", {
        ...base,
        width: 210,
        height: 230,
        text: "Enter the code",
        password: "143",
        background: "rgba(255,250,246,0.72)",
      });
    case "prompt":
      return element("prompt", {
        ...base,
        y: 260,
        width: 230,
        height: 150,
        text: "Would you like to see your gift?",
        subtext: "No pressure, just a tiny surprise.",
        background: "rgba(255,255,255,0.64)",
      });
    case "scratch":
      return element("scratch", {
        ...base,
        width: 190,
        height: 240,
        text: "Scratch me",
        revealText: "The hidden photo lives here.",
        src: collageImage,
        fit: "cover",
        imageScale: 1,
        objectPositionX: 50,
        objectPositionY: 50,
        background: "#d2c7c3",
        radius: 8,
        shadow: "lifted",
        aspectRatio: "4:5",
      });
    case "countdown":
      return element("countdown", {
        ...base,
        width: 230,
        height: 92,
        text: "Until our day",
        date: "2026-12-31T20:00:00",
        background: "rgba(255,255,255,0.72)",
      });
    case "gallery":
      return element("gallery", {
        ...base,
        width: 260,
        height: 170,
        items: [heroImage, collageImage, heroImage],
        fit: "cover",
        imageScale: 1,
        objectPositionX: 50,
        objectPositionY: 50,
        background: "#fff8ed",
        radius: 18,
        shadow: "soft",
        aspectRatio: "16:9",
      });
    case "envelope":
      return element("envelope", {
        ...base,
        width: 260,
        height: 170,
        text: "Open the letter",
        revealText: "I made this page because distance deserves a little ceremony.",
        background: "#f6e6d7",
        color: "#7c1f31",
      });
    case "reaction":
      return element("reaction", {
        ...base,
        width: 120,
        height: 80,
        text: "3766",
        icon: "heart",
        color: "#fff",
        background: "rgba(122,22,42,0.68)",
      });
  }
}

function createPages(templateId: TemplateId, title: string): CanvasPage[] {
  switch (templateId) {
    case "apology":
      return apologyPages();
    case "birthday":
      return birthdayPages();
    case "confession":
      return confessionPages();
    case "love-letter":
      return loveLetterPages();
    case "flower-gift":
      return flowerGiftPages();
    case "password-surprise":
      return passwordSurprisePages();
    case "scratch-reveal":
      return scratchRevealPages();
    case "profilito":
      return profilitoPages();
    case "resume":
      return resumePages();
    case "blank":
    default:
      return blankPages(title);
  }
}

function blankPages(title: string) {
  return [
    page("Canvas", "linear-gradient(135deg, #fffaf3 0%, #f1e5da 100%)", [
      element("shape", {
        x: 32,
        y: 56,
        width: 326,
        height: 600,
        z: 1,
        shape: "note",
        background: "rgba(255,255,255,0.62)",
        borderColor: "rgba(28,20,16,0.12)",
        radius: 28,
      }),
      element("text", {
        x: 62,
        y: 116,
        width: 266,
        height: 120,
        z: 3,
        text: title,
        fontFamily: "Georgia",
        fontSize: 42,
        color: "#171412",
      }),
      element("text", {
        x: 66,
        y: 264,
        width: 252,
        height: 112,
        z: 3,
        text: "Drag anything, add interactive blocks, then publish the exact same canvas.",
        fontSize: 16,
        fontWeight: 450,
        lineHeight: 1.45,
        color: "#74655b",
      }),
      element("button", {
        x: 104,
        y: 442,
        width: 184,
        height: 52,
        z: 3,
        text: "Start the story",
        background: "#171412",
        color: "#fff8ed",
        radius: 999,
      }),
      element("sticker", {
        x: 272,
        y: 88,
        width: 64,
        height: 64,
        z: 4,
        sticker: "sparkle",
        color: "#bd8b45",
        effect: "pulse",
      }),
    ]),
  ];
}

function flowerGiftPages() {
  const gift = page("Locked bouquet", "radial-gradient(circle at 20% 20%, #f8d4d7 0%, transparent 28%), radial-gradient(circle at 82% 18%, #a83f52 0%, transparent 24%), #fff7ec", [
    element("sticker", { x: -18, y: 84, width: 160, height: 92, z: 2, sticker: "cloud", color: "#b44d59", effect: "drift", rotate: -8 }),
    element("sticker", { x: 254, y: 282, width: 150, height: 88, z: 2, sticker: "cloud", color: "#9d3748", effect: "drift", rotate: 6 }),
    element("sticker", { x: 280, y: 42, width: 54, height: 54, z: 3, sticker: "heart", color: "#8f2131", effect: "pulse" }),
    element("sticker", { x: 38, y: 622, width: 86, height: 86, z: 5, sticker: "flower", color: "#b94a5b", effect: "float" }),
    element("text", { x: 76, y: 216, width: 238, height: 84, z: 4, text: "A bouquet for you", fontFamily: "Georgia", fontSize: 34, color: "#7d2032" }),
    element("text", { x: 80, y: 306, width: 228, height: 46, z: 4, text: "From far away, made to feel close.", fontSize: 14, fontWeight: 520, color: "#7c6261" }),
    element("password", { x: 92, y: 388, width: 206, height: 224, z: 5, text: "Enter 143", password: "143", background: "rgba(255,255,255,0.48)" }),
  ]);

  const open = page("Bouquet reveal", "linear-gradient(135deg, #4b0712 0%, #7b1627 58%, #22060a 100%)", [
    element("shape", { x: 28, y: 62, width: 330, height: 610, z: 1, shape: "rect", background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.18)", radius: 30 }),
    element("text", { x: 52, y: 94, width: 286, height: 98, z: 3, text: "Distance is real. So is this.", fontFamily: "Georgia", fontSize: 34, color: "#fff3e7" }),
    element("gallery", { x: 50, y: 220, width: 290, height: 186, z: 3, items: [collageImage, heroImage, collageImage], background: "#fff8ed" }),
    element("envelope", { x: 58, y: 448, width: 274, height: 164, z: 4, text: "Open the note", revealText: "I would still pick you across every timezone.", background: "#f5e5d8", color: "#7c1f31" }),
    element("reaction", { x: 238, y: 622, width: 106, height: 72, z: 5, text: "3766", background: "rgba(255,255,255,0.14)" }),
  ]);
  gift.elements.find((item) => item.type === "password")!.acceptedPageId = open.id;
  return [gift, open];
}

function passwordSurprisePages() {
  const first = flowerGiftPages()[0];
  first.name = "Password";
  first.elements = [
    ...first.elements.slice(0, 4),
    element("shape", { x: 82, y: 150, width: 226, height: 220, z: 3, shape: "seal", background: "rgba(255,255,255,0.28)", borderColor: "rgba(124,31,49,0.16)" }),
    element("text", { x: 96, y: 204, width: 198, height: 68, z: 4, text: "Locked surprise", fontFamily: "Georgia", fontSize: 30, color: "#7d2032" }),
    element("password", { x: 92, y: 396, width: 206, height: 224, z: 5, text: "Tap your code", password: "143", background: "rgba(255,255,255,0.48)" }),
  ];
  const reveal = page("Surprise", "linear-gradient(180deg, #fff7ed 0%, #f3d6d9 100%)", [
    element("sticker", { x: 42, y: 64, width: 80, height: 80, z: 2, sticker: "flower", color: "#b94a5b", effect: "float" }),
    element("text", { x: 58, y: 164, width: 274, height: 106, z: 3, text: "You unlocked the soft part.", fontFamily: "Georgia", fontSize: 36, color: "#7c1f31" }),
    element("scratch", { x: 92, y: 332, width: 206, height: 254, z: 4, text: "Scratch me", revealText: "A hidden memory just for you.", src: heroImage }),
  ]);
  first.elements.find((item) => item.type === "password")!.acceptedPageId = reveal.id;
  return [first, reveal];
}

function scratchRevealPages() {
  return [
    page("Scratch photos", "linear-gradient(135deg, #2b080e 0%, #7b1627 45%, #f5e4d5 100%)", [
      element("text", { x: 46, y: 74, width: 296, height: 78, z: 4, text: "Scratch the memories", fontFamily: "Georgia", fontSize: 34, color: "#fff8ef" }),
      element("shape", { x: 14, y: 178, width: 170, height: 220, z: 2, shape: "polaroid", background: "#fff7eb", rotate: -8 }),
      element("scratch", { x: 34, y: 198, width: 130, height: 154, z: 3, text: "Scratch me", revealText: "The first photo", src: collageImage, rotate: -8 }),
      element("shape", { x: 184, y: 196, width: 170, height: 220, z: 2, shape: "polaroid", background: "#fff7eb", rotate: 7 }),
      element("scratch", { x: 204, y: 216, width: 130, height: 154, z: 3, text: "Scratch me", revealText: "The second photo", src: heroImage, rotate: 7 }),
      element("envelope", { x: 54, y: 488, width: 282, height: 160, z: 4, text: "Then open this", revealText: "Thank you for being the story I keep saving.", background: "#f6e6d7" }),
      element("sticker", { x: 272, y: 72, width: 64, height: 64, z: 5, sticker: "heart", color: "#fff1e4", effect: "pulse" }),
    ]),
  ];
}

function loveLetterPages() {
  return [
    page("Letter", "linear-gradient(180deg, #fff8ef 0%, #f4e7dc 100%)", [
      element("sticker", { x: 286, y: 38, width: 70, height: 70, z: 4, sticker: "seal", color: "#a83f52", rotate: 8 }),
      element("text", { x: 48, y: 90, width: 292, height: 96, z: 3, text: "A letter I kept rewriting", fontFamily: "Georgia", fontSize: 36, color: "#2a1714" }),
      element("shape", { x: 44, y: 224, width: 302, height: 294, z: 2, shape: "note", background: "rgba(255,255,255,0.72)", borderColor: "rgba(42,23,20,0.12)" }),
      element("text", { x: 72, y: 260, width: 246, height: 190, z: 3, text: "I wanted this to feel less like a message and more like a small place you could visit.", fontFamily: "Georgia", fontSize: 22, fontWeight: 450, lineHeight: 1.34, color: "#5d4640" }),
      element("envelope", { x: 64, y: 548, width: 262, height: 138, z: 4, text: "Open the last line", revealText: "I would choose you in the quiet versions too.", background: "#ead7c8" }),
    ]),
  ];
}

function apologyPages() {
  return [
    page("Apology", "linear-gradient(160deg, #f8f4eb 0%, #e8e5d6 100%)", [
      element("text", { x: 44, y: 92, width: 302, height: 110, z: 3, text: "I owe you care, not excuses.", fontFamily: "Georgia", fontSize: 34, color: "#202018" }),
      element("text", { x: 54, y: 224, width: 282, height: 126, z: 3, text: "I made this to say what I should have said clearly: I understand where I hurt you, and I want my actions to be quieter and better.", fontSize: 16, fontWeight: 440, lineHeight: 1.45, color: "#5f6252" }),
      element("button", { x: 84, y: 402, width: 222, height: 52, z: 4, text: "Read what changes", background: "#69724d", color: "#fffaf0" }),
      element("envelope", { x: 58, y: 512, width: 274, height: 146, z: 3, text: "Open a note", revealText: "Small proof over big promises.", background: "#fff8eb", color: "#353821" }),
      element("sticker", { x: 264, y: 74, width: 64, height: 64, z: 4, sticker: "flower", color: "#69724d" }),
    ]),
  ];
}

function birthdayPages() {
  return [
    page("Birthday gift", "linear-gradient(150deg, #f8f2e7 0%, #dde7f4 100%)", [
      element("text", { x: 48, y: 80, width: 294, height: 94, z: 4, text: "Another year of you", fontFamily: "Georgia", fontSize: 38, color: "#1b2840" }),
      element("countdown", { x: 76, y: 202, width: 238, height: 94, z: 4, text: "Birthday countdown", date: "2026-06-01T00:00:00", background: "rgba(255,255,255,0.68)" }),
      element("gallery", { x: 48, y: 342, width: 294, height: 190, z: 4, items: [collageImage, heroImage, collageImage] }),
      element("button", { x: 98, y: 590, width: 194, height: 52, z: 4, text: "Launch confetti", background: "#244f8f", color: "#fff" }),
      element("sticker", { x: 292, y: 54, width: 56, height: 56, z: 5, sticker: "sparkle", color: "#bd8b45", effect: "pulse" }),
    ]),
  ];
}

function confessionPages() {
  return [
    page("Confession", "linear-gradient(180deg, #160f12 0%, #2b1219 100%)", [
      element("text", { x: 48, y: 110, width: 294, height: 116, z: 4, text: "There is something I want to tell you.", fontFamily: "Georgia", fontSize: 36, color: "#fff4ea" }),
      element("prompt", { x: 66, y: 296, width: 258, height: 166, z: 4, text: "Would you like to read it?", subtext: "You can say no. I just wanted to be honest.", background: "rgba(255,255,255,0.08)", color: "#fff4ea" }),
      element("sticker", { x: 264, y: 78, width: 70, height: 70, z: 3, sticker: "heart", color: "#cf5a68", effect: "pulse" }),
      element("text", { x: 78, y: 528, width: 234, height: 64, z: 4, text: "No pressure. Just clarity.", fontSize: 15, color: "#cbb4b1" }),
    ]),
  ];
}

function profilitoPages() {
  return [
    page("Profile", "linear-gradient(180deg, #111111 0%, #23201b 100%)", [
      element("image", { x: 98, y: 72, width: 194, height: 194, z: 3, src: heroImage, radius: 999 }),
      element("text", { x: 48, y: 306, width: 294, height: 70, z: 4, text: "Name, title, and one confident line", fontSize: 30, color: "#fff8ec" }),
      element("button", { x: 66, y: 424, width: 258, height: 48, z: 4, text: "Portfolio", background: "#bd8b45", color: "#111" }),
      element("button", { x: 66, y: 488, width: 258, height: 48, z: 4, text: "Book a call", background: "rgba(255,255,255,0.08)", color: "#fff8ec", borderColor: "rgba(255,255,255,0.18)" }),
      element("reaction", { x: 132, y: 594, width: 126, height: 70, z: 4, text: "Loved", background: "rgba(255,255,255,0.08)" }),
    ], { texture: "grain" }),
  ];
}

function resumePages() {
  return [
    page("Resume", "linear-gradient(180deg, #f7f7fb 0%, #e9edf6 100%)", [
      element("text", { x: 40, y: 70, width: 310, height: 92, z: 3, text: "Product-minded designer and builder", fontSize: 34, color: "#111827" }),
      element("shape", { x: 40, y: 196, width: 310, height: 318, z: 2, shape: "rect", background: "rgba(255,255,255,0.72)", radius: 20 }),
      element("text", { x: 66, y: 228, width: 258, height: 220, z: 3, text: "Lead Designer at Studio\nBuilt launch systems\nImproved conversion by 22%\nOpen to sharp teams", fontSize: 18, fontWeight: 520, lineHeight: 1.62, align: "left", color: "#263246" }),
      element("button", { x: 74, y: 560, width: 242, height: 50, z: 4, text: "Email me", background: "#244f8f", color: "#fff" }),
    ]),
  ];
}
