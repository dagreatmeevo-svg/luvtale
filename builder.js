const supabaseClient = window.createLuvtaleSupabase?.();

const templateScreen = document.querySelector("[data-template-screen]");
const templateGrid = document.querySelector("[data-template-grid]");
const editorShell = document.querySelector("[data-editor-shell]");
const previewFrame = document.querySelector("[data-preview-frame]");
const builderPreview = document.querySelector("[data-builder-preview]");
const settingsPanel = document.querySelector("[data-settings-panel]");
const selectedKind = document.querySelector("[data-selected-kind]");
const blockList = document.querySelector("[data-block-list]");
const addMenu = document.querySelector("[data-add-menu]");
const addGrid = document.querySelector("[data-add-grid]");
const publishButton = document.querySelector("[data-publish-button]");
const saveDraftButton = document.querySelector("[data-save-draft]");
const publishResult = document.querySelector("[data-publish-result]");
const publishLink = document.querySelector("[data-publish-link]");
const sessionLabel = document.querySelector("[data-session-label]");
const appStatus = document.querySelector("[data-app-status]");
const mobileEditorQuery = window.matchMedia("(max-width: 980px)");

const themeImages = {
  velvet: "assets/themes/velvet-love-letter.png",
  friendship: "assets/themes/polaroid-friendship-picnic.png",
  gothic: "assets/themes/gothic-midnight-rose.png",
  ink: "assets/themes/ink-heart-noir.jpg",
  apology: "assets/themes/apology-rain-window.png",
  birthday: "assets/themes/birthday-aurora-glow.png",
  graduation: "assets/themes/golden-graduation-keepsake.png",
  cosmic: "assets/themes/cosmic-long-distance.png",
};

const fontOptions = [
  ["Readex Pro", "Readex Pro"],
  ["Cairo", "Cairo"],
  ["Tajawal", "Tajawal"],
  ["IBM Plex Sans Arabic", "IBM Plex Sans Arabic"],
  ["Noto Kufi Arabic", "Noto Kufi Arabic"],
  ["Inter", "Inter"],
  ["Poppins", "Poppins"],
  ["Montserrat", "Montserrat"],
  ["Playfair Display", "Playfair Display"],
];

const blockLabels = {
  hero: "بطل الصفحة",
  text: "نص",
  image: "صورة",
  youtube: "فيديو يوتيوب",
  gallery: "معرض صور",
  countdown: "عداد",
  button: "زر",
  timeline: "خط زمني",
  divider: "فاصل",
  container: "حاوية",
};

const addItems = [
  { type: "text", icon: "ن", label: "نص", description: "عنوان أو فقرة أو اقتباس" },
  { type: "image", icon: "▧", label: "صورة", description: "صورة واحدة برابط" },
  { type: "youtube", icon: "▶", label: "فيديو يوتيوب", description: "تشغيل داخل الصفحة" },
  { type: "gallery", icon: "▦", label: "معرض صور", description: "شبكة صور بسيطة" },
  { type: "button", icon: "↗", label: "زر", description: "رابط أو دعوة لاتخاذ إجراء" },
  { type: "divider", icon: "—", label: "فاصل", description: "مساحة أو خط خفيف" },
  { type: "countdown", icon: "⌁", label: "عداد", description: "موعد أو مفاجأة قادمة" },
  { type: "timeline", icon: "•", label: "خط زمني", description: "ذكريات مرتبة" },
  { type: "container", icon: "□", label: "حاوية", description: "قسم مرئي مستقل" },
];

let activeUser = null;
let state;

function uid(prefix = "block") {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function createBackground(overrides = {}) {
  return {
    type: "image",
    color: "#3b1420",
    gradient: "linear-gradient(180deg, rgba(33, 23, 26, 0.14), rgba(33, 23, 26, 0.72))",
    image: themeImages.velvet,
    pattern: "none",
    animation: "none",
    animationSpeed: "slow",
    overlayOpacity: 68,
    ...overrides,
  };
}

function createBlock(type, overrides = {}) {
  const base = {
    id: uid(type),
    type,
    content: {},
    styles: {},
    order: 0,
  };

  const defaults = {
    hero: {
      content: { eyebrow: "ذكرى سنوية", title: "كل يوم معك حكاية", text: "صنعت هذه الصفحة الصغيرة لأن بعض المشاعر تستحق مكانا أجمل من رسالة عادية." },
      styles: { align: "right", color: "#ffffff", fontFamily: "Noto Kufi Arabic", size: "large", weight: "bold", lineHeight: "normal", letterSpacing: "normal" },
    },
    text: {
      content: { text: "اكتب نصا جديدا هنا", preset: "paragraph" },
      styles: { align: "right", color: "#3b1420", fontFamily: "Readex Pro", size: "normal", weight: "regular", lineHeight: "normal", letterSpacing: "normal" },
    },
    image: {
      content: { url: themeImages.friendship, alt: "صورة الصفحة" },
      styles: { shape: "rounded", size: "medium", align: "center" },
    },
    youtube: {
      content: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ", caption: "أغنية الصفحة" },
      styles: { size: "medium" },
    },
    gallery: {
      content: { images: [themeImages.velvet, themeImages.gothic, themeImages.cosmic] },
      styles: { columns: "3", radius: "soft", gap: "normal" },
    },
    countdown: {
      content: { label: "الموعد القادم", date: nextDate(7) },
      styles: { variant: "premium" },
    },
    button: {
      content: { text: "افتح الرابط", url: "https://example.com" },
      styles: { align: "center", variant: "filled", color: "#b24a5b" },
    },
    timeline: {
      content: {
        items: [
          { date: "البداية", title: "أول رسالة بيننا", description: "تفصيلة صغيرة بدأت منها الحكاية." },
          { date: "اليوم", title: "لحظة لا ننساها", description: "ذكرى تستحق أن تبقى في الصفحة." },
        ],
      },
      styles: { variant: "simple" },
    },
    divider: {
      content: {},
      styles: { style: "solid", thickness: "1", color: "rgba(255,255,255,0.46)", spacing: "normal" },
    },
    container: {
      content: { title: "قسم خاص", text: "اكتب هنا فكرة أو رسالة قصيرة داخل حاوية مستقلة." },
      styles: { background: "rgba(255,255,255,0.78)", color: "#3b1420", padding: "normal", radius: "soft", border: true },
    },
  };

  return {
    ...base,
    ...(defaults[type] || defaults.text),
    ...overrides,
    content: { ...(defaults[type]?.content || {}), ...(overrides.content || {}) },
    styles: { ...(defaults[type]?.styles || {}), ...(overrides.styles || {}) },
  };
}

function createInitialState(templateId) {
  const template = templates.find((item) => item.id === templateId) || templates[0];
  const blocks = template.blocks().map((block, index) => ({ ...block, order: index }));

  return {
    title: template.name,
    templateId: template.id,
    theme: template.theme,
    background: createBackground(template.background),
    blocks,
    selectedBlockId: "background",
    previewMode: "mobile",
    slug: template.id === "blank" ? "my-luvtale" : `${template.id}-story`,
    privacy: "public",
    started: false,
  };
}

function nextDate(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

const templates = [
  {
    id: "blank",
    theme: "velvet",
    name: "ابدأ من صفحة فارغة",
    description: "مساحة نظيفة تضيف لها البلوكات بنفسك.",
    thumbnail: "",
    background: { type: "color", color: "#fffaf6", image: "" },
    blocks: () => [],
  },
  {
    id: "love-letter",
    theme: "velvet",
    name: "رسالة حب",
    description: "صفحة رومانسية فيها رسالة، أغنية، وعدّاد.",
    thumbnail: themeImages.velvet,
    background: { image: themeImages.velvet, color: "#3b1420", animation: "softGlow" },
    blocks: () => [createBlock("hero"), createBlock("text", { content: { text: "إلى مَيا\nأردت أن تكون هذه الصفحة مثل رسالة يمكن فتحها أكثر من مرة.", preset: "quote" } }), createBlock("youtube"), createBlock("countdown"), createBlock("timeline")],
  },
  {
    id: "birthday",
    theme: "birthday",
    name: "مفاجأة ميلاد",
    description: "قالب احتفالي خفيف للتهنئة والذكريات.",
    thumbnail: themeImages.birthday,
    background: { image: themeImages.birthday, color: "#e76f64", animation: "confetti" },
    blocks: () => [createBlock("hero", { content: { eyebrow: "عيد ميلاد", title: "يومك يستحق صفحة كاملة", text: "كل سنة وأنت أقرب للأشياء الجميلة." } }), createBlock("gallery"), createBlock("button", { content: { text: "رسالة صغيرة لك", url: "#" } })],
  },
  {
    id: "apology",
    theme: "apology",
    name: "اعتذار هادئ",
    description: "صفحة صادقة لكلام يحتاج مساحة ألطف.",
    thumbnail: themeImages.apology,
    background: { image: themeImages.apology, color: "#21171a", animation: "softGlow" },
    blocks: () => [createBlock("hero", { content: { eyebrow: "آسف", title: "كلام لم تكفه رسالة", text: "هذه الصفحة محاولة هادئة لأقول ما كان يجب أن يقال بلطف أكبر." } }), createBlock("text", { content: { text: "أعرف أن الاعتذار لا يمحو كل شيء، لكنه بداية حقيقية.", preset: "paragraph" } })],
  },
  {
    id: "ink",
    theme: "ink",
    name: "قلب حبر",
    description: "مزاج داكن، شاعري، ومتحرك بخفة.",
    thumbnail: themeImages.ink,
    background: { image: themeImages.ink, color: "#111111", animation: "softGlow" },
    blocks: () => [createBlock("hero", { content: { eyebrow: "رسالة حبر", title: "بين السواد والضوء", text: "بعض المشاعر تبدو أجمل عندما تكون غامضة قليلا." } }), createBlock("divider"), createBlock("text", { styles: { color: "#ffffff", fontFamily: "Amiri", size: "large" }, content: { text: "هذه ليست بطاقة. هذه مساحة صغيرة لشعور كبير.", preset: "quote" } })],
  },
];

state = createInitialState("blank");

function renderTemplateStart() {
  templateGrid.innerHTML = "";
  templates.forEach((template) => {
    const card = document.createElement("article");
    card.className = `template-start-card ${template.id === "blank" ? "blank" : ""}`;
    card.dataset.templateId = template.id;
    card.innerHTML = `
      <div class="template-thumb">${template.thumbnail ? `<img src="${template.thumbnail}" alt="${template.name}" />` : "<span>+</span>"}</div>
      <div>
        <h2>${template.name}</h2>
        <p>${template.description}</p>
      </div>
      <button class="button button-primary" type="button">استخدم هذا القالب</button>
    `;
    card.querySelector("button").addEventListener("click", () => startTemplate(template.id));
    templateGrid.appendChild(card);
  });
}

function startTemplate(templateId) {
  state = createInitialState(templateId);
  state.started = true;
  templateScreen.hidden = true;
  editorShell.hidden = false;
  renderEditor();
}

function renderEditor() {
  syncResponsivePreviewMode();
  renderAddMenu();
  renderPreviewMode();
  renderPreview();
  renderBlockList();
  renderSettings();
}

function renderPreviewMode() {
  syncResponsivePreviewMode();
  previewFrame.classList.toggle("mobile", state.previewMode === "mobile");
  previewFrame.classList.toggle("desktop", state.previewMode === "desktop");
  document.querySelectorAll("[data-preview-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.previewMode === state.previewMode);
  });
}

function renderPreview() {
  builderPreview.innerHTML = "";
  applyBackground(builderPreview, state.background);

  if (!state.blocks.length) {
    const empty = document.createElement("button");
    empty.className = "empty-block-canvas";
    empty.type = "button";
    empty.textContent = "اضغط + لإضافة أول بلوك";
    empty.addEventListener("click", openAddMenu);
    builderPreview.appendChild(empty);
    return;
  }

  sortedBlocks().forEach((block) => {
    const node = renderBlock(block, true);
    node.addEventListener("click", (event) => {
      event.stopPropagation();
      selectBlock(block.id);
    });
    builderPreview.appendChild(node);
  });
}

function applyBackground(element, background) {
  element.dataset.pattern = background.pattern || "none";
  element.dataset.animation = background.animation || "none";
  element.dataset.animationSpeed = background.animationSpeed || "slow";
  element.style.setProperty("--builder-bg-color", background.color || "#fffaf6");
  element.style.setProperty("--builder-bg-overlay", `${Number(background.overlayOpacity || 0) / 100}`);

  if (background.type === "gradient") {
    element.style.backgroundImage = background.gradient || "linear-gradient(135deg, #3b1420, #b24a5b)";
    element.style.backgroundColor = background.color || "#3b1420";
  } else if (background.image) {
    element.style.backgroundImage = `${background.gradient || "linear-gradient(180deg, rgba(33,23,26,.12), rgba(33,23,26,.7))"}, url("${background.image}")`;
    element.style.backgroundColor = background.color || "#3b1420";
  } else {
    element.style.backgroundImage = "none";
    element.style.backgroundColor = background.color || "#fffaf6";
  }
}

function renderBlock(block, editorMode = false) {
  const item = document.createElement("section");
  item.className = `page-block block-${block.type}`;
  item.dataset.blockId = block.id;
  if (editorMode && block.id === state.selectedBlockId) item.classList.add("selected");
  item.dir = "rtl";

  if (block.styles?.align) item.style.textAlign = block.styles.align;
  if (block.styles?.color) item.style.color = block.styles.color;
  if (block.styles?.fontFamily) item.style.fontFamily = `"${block.styles.fontFamily}", "Readex Pro", sans-serif`;

  const content = block.content || {};
  const styles = block.styles || {};
  if (styles.align) item.classList.add(`align-${styles.align}`);
  if (styles.lineHeight) item.style.lineHeight = mapLineHeight(styles.lineHeight);
  if (styles.letterSpacing) item.style.letterSpacing = mapLetterSpacing(styles.letterSpacing);

  if (block.type === "hero") {
    item.classList.add(`size-${styles.size || "large"}`, `weight-${styles.weight || "bold"}`);
    item.innerHTML = `<span class="block-eyebrow">${escapeHtml(content.eyebrow)}</span><h1>${escapeHtml(content.title)}</h1><p>${escapeHtml(content.text)}</p>`;
  } else if (block.type === "text") {
    item.classList.add(`text-${content.preset || "paragraph"}`, `size-${styles.size || "normal"}`, `weight-${styles.weight || "regular"}`);
    item.innerHTML = `<p>${escapeHtml(content.text).replace(/\n/g, "<br />")}</p>`;
  } else if (block.type === "image") {
    item.classList.add(`image-${styles.size || "medium"}`, `image-${styles.shape || "rounded"}`, `align-${styles.align || "center"}`);
    item.innerHTML = `<img src="${safeUrl(content.url)}" alt="${escapeHtml(content.alt || "")}" />`;
  } else if (block.type === "youtube") {
    const embed = getYouTubeEmbedUrl(content.url);
    item.classList.add(`media-${styles.size || "medium"}`);
    item.innerHTML = `<h2>${escapeHtml(content.caption || "فيديو يوتيوب")}</h2>${embed ? `<iframe src="${embed}" title="YouTube" loading="lazy" allowfullscreen></iframe>` : `<p class="muted">أضف رابط يوتيوب صالح.</p>`}`;
  } else if (block.type === "gallery") {
    item.classList.add(`gallery-${styles.columns || "3"}`, `gap-${styles.gap || "normal"}`, `radius-${styles.radius || "soft"}`);
    item.innerHTML = (content.images || []).map((url) => `<img src="${safeUrl(url)}" alt="" />`).join("");
  } else if (block.type === "countdown") {
    item.classList.add(`countdown-${styles.variant || "premium"}`);
    item.innerHTML = `<span>${escapeHtml(content.label || "الموعد")}</span><strong>${formatDateLabel(content.date)}</strong>`;
  } else if (block.type === "button") {
    item.classList.add(`button-${styles.variant || "filled"}`);
    item.style.textAlign = styles.align || "center";
    item.innerHTML = `<a href="${safeUrl(content.url)}" style="--button-color:${styles.color || "#b24a5b"}">${escapeHtml(content.text || "زر")}</a>`;
  } else if (block.type === "timeline") {
    item.innerHTML = `<div class="timeline-lines">${(content.items || []).map((line) => `<article><span>${escapeHtml(line.date || "")}</span><h3>${escapeHtml(line.title || "")}</h3><p>${escapeHtml(line.description || "")}</p></article>`).join("")}</div>`;
  } else if (block.type === "divider") {
    item.style.setProperty("--divider-color", styles.color || "rgba(255,255,255,.42)");
    item.style.setProperty("--divider-thickness", `${styles.thickness || 1}px`);
    item.classList.add(`divider-${styles.style || "solid"}`, `space-${styles.spacing || "normal"}`);
  } else if (block.type === "container") {
    item.style.background = styles.background || "rgba(255,255,255,.78)";
    item.style.color = styles.color || "#3b1420";
    item.classList.add(`pad-${styles.padding || "normal"}`, `radius-${styles.radius || "soft"}`, styles.border ? "has-border" : "");
    item.innerHTML = `<h2>${escapeHtml(content.title || "")}</h2><p>${escapeHtml(content.text || "").replace(/\n/g, "<br />")}</p>`;
  }

  return item;
}

function renderBlockList() {
  blockList.innerHTML = "";
  if (!state.blocks.length) {
    blockList.innerHTML = `<p class="muted">لا توجد بلوكات بعد.</p>`;
    return;
  }

  sortedBlocks().forEach((block, index) => {
    const row = document.createElement("div");
    row.className = `block-list-item ${block.id === state.selectedBlockId ? "active" : ""}`;
    row.innerHTML = `
      <button type="button" data-select>${blockLabels[block.type] || block.type}</button>
      <div>
        <button type="button" data-move="up" ${index === 0 ? "disabled" : ""}>↑</button>
        <button type="button" data-move="down" ${index === state.blocks.length - 1 ? "disabled" : ""}>↓</button>
      </div>
    `;
    row.querySelector("[data-select]").addEventListener("click", () => selectBlock(block.id));
    row.querySelector('[data-move="up"]').addEventListener("click", () => moveBlock(block.id, -1));
    row.querySelector('[data-move="down"]').addEventListener("click", () => moveBlock(block.id, 1));
    blockList.appendChild(row);
  });
}

function renderSettings() {
  const selectedBlock = getSelectedBlock();
  selectedKind.textContent = selectedBlock ? blockLabels[selectedBlock.type] : "الخلفية";
  settingsPanel.innerHTML = selectedBlock ? blockSettingsMarkup(selectedBlock) : backgroundSettingsMarkup();
}

function backgroundSettingsMarkup() {
  const bg = state.background;
  return `
    <label>عنوان الصفحة<input data-page-field="title" value="${escapeAttr(state.title)}" /></label>
    <label>رابط الصفحة<input data-page-field="slug" dir="ltr" value="${escapeAttr(state.slug)}" /></label>
    <label>نوع الخلفية<select data-bg-field="type">${option("color", "لون", bg.type)}${option("gradient", "تدرج", bg.type)}${option("image", "صورة", bg.type)}</select></label>
    <label>لون الخلفية<input type="color" data-bg-field="color" value="${escapeAttr(bg.color || "#fffaf6")}" /></label>
    <label>HEX<input data-bg-field="color" dir="ltr" value="${escapeAttr(bg.color || "#fffaf6")}" /></label>
    <label>رابط صورة الخلفية<input data-bg-field="image" dir="ltr" value="${escapeAttr(bg.image || "")}" /></label>
    <label>التدرج<input data-bg-field="gradient" dir="ltr" value="${escapeAttr(bg.gradient || "")}" /></label>
    <label>النمط<select data-bg-field="pattern">${["none", "dots", "grid", "stars", "hearts", "noise"].map((value) => option(value, patternLabel(value), bg.pattern)).join("")}</select></label>
    <label>الحركة<select data-bg-field="animation">${["none", "hearts", "stars", "softGlow", "confetti"].map((value) => option(value, animationLabel(value), bg.animation)).join("")}</select></label>
    <label>السرعة<select data-bg-field="animationSpeed">${option("slow", "بطيئة", bg.animationSpeed)}${option("medium", "متوسطة", bg.animationSpeed)}${option("fast", "سريعة", bg.animationSpeed)}</select></label>
    <label>شفافية الغطاء<input type="range" min="0" max="90" data-bg-field="overlayOpacity" value="${escapeAttr(bg.overlayOpacity || 0)}" /></label>
  `;
}

function blockSettingsMarkup(block) {
  const actions = `
    <div class="block-actions">
      <button type="button" data-block-action="duplicate">تكرار</button>
      <button type="button" data-block-action="up">أعلى</button>
      <button type="button" data-block-action="down">أسفل</button>
      <button type="button" data-block-action="delete">حذف</button>
    </div>
  `;

  if (block.type === "hero") {
    return `${actions}
      <label>فوق العنوان<input data-path="content.eyebrow" value="${escapeAttr(block.content.eyebrow)}" /></label>
      <label>العنوان<input data-path="content.title" value="${escapeAttr(block.content.title)}" /></label>
      <label>النص<textarea data-path="content.text" rows="4">${escapeHtml(block.content.text)}</textarea></label>
      ${sharedTextControls(block)}
    `;
  }
  if (block.type === "text") {
    return `${actions}
      <label>النص<textarea data-path="content.text" rows="6">${escapeHtml(block.content.text)}</textarea></label>
      <label>النوع<select data-path="content.preset">${["title", "subtitle", "paragraph", "quote", "signature"].map((value) => option(value, presetLabel(value), block.content.preset)).join("")}</select></label>
      ${sharedTextControls(block)}
    `;
  }
  if (block.type === "image") {
    return `${actions}
      <label>رابط الصورة<input data-path="content.url" dir="ltr" value="${escapeAttr(block.content.url)}" /></label>
      <label>رفع صورة<input type="file" accept="image/*" data-image-upload /></label>
      <label>النص البديل<input data-path="content.alt" value="${escapeAttr(block.content.alt)}" /></label>
      <label>الشكل<select data-path="styles.shape">${option("rounded", "ناعم", block.styles.shape)}${option("square", "مربع", block.styles.shape)}${option("circle", "دائرة", block.styles.shape)}</select></label>
      <label>الحجم<select data-path="styles.size">${option("small", "صغير", block.styles.size)}${option("medium", "وسط", block.styles.size)}${option("large", "كبير", block.styles.size)}${option("full", "عرض كامل", block.styles.size)}</select></label>
      ${alignmentControl(block)}
    `;
  }
  if (block.type === "youtube") {
    return `${actions}
      <label>رابط يوتيوب<input data-path="content.url" dir="ltr" value="${escapeAttr(block.content.url)}" /></label>
      <label>العنوان<input data-path="content.caption" value="${escapeAttr(block.content.caption)}" /></label>
      <label>الحجم<select data-path="styles.size">${option("small", "صغير", block.styles.size)}${option("medium", "وسط", block.styles.size)}${option("large", "كبير", block.styles.size)}</select></label>
    `;
  }
  if (block.type === "gallery") {
    return `${actions}
      <label>روابط الصور<textarea data-list="content.images" rows="5" dir="ltr">${(block.content.images || []).join("\n")}</textarea></label>
      <label>رفع صور<input type="file" accept="image/*" multiple data-gallery-upload /></label>
      <label>الأعمدة<select data-path="styles.columns">${option("2", "عمودان", block.styles.columns)}${option("3", "ثلاثة", block.styles.columns)}</select></label>
      <label>المسافة<select data-path="styles.gap">${option("tight", "قريبة", block.styles.gap)}${option("normal", "عادية", block.styles.gap)}${option("wide", "واسعة", block.styles.gap)}</select></label>
      <label>الحواف<select data-path="styles.radius">${option("none", "بدون", block.styles.radius)}${option("soft", "ناعمة", block.styles.radius)}${option("round", "دائرية", block.styles.radius)}</select></label>
    `;
  }
  if (block.type === "button") {
    return `${actions}
      <label>نص الزر<input data-path="content.text" value="${escapeAttr(block.content.text)}" /></label>
      <label>الرابط<input data-path="content.url" dir="ltr" value="${escapeAttr(block.content.url)}" /></label>
      <label>اللون<input type="color" data-path="styles.color" value="${escapeAttr(block.styles.color)}" /></label>
      <label>الشكل<select data-path="styles.variant">${option("filled", "ممتلئ", block.styles.variant)}${option("outline", "حدود", block.styles.variant)}${option("soft", "ناعم", block.styles.variant)}</select></label>
      ${alignmentControl(block)}
    `;
  }
  if (block.type === "divider") {
    return `${actions}
      <label>النمط<select data-path="styles.style">${option("solid", "متصل", block.styles.style)}${option("dashed", "متقطع", block.styles.style)}${option("dotted", "نقاط", block.styles.style)}</select></label>
      <label>السماكة<input type="range" min="1" max="8" data-path="styles.thickness" value="${escapeAttr(block.styles.thickness)}" /></label>
      <label>اللون<input type="color" data-path="styles.color" value="${toColorInput(block.styles.color)}" /></label>
      <label>المسافة<select data-path="styles.spacing">${option("tight", "قليلة", block.styles.spacing)}${option("normal", "عادية", block.styles.spacing)}${option("wide", "واسعة", block.styles.spacing)}</select></label>
    `;
  }
  if (block.type === "countdown") {
    return `${actions}
      <label>العنوان<input data-path="content.label" value="${escapeAttr(block.content.label)}" /></label>
      <label>التاريخ<input type="date" data-path="content.date" value="${escapeAttr(block.content.date)}" /></label>
      <label>الشكل<select data-path="styles.variant">${option("simple", "بسيط", block.styles.variant)}${option("premium", "بريميوم", block.styles.variant)}</select></label>
    `;
  }
  if (block.type === "timeline") {
    return `${actions}
      <label>العناصر <small class="field-hint">كل سطر: التاريخ | العنوان | الوصف</small><textarea data-timeline rows="7">${(block.content.items || []).map((item) => `${item.date || ""} | ${item.title || ""} | ${item.description || ""}`).join("\n")}</textarea></label>
    `;
  }
  return `${actions}
    <label>العنوان<input data-path="content.title" value="${escapeAttr(block.content.title)}" /></label>
    <label>النص<textarea data-path="content.text" rows="4">${escapeHtml(block.content.text)}</textarea></label>
    <label>الخلفية<input type="color" data-path="styles.background" value="${toColorInput(block.styles.background)}" /></label>
    <label>لون النص<input type="color" data-path="styles.color" value="${toColorInput(block.styles.color)}" /></label>
    <label>المساحة<select data-path="styles.padding">${option("tight", "قليلة", block.styles.padding)}${option("normal", "عادية", block.styles.padding)}${option("wide", "واسعة", block.styles.padding)}</select></label>
    <label>الحواف<select data-path="styles.radius">${option("none", "بدون", block.styles.radius)}${option("soft", "ناعمة", block.styles.radius)}${option("round", "دائرية", block.styles.radius)}</select></label>
    <label class="checkbox-label"><input type="checkbox" data-path="styles.border" ${block.styles.border ? "checked" : ""} /> إظهار الحد</label>
  `;
}

function sharedTextControls(block) {
  return `
    ${alignmentControl(block)}
    <label>الحجم<select data-path="styles.size">${["small", "normal", "large", "huge"].map((value) => option(value, sizeLabel(value), block.styles.size)).join("")}</select></label>
    <label>اللون<input type="color" data-path="styles.color" value="${toColorInput(block.styles.color)}" /></label>
    <label>الخط<select data-path="styles.fontFamily">${fontOptions.map(([value, label]) => option(value, label, block.styles.fontFamily)).join("")}</select></label>
    <label>النمط<select data-path="styles.weight">${option("regular", "Regular", block.styles.weight)}${option("bold", "Bold", block.styles.weight)}</select></label>
    <label>ارتفاع السطر<select data-path="styles.lineHeight">${option("tight", "قريب", block.styles.lineHeight)}${option("normal", "عادي", block.styles.lineHeight)}${option("loose", "واسع", block.styles.lineHeight)}</select></label>
    <label>تباعد الحروف<select data-path="styles.letterSpacing">${option("tight", "قريب", block.styles.letterSpacing)}${option("normal", "عادي", block.styles.letterSpacing)}${option("wide", "واسع", block.styles.letterSpacing)}</select></label>
  `;
}

function alignmentControl(block) {
  return `<label>المحاذاة<select data-path="styles.align">${option("right", "يمين", block.styles.align)}${option("center", "وسط", block.styles.align)}${option("left", "يسار", block.styles.align)}</select></label>`;
}

function renderAddMenu() {
  addGrid.innerHTML = "";
  addItems.forEach((item) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "add-element-item";
    button.dataset.elementType = item.type;
    button.innerHTML = `<span>${item.icon}</span><strong>${item.label}</strong><small>${item.description}</small>`;
    button.addEventListener("click", () => addBlock(item.type));
    addGrid.appendChild(button);
  });
}

function addBlock(type) {
  const block = createBlock(type, { order: state.blocks.length });
  state.blocks.push(block);
  state.selectedBlockId = block.id;
  closeAddMenu();
  renderEditor();
}

function selectBlock(id) {
  state.selectedBlockId = id;
  renderPreview();
  renderBlockList();
  renderSettings();
  if (mobileEditorQuery.matches) {
    document.querySelector(".block-settings-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function getSelectedBlock() {
  return state.blocks.find((block) => block.id === state.selectedBlockId) || null;
}

function sortedBlocks() {
  return [...state.blocks].sort((a, b) => a.order - b.order);
}

function normalizeOrder() {
  sortedBlocks().forEach((block, index) => {
    block.order = index;
  });
}

function moveBlock(id, direction) {
  const blocks = sortedBlocks();
  const index = blocks.findIndex((block) => block.id === id);
  const next = index + direction;
  if (index < 0 || next < 0 || next >= blocks.length) return;
  [blocks[index].order, blocks[next].order] = [blocks[next].order, blocks[index].order];
  normalizeOrder();
  renderEditor();
}

function duplicateBlock(id) {
  const original = state.blocks.find((block) => block.id === id);
  if (!original) return;
  const copy = JSON.parse(JSON.stringify(original));
  copy.id = uid(original.type);
  copy.order = state.blocks.length;
  state.blocks.push(copy);
  state.selectedBlockId = copy.id;
  renderEditor();
}

function deleteBlock(id) {
  state.blocks = state.blocks.filter((block) => block.id !== id);
  normalizeOrder();
  state.selectedBlockId = state.blocks[0]?.id || "background";
  renderEditor();
}

function openAddMenu() {
  addMenu.hidden = false;
}

function closeAddMenu() {
  addMenu.hidden = true;
}

function syncResponsivePreviewMode() {
  const isMobileEditor = mobileEditorQuery.matches;
  document.body.classList.toggle("mobile-editor", isMobileEditor);
  if (isMobileEditor) state.previewMode = "mobile";
  document.querySelector("[data-preview-switch]")?.setAttribute("aria-hidden", String(isMobileEditor));
}

function setPath(target, path, value) {
  const parts = path.split(".");
  let node = target;
  parts.slice(0, -1).forEach((part) => {
    node[part] ||= {};
    node = node[part];
  });
  node[parts.at(-1)] = value;
}

function collectLegacyFields() {
  const hero = state.blocks.find((block) => block.type === "hero");
  const youtube = state.blocks.find((block) => block.type === "youtube");
  const countdown = state.blocks.find((block) => block.type === "countdown");
  const gallery = state.blocks.find((block) => block.type === "gallery");
  const timeline = state.blocks.find((block) => block.type === "timeline");

  return {
    title: hero?.content?.title || state.title || "صفحة Luvtale",
    recipient: "",
    occasion: hero?.content?.eyebrow || "",
    message: hero?.content?.text || "",
    song_url: youtube?.content?.url || "",
    countdown_date: countdown?.content?.date || null,
    photo_urls: gallery?.content?.images || [],
    photo_settings: [],
    timeline: timeline?.content?.items?.map((item) => [item.date, item.title, item.description].filter(Boolean).join(" - ")) || [],
  };
}

function collectPayload(isPublished = false) {
  const legacy = collectLegacyFields();
  return {
    ...legacy,
    slug: makeSlug(state.slug || state.title),
    theme: state.theme || "velvet",
    template_id: state.templateId,
    background: state.background,
    blocks: sortedBlocks(),
    font_style: "soft",
    color_palette: "rose",
    reveal_style: "fade",
    privacy: state.privacy || "public",
    enabled_sections: {},
    is_published: isPublished,
    published_at: isPublished ? new Date().toISOString() : null,
    updated_at: new Date().toISOString(),
  };
}

async function savePage(isPublished = false) {
  const payload = collectPayload(isPublished);
  const publicUrl = new URL(`page.html?slug=${encodeURIComponent(payload.slug)}`, window.location.href).href;

  if (!activeUser || !supabaseClient) {
    localStorage.setItem("luvtale-local-draft", JSON.stringify(payload));
    localStorage.setItem(`luvtale-local-page-${payload.slug}`, JSON.stringify(payload));
    if (publishLink) publishLink.textContent = publicUrl;
    if (publishResult) publishResult.hidden = false;
    setStatus("تم الحفظ كتجربة محلية. سجّل الدخول لحفظها في Supabase.");
    return;
  }

  const { error } = await supabaseClient.from("luvtale_pages").upsert(
    {
      ...payload,
      user_id: activeUser.id,
    },
    { onConflict: "user_id,slug" }
  );

  if (error) {
    setStatus(error.message, true);
    return;
  }

  if (publishLink) publishLink.textContent = publicUrl;
  if (publishResult) publishResult.hidden = false;
  setStatus(isPublished ? "تم نشر الصفحة وحفظها في Supabase." : "تم حفظ المسودة في Supabase.");
}

function setStatus(message, isError = false) {
  if (!appStatus) return;
  appStatus.textContent = message;
  appStatus.classList.toggle("is-error", isError);
}

async function hydrateSession() {
  if (!supabaseClient) {
    setStatus("Supabase غير متاح. يمكنك استخدام التجربة المحلية فقط.", true);
    return;
  }

  const { data } = await supabaseClient.auth.getSession();
  activeUser = data.session?.user || null;
  if (activeUser) sessionLabel.textContent = activeUser.email || "مسجل الدخول";
}

function makeSlug(value) {
  return (value || "story")
    .normalize("NFKD")
    .replace(/[\u064B-\u065F]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase() || "story";
}

function getYouTubeEmbedUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value);
    let id = "";
    if (url.hostname.includes("youtu.be")) id = url.pathname.split("/").filter(Boolean)[0] || "";
    else if (url.searchParams.has("v")) id = url.searchParams.get("v") || "";
    else if (url.pathname.includes("/shorts/")) id = url.pathname.split("/shorts/")[1]?.split("/")[0] || "";
    else if (url.pathname.includes("/embed/")) id = url.pathname.split("/embed/")[1]?.split("/")[0] || "";
    return id ? `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1` : "";
  } catch {
    return "";
  }
}

function formatDateLabel(value) {
  if (!value) return "لا يوجد موعد";
  const date = new Date(`${value}T23:59:59`);
  if (Number.isNaN(date.getTime())) return "لا يوجد موعد";
  const diff = date.getTime() - Date.now();
  if (diff <= 0) return "اليوم هو الموعد";
  const days = Math.ceil(diff / 86400000);
  return days === 1 ? "باقي يوم واحد" : `باقي ${days} يوم`;
}

function safeUrl(value) {
  return String(value || "").replace(/"/g, "%22");
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function escapeAttr(value = "") {
  return escapeHtml(value);
}

function option(value, label, selected) {
  return `<option value="${value}" ${value === selected ? "selected" : ""}>${label}</option>`;
}

function toColorInput(value) {
  return /^#[0-9a-f]{6}$/i.test(value || "") ? value : "#ffffff";
}

function patternLabel(value) {
  return { none: "بدون", dots: "نقاط", grid: "شبكة", stars: "نجوم", hearts: "قلوب", noise: "ضجيج ناعم" }[value] || value;
}

function animationLabel(value) {
  return { none: "بدون", hearts: "قلوب عائمة", stars: "نجوم متحركة", softGlow: "توهج ناعم", confetti: "احتفال خفيف" }[value] || value;
}

function presetLabel(value) {
  return { title: "عنوان", subtitle: "عنوان فرعي", paragraph: "فقرة", quote: "اقتباس", signature: "توقيع" }[value] || value;
}

function sizeLabel(value) {
  return { small: "صغير", normal: "عادي", large: "كبير", huge: "ضخم" }[value] || value;
}

builderPreview?.addEventListener("click", () => {
  state.selectedBlockId = "background";
  renderEditor();
});

settingsPanel?.addEventListener("input", handleSettingsInput);
settingsPanel?.addEventListener("change", handleSettingsInput);
settingsPanel?.addEventListener("click", (event) => {
  const action = event.target.closest("[data-block-action]")?.dataset.blockAction;
  if (!action) return;
  const block = getSelectedBlock();
  if (!block) return;
  if (action === "duplicate") duplicateBlock(block.id);
  if (action === "delete") deleteBlock(block.id);
  if (action === "up") moveBlock(block.id, -1);
  if (action === "down") moveBlock(block.id, 1);
});

async function handleSettingsInput(event) {
  const block = getSelectedBlock();
  const target = event.target;
  if (target.dataset.pageField) {
    state[target.dataset.pageField] = target.value;
  } else if (target.dataset.bgField) {
    state.background[target.dataset.bgField] = target.type === "range" ? Number(target.value) : target.value;
  } else if (block && target.dataset.path) {
    setPath(block, target.dataset.path, target.type === "checkbox" ? target.checked : target.value);
  } else if (block && target.dataset.list) {
    setPath(block, target.dataset.list, target.value.split("\n").map((item) => item.trim()).filter(Boolean));
  } else if (block && target.dataset.timeline !== undefined) {
    block.content.items = target.value
      .split("\n")
      .map((line) => {
        const [date = "", title = "", description = ""] = line.split("|").map((part) => part.trim());
        return { date, title, description };
      })
      .filter((item) => item.date || item.title || item.description);
  } else if (block && target.dataset.imageUpload !== undefined && target.files?.[0]) {
    block.content.url = await readImageFile(target.files[0]);
    block.content.alt ||= target.files[0].name.replace(/\.[^.]+$/, "");
    renderSettings();
  } else if (block && target.dataset.galleryUpload !== undefined && target.files?.length) {
    block.content.images = await Promise.all([...target.files].map(readImageFile));
    renderSettings();
  }
  renderPreview();
  renderBlockList();
}

function readImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

function mapLineHeight(value) {
  return { tight: "1.35", normal: "1.65", loose: "1.95" }[value] || "1.65";
}

function mapLetterSpacing(value) {
  return { tight: "-0.01em", normal: "0", wide: "0.04em" }[value] || "0";
}

document.querySelector("[data-add-toggle]")?.addEventListener("click", openAddMenu);
document.querySelector("[data-add-inline]")?.addEventListener("click", openAddMenu);
document.querySelector("[data-add-close]")?.addEventListener("click", closeAddMenu);
document.querySelector("[data-select-background]")?.addEventListener("click", () => selectBlock("background"));
document.querySelector("[data-open-start]")?.addEventListener("click", () => {
  editorShell.hidden = true;
  templateScreen.hidden = false;
});
document.querySelectorAll("[data-preview-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    if (mobileEditorQuery.matches && button.dataset.previewMode === "desktop") return;
    state.previewMode = button.dataset.previewMode;
    renderEditor();
  });
});
mobileEditorQuery.addEventListener("change", renderEditor);
saveDraftButton?.addEventListener("click", () => savePage(false));
publishButton?.addEventListener("click", () => savePage(true));

renderTemplateStart();
hydrateSession();
